begin;
-- Chapter retakes are independent of daily_question_activity, user_answers and mock exams.
create schema if not exists uroexpert_retake;
revoke all on schema uroexpert_retake from public,anon,authenticated;
create table uroexpert_retake.sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 chapter_id uuid not null,
 started_at timestamptz not null default now(),
 finished_at timestamptz,
 question_set jsonb not null check (jsonb_typeof(question_set)='array'),
 answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers)='object'),
 baseline jsonb not null,
 excluded integer not null default 0,
 result jsonb
);
alter table uroexpert_retake.sessions enable row level security;
revoke all on uroexpert_retake.sessions from public,anon,authenticated;
create unique index retake_one_active on uroexpert_retake.sessions(user_id,chapter_id) where finished_at is null;
create index retake_history on uroexpert_retake.sessions(user_id,chapter_id,started_at desc);

-- Compact, immutable answer snapshots; no duplicate question text, images or explanations per attempt.
create function uroexpert_retake.snapshot(p_chapter uuid) returns jsonb
language sql stable set search_path='' as $$
 with candidates as (
 select q.id,q.question_type,q.source_question_number,md5(q.question_text) as stem_hash,
        k.correct_choice_id,k.correct_choice_ids,k.answer_payload,q.matching_config,
        coalesce((select jsonb_agg(a.id::text order by a.id) from public.answer_choices a where a.question_id=q.id),'[]'::jsonb) as choices,
        case when jsonb_typeof(q.matching_config->'items')='array' then q.matching_config->'items' else '[]'::jsonb end as items,
        case when jsonb_typeof(q.matching_config->'options')='array' then q.matching_config->'options' else '[]'::jsonb end as options
 from public.questions q join public.question_keys k on k.question_id=q.id
 where q.chapter_id=p_chapter and q.is_published
 ), prepared as (
 select *,case when question_type='single_choice' then to_jsonb(correct_choice_id::text)
 when question_type='multiple_select' then (select jsonb_agg(x::text order by x::text) from unnest(correct_choice_ids) x)
 when question_type='matching' and jsonb_typeof(answer_payload)='object' then (select jsonb_object_agg(key,value) from jsonb_each_text(answer_payload)) end as key,
 (select coalesce(jsonb_agg(i->>'id' order by i->>'id'),'[]'::jsonb) from jsonb_array_elements(items) i) as item_ids,
 (select coalesce(jsonb_agg(o->>'id' order by o->>'id'),'[]'::jsonb) from jsonb_array_elements(options) o) as option_ids
 from candidates
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'type',question_type,'stem_hash',stem_hash,'key',key,'choices',choices,'items',item_ids,'options',option_ids) order by source_question_number nulls last,id),'[]'::jsonb)
 from prepared p where
 (question_type='single_choice' and correct_choice_id is not null and choices ? correct_choice_id::text and jsonb_array_length(choices)>=2) or
 (question_type='multiple_select' and cardinality(correct_choice_ids)>0 and (select count(distinct x) from unnest(correct_choice_ids) x)=cardinality(correct_choice_ids)
  and not exists(select 1 from unnest(correct_choice_ids) x where x is null or not (choices ? x::text)) and jsonb_array_length(choices)>=2) or
 (question_type='matching' and jsonb_typeof(key)='object' and jsonb_array_length(item_ids)>0 and jsonb_array_length(option_ids)>0
  and (select count(distinct i->>'id') from jsonb_array_elements(items) i)=jsonb_array_length(items)
  and (select count(distinct o->>'id') from jsonb_array_elements(options) o)=jsonb_array_length(options)
  and (select count(*) from jsonb_object_keys(key))=jsonb_array_length(item_ids)
  and not exists(select 1 from jsonb_array_elements(items) i where i->>'text' is null or not (key ? (i->>'id')) or not (option_ids ? (key->>(i->>'id'))))
  and not exists(select 1 from jsonb_array_elements(options) o where o->>'text' is null))
$$;
revoke all on function uroexpert_retake.snapshot(uuid) from public,anon,authenticated;

create function uroexpert_retake.is_complete(q jsonb,r jsonb) returns boolean
language sql immutable set search_path='' as $$
 select case when r is null or r='null'::jsonb then false
 when q->>'type'='matching' then case when jsonb_typeof(r)='object' then (select count(*) from jsonb_object_keys(r))=jsonb_array_length(q->'items') else false end
 when q->>'type'='multiple_select' then case when jsonb_typeof(r)='array' then jsonb_array_length(r)>0 else false end
 else jsonb_typeof(r)='string' end
$$;
revoke all on function uroexpert_retake.is_complete(jsonb,jsonb) from public,anon,authenticated;

create function public.uroexpert_chapter_retake(p_action text,p_chapter uuid,p_session uuid default null,p_question uuid default null,p_response jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_uid uuid:=auth.uid();
 v_s uroexpert_retake.sessions%rowtype;
 v_set jsonb; v_q jsonb; v_response jsonb; v_questions jsonb; v_result jsonb; v_history jsonb; v_base jsonb;
 v_total integer; v_answered integer; v_correct integer; v_excluded integer; v_available integer;
begin
 if v_uid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in with a registered account'; end if;
 if p_action is null or p_action not in ('list','start','get','answer','finish') or p_chapter is null then raise exception 'Invalid retake request'; end if;
 if not exists(select 1 from public.chapters c join public.books b on b.id=c.book_id where c.id=p_chapter and c.is_published and b.is_published) then raise exception 'Chapter unavailable';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text||':'||p_chapter::text,37));
 select coalesce(jsonb_agg(x.result_row order by x.finished_at desc),'[]'::jsonb) into v_history from(
   select s.finished_at,jsonb_build_object('id',s.id,'started_at',s.started_at,'finished_at',s.finished_at,'result',s.result) as result_row
   from uroexpert_retake.sessions s where s.user_id=v_uid and s.chapter_id=p_chapter and s.finished_at is not null order by s.finished_at desc,s.id limit 20
 ) x;
 if p_action in ('list','start') then
  select * into v_s from uroexpert_retake.sessions s where s.user_id=v_uid and s.chapter_id=p_chapter and s.finished_at is null;
  if p_action='list' then
   return jsonb_build_object('history',v_history,'active_id',v_s.id);
  end if;
  if not found then
   v_set:=uroexpert_retake.snapshot(p_chapter);
   v_total:=jsonb_array_length(v_set);
   if v_total=0 then raise exception 'No published, supported questions with valid keys in this chapter';end if;
   select count(*) into v_available from public.questions where chapter_id=p_chapter and is_published;
   v_excluded:=greatest(0,v_available-v_total);
   with eligible as (select (s->>'id')::uuid as id from jsonb_array_elements(v_set) s),latest as (
    select distinct on (a.question_id) a.question_id,a.is_correct from public.daily_question_activity a join eligible e on e.id=a.question_id where a.user_id=v_uid and a.is_correct is not null order by a.question_id,a.answered_at desc nulls last,a.id desc
   )
   select jsonb_build_object('total',v_total,'answered',count(*),'correct',count(*) filter(where is_correct)) into v_base from latest;
   insert into uroexpert_retake.sessions(user_id,chapter_id,question_set,baseline,excluded) values(v_uid,p_chapter,v_set,v_base,v_excluded) returning * into v_s;
  end if;
 else
  select * into v_s from uroexpert_retake.sessions s where s.id=p_session and s.user_id=v_uid and s.chapter_id=p_chapter;
  if not found then raise exception 'Retake not found';end if;
 end if;
 v_total:=jsonb_array_length(v_s.question_set);
 if p_action='answer' then
  if v_s.finished_at is not null then raise exception 'Retake already finished';end if;
  select s into v_q from jsonb_array_elements(v_s.question_set) s where s->>'id'=p_question::text;
  if not found then raise exception 'Question is not part of this attempt';end if;
  if p_response is null or p_response='null'::jsonb or p_response='[]'::jsonb or p_response='{}'::jsonb then
   update uroexpert_retake.sessions set answers=answers-p_question::text where id=v_s.id returning * into v_s;
  else
   if v_q->>'type'='single_choice' then
    if jsonb_typeof(p_response)<>'string' or not (v_q->'choices' ? (p_response#>>'{}')) then raise exception 'Invalid choice';end if;
    v_response:=p_response;
   elsif v_q->>'type'='multiple_select' then
    if jsonb_typeof(p_response)<>'array' or jsonb_array_length(p_response)>jsonb_array_length(v_q->'choices') then raise exception 'Invalid multiple response';end if;
    if exists(select 1 from jsonb_array_elements(p_response) a where jsonb_typeof(a)<>'string' or not (v_q->'choices' ? (a#>>'{}'))) or (select count(distinct x) from jsonb_array_elements_text(p_response) x)<>jsonb_array_length(p_response) then raise exception 'Invalid or duplicate choice';end if;
    select jsonb_agg(x order by x) into v_response from jsonb_array_elements_text(p_response) x;
   elsif v_q->>'type'='matching' then
    if jsonb_typeof(p_response)<>'object' then raise exception 'Invalid matching response';end if;
    if exists(select 1 from jsonb_each(p_response) a where not (v_q->'items' ? a.key) or jsonb_typeof(a.value)<>'string' or not (v_q->'options' ? (a.value#>>'{}'))) then raise exception 'Invalid matching pair';end if;
    v_response:=p_response;
   else raise exception 'Unsupported question format';end if;
   update uroexpert_retake.sessions set answers=jsonb_set(answers,array[p_question::text],v_response) where id=v_s.id returning * into v_s;
  end if;
 end if;
 select count(*) filter(where uroexpert_retake.is_complete(q,v_s.answers->(q->>'id'))),
        count(*) filter(where uroexpert_retake.is_complete(q,v_s.answers->(q->>'id')) and v_s.answers->(q->>'id')=q->'key')
 into v_answered,v_correct from jsonb_array_elements(v_s.question_set) q;
 if p_action='finish' and v_s.finished_at is null then
  v_result:=jsonb_build_object('total',v_total,'answered',v_answered,'correct',v_correct,'incorrect',v_answered-v_correct,'unanswered',v_total-v_answered);
  update uroexpert_retake.sessions set result=v_result,finished_at=clock_timestamp() where id=v_s.id returning * into v_s;
 end if;
 if v_s.finished_at is not null then
  return jsonb_build_object('id',v_s.id,'chapter_id',v_s.chapter_id,'finished_at',v_s.finished_at,'result',v_s.result,'baseline',v_s.baseline,'excluded',v_s.excluded,'history',v_history);
 end if;
 -- Only get/start return question prompts. Never return answer keys before or after Finish.
 if p_action in ('start','get') then
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'type',s.value->>'type','stem',q.question_text,'source_question_number',q.source_question_number,
   'choices',case when s.value->>'type'='matching' then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'label',a.choice_label,'text',a.choice_text) order by a.sort_order nulls last,a.id) from public.answer_choices a where a.question_id=q.id and s.value->'choices' ? a.id::text),'[]'::jsonb) end,
   'matching',case when s.value->>'type'='matching' then jsonb_build_object(
   'items',(select jsonb_agg(jsonb_build_object('id',i->>'id','text',i->>'text') order by n) from jsonb_array_elements(q.matching_config->'items') with ordinality a(i,n) where s.value->'items' ? (i->>'id')),
   'options',(select jsonb_agg(jsonb_build_object('id',o->>'id','text',o->>'text') order by n) from jsonb_array_elements(q.matching_config->'options') with ordinality a(o,n) where s.value->'options' ? (o->>'id'))) else null end) order by s.ordinality),'[]'::jsonb)
   into v_questions from jsonb_array_elements(v_s.question_set) with ordinality s(value,ordinality)
   join public.questions q on q.id=(s.value->>'id')::uuid and q.chapter_id=p_chapter and q.is_published and md5(q.question_text)=s.value->>'stem_hash'
   and q.question_type=s.value->>'type';
  if jsonb_array_length(v_questions)<>v_total then raise exception 'Chapter content changed. Finish this attempt or contact the administrator';end if;
 end if;
 return jsonb_build_object('id',v_s.id,'chapter_id',v_s.chapter_id,'total',v_total,'answered',v_answered,'answers',v_s.answers,'finished_at',null,'excluded',v_s.excluded,'questions',v_questions);
end $$;
revoke all on function public.uroexpert_chapter_retake(text,uuid,uuid,uuid,jsonb) from public,anon;
grant execute on function public.uroexpert_chapter_retake(text,uuid,uuid,uuid,jsonb) to authenticated;
commit;
