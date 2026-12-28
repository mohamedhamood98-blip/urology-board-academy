-- Idempotent offline MCQ upload: never replaces an existing daily answer.
-- The privileged implementation is kept outside the exposed API schema.
create schema if not exists uroexpert_private;
revoke all on schema uroexpert_private from public, anon, authenticated;
grant usage on schema uroexpert_private to authenticated;

create or replace function uroexpert_private.sync_offline_mcq(p_answers jsonb)
returns table(question_id uuid, sync_status text)
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  account_created timestamptz;
  entry jsonb;
  qid uuid;
  answered timestamptz;
  day_at date;
  response jsonb;
  qtype text;
  correct_id uuid;
  correct_ids uuid[];
  answer_key jsonb;
  config jsonb;
  sel uuid;
  sels uuid[];
  sorted_correct uuid[];
  sorted_saved uuid[];
  correct boolean;
  inserted integer;
  existing public.daily_question_activity%rowtype;
begin
  if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'Registered authentication required' using errcode='42501';
  end if;
  select u.created_at into account_created from auth.users u where u.id=uid;
  if not found then raise exception 'Account not found' using errcode='42501'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'Answers must be an array';
  end if;
  if jsonb_array_length(p_answers)>50 or octet_length(p_answers::text)>262144 then
    raise exception 'Maximum 50 answers per request';
  end if;
  for entry in select value from jsonb_array_elements(p_answers) loop
    qid:=null;
    question_id:=null;
    sync_status:='rejected';
    begin
      qid := (entry->>'question_id')::uuid;
      question_id:=qid;
      answered := (entry->>'answered_at')::timestamptz;
      response := entry->'response';
      sel:=null; sels:=null; correct:=null;
      if qid is null or answered is null or not isfinite(answered) or answered>now()+interval '5 minutes'
         or (account_created is not null and answered<account_created-interval '5 minutes') then
        return next; continue;
      end if;
      day_at := (answered at time zone 'Asia/Baghdad')::date;
      select q.question_type,k.correct_choice_id,k.correct_choice_ids,k.answer_payload,q.matching_config
        into qtype,correct_id,correct_ids,answer_key,config
      from public.questions q join public.question_keys k on k.question_id=q.id
      join public.chapters c on c.id=q.chapter_id join public.books b on b.id=c.book_id
      where q.id=qid and q.is_published and c.is_published and b.is_published;
      if not found then return next; continue; end if;
      if qtype='single_choice' and jsonb_typeof(response)='string' then
        sel := (response #>> '{}')::uuid;
        if correct_id is null or not exists(select 1 from public.answer_choices x where x.id=sel and x.question_id=qid) then return next; continue; end if;
        correct := sel=correct_id;
      elsif qtype='multiple_select' and jsonb_typeof(response)='array' then
        if jsonb_array_length(response)<1 or jsonb_array_length(response)>100 then return next;continue;end if;
        select array_agg(v::uuid order by v::uuid) into sels from jsonb_array_elements_text(response) v;
        if cardinality(sels)<>(select count(distinct x) from unnest(sels) x)
           or exists(select 1 from unnest(sels) x where not exists(select 1 from public.answer_choices ac where ac.id=x and ac.question_id=qid)) then
          return next; continue;
        end if;
        select array_agg(x order by x) into sorted_correct from unnest(coalesce(correct_ids,array[correct_id])) x;
        if sorted_correct is null or array_position(sorted_correct,null) is not null then return next;continue;end if;
        correct := sels=sorted_correct;
        sel := sels[1];
      elsif qtype='matching' and jsonb_typeof(response)='object' then
        if jsonb_typeof(config->'items') is distinct from 'array' or jsonb_typeof(config->'options') is distinct from 'array'
          or jsonb_typeof(answer_key) is distinct from 'object' then return next;continue;end if;
        if jsonb_array_length(config->'items')=0
          or (select count(*) from jsonb_each(response))<>jsonb_array_length(config->'items')
          or exists(select 1 from jsonb_each_text(response) r where not exists(select 1 from jsonb_array_elements(config->'items') i where i->>'id'=r.key)
                   or not exists(select 1 from jsonb_array_elements(config->'options') o where o->>'id'=r.value)) then
          return next;continue;
        end if;
        correct := response=answer_key;
      else return next;continue;
      end if;
      insert into public.daily_question_activity(user_id,question_id,selected_choice_id,selected_choice_ids,response_payload,is_correct,activity_date,answered_at)
      values(uid,qid,sel,sels,case when qtype='matching' then response else null end,correct,day_at,answered)
      on conflict on constraint daily_question_activity_user_id_question_id_activity_date_key do nothing;
      get diagnostics inserted=row_count;
      if inserted=1 then sync_status:='saved';
      else
        select a.* into existing from public.daily_question_activity a where a.user_id=uid and a.question_id=qid and a.activity_date=day_at;
        if qtype='multiple_select' then
          select array_agg(x order by x) into sorted_saved from unnest(existing.selected_choice_ids) x;
        end if;
        if (qtype='single_choice' and existing.selected_choice_id=sel)
           or (qtype='multiple_select' and sorted_saved=sels)
           or (qtype='matching' and existing.response_payload=response) then
          sync_status:='already_synced';
        else sync_status:='conflict'; end if;
      end if;
      return next;
    exception when invalid_text_representation or invalid_parameter_value or datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then
      question_id:=qid; sync_status:='rejected'; return next;
    end;
  end loop;
end $$;
revoke all on function uroexpert_private.sync_offline_mcq(jsonb) from public, anon, authenticated;
grant execute on function uroexpert_private.sync_offline_mcq(jsonb) to authenticated;

create or replace function public.uroexpert_sync_offline_mcq(p_answers jsonb)
returns table(question_id uuid, sync_status text)
language sql security invoker set search_path = ''
as $$ select * from uroexpert_private.sync_offline_mcq(p_answers) $$;
revoke all on function public.uroexpert_sync_offline_mcq(jsonb) from public, anon, authenticated;
grant execute on function public.uroexpert_sync_offline_mcq(jsonb) to authenticated;
