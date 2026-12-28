begin;
do $test$
declare
 uid uuid;
 q record;
 payload jsonb;
 alt uuid;
 ts timestamptz:=now()-interval '2 hours';
 expected_day date;
 result_status text;
 stored public.daily_question_activity%rowtype;
 count_test integer:=0;
 claims text;
begin
 select id into uid from auth.users where created_at<ts order by created_at limit 1;
 if uid is null then raise exception 'No existing account for rollback-only fixture'; end if;
 claims:=jsonb_build_object('sub',uid,'role','authenticated','is_anonymous',false)::text;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 perform set_config('request.jwt.claims',claims,true);
 expected_day:=(ts at time zone 'Asia/Baghdad')::date;
 for q in
  select distinct on (x.question_type) x.id,x.question_type,k.correct_choice_id,k.correct_choice_ids,k.answer_payload
  from public.questions x join public.question_keys k on k.question_id=x.id
  join public.chapters c on c.id=x.chapter_id join public.books b on b.id=c.book_id
  where x.is_published and c.is_published and b.is_published
  and not exists(select 1 from public.daily_question_activity a where a.user_id=uid and a.question_id=x.id and a.activity_date=expected_day)
  order by x.question_type,x.id
 loop
  payload:=jsonb_build_array(jsonb_build_object('question_id',q.id,'answered_at',ts,'response',case q.question_type when 'single_choice' then to_jsonb(q.correct_choice_id) when 'multiple_select' then to_jsonb(q.correct_choice_ids) when 'matching' then q.answer_payload end));
  select sync_status into result_status from public.uroexpert_sync_offline_mcq(payload);
  if result_status is distinct from 'saved' then raise exception 'Insert failed for %: %',q.question_type,result_status;end if;
  select * into stored from public.daily_question_activity a where a.user_id=uid and a.question_id=q.id and a.activity_date=expected_day;
  if stored.is_correct is distinct from true or stored.answered_at is distinct from ts then raise exception 'Incorrect marking or date for %',q.question_type;end if;
  select sync_status into result_status from public.uroexpert_sync_offline_mcq(payload);
  if result_status is distinct from 'already_synced' then raise exception 'Replay failed for %: %',q.question_type,result_status;end if;
  if q.question_type='single_choice' then
    select id into alt from public.answer_choices where question_id=q.id and id<>q.correct_choice_id limit 1;
    if alt is null then raise exception 'Test choice missing';end if;
    select sync_status into result_status from public.uroexpert_sync_offline_mcq(jsonb_build_array(jsonb_build_object('question_id',q.id,'answered_at',ts,'response',alt)));
    if result_status is distinct from 'conflict' then raise exception 'Existing answer overwrite guard failed';end if;
    if not exists(select 1 from public.daily_question_activity where user_id=uid and question_id=q.id and activity_date=expected_day and selected_choice_id=q.correct_choice_id and is_correct) then raise exception 'Existing answer changed';end if;
  end if;
  count_test:=count_test+1;
 end loop;
 if count_test<>3 then raise exception 'Expected tests of 3 question types, got %',count_test;end if;
 select sync_status into result_status from public.uroexpert_sync_offline_mcq('[{"question_id":"00000000-0000-0000-0000-000000000000","answered_at":"2026-12-28T12:00:00Z","response":"00000000-0000-0000-0000-000000000000"}]');
 if result_status is distinct from 'rejected' then raise exception 'Invalid question not rejected';end if;
 if has_function_privilege('anon','public.uroexpert_sync_offline_mcq(jsonb)','EXECUTE') then raise exception 'Anonymous execute allowed';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated','is_anonymous',true)::text,true);
 begin
  perform * from public.uroexpert_sync_offline_mcq('[]');
  raise exception 'Anonymous user accepted';
 exception when insufficient_privilege then null;
 end;
end $test$;
rollback;
select 'rollback-only checks passed: three question formats, original timestamp, replay, conflict, invalid answer, anonymous denial' as result;