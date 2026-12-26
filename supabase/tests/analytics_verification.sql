-- Aggregate verification only; no study or exam rows are modified.
begin;
do $test$
declare
 v_uid uuid;
 v_empty jsonb;
 v_actual jsonb;
 v_period jsonb;
 v_total bigint;
 v_attempted bigint;
 v_correct bigint;
 v_attempts bigint;
 v_exams bigint;
 v_denied boolean:=false;
begin
 if has_function_privilege('anon','public.uroexpert_analytics(integer)','EXECUTE')
 or not has_function_privilege('authenticated','public.uroexpert_analytics(integer)','EXECUTE')
 or not exists(select 1 from pg_proc p where p.oid='public.uroexpert_analytics(integer)'::regprocedure and p.provolatile='s') then
  raise exception 'Unexpected analytics privileges or volatility';
 end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000000',true);
 v_empty:=public.uroexpert_analytics(0);
 if (v_empty->'summary'->>'attempted')::int<>0 or jsonb_array_length(v_empty->'exams')<>0 then raise exception 'Cross-account aggregate leak'; end if;
 select count(*) into v_total from public.questions q join public.chapters c on c.id=q.chapter_id and c.is_published join public.books b on b.id=c.book_id and b.is_published where q.is_published;
 if (v_empty->'summary'->>'total')::bigint<>v_total then raise exception 'Published denominator mismatch'; end if;
 select u.id into v_uid from auth.users u order by u.id limit 1;
 if v_uid is null then raise exception 'No available test account'; end if;
 perform set_config('request.jwt.claim.sub',v_uid::text,true);
 v_actual:=public.uroexpert_analytics(0);
 v_period:=public.uroexpert_analytics(7);
 with eligible as (
   select a.* from public.daily_question_activity a join public.questions q on q.id=a.question_id and q.is_published
    join public.chapters c on c.id=q.chapter_id and c.is_published join public.books b on b.id=c.book_id and b.is_published
    where a.user_id=v_uid and a.is_correct is not null and a.activity_date<=(current_timestamp at time zone 'Asia/Baghdad')::date
 ), most_recent as (
  select distinct on (question_id) question_id,is_correct from eligible order by question_id,answered_at desc nulls last,id desc
 )
 select (select count(*) from most_recent),(select count(*) from most_recent where is_correct),(select count(*) from eligible) into v_attempted,v_correct,v_attempts;
 if (v_actual->'summary'->>'attempted')::bigint<>v_attempted or (v_actual->'summary'->>'correct')::bigint<>v_correct or (v_actual->'summary'->>'attempts')::bigint<>v_attempts then raise exception 'Personal aggregate mismatch'; end if;
 if (v_period->'summary'->>'attempted')::bigint>v_attempted then raise exception 'Period filtering mismatch'; end if;
 if (select coalesce(sum((c->>'attempted')::bigint),0) from jsonb_array_elements(v_actual->'chapters') c)<>v_attempted then raise exception 'Chapter rollup mismatch'; end if;
 if (select coalesce(sum((s->>'total')::bigint),0) from jsonb_array_elements(v_actual->'sources') s)<>v_total then raise exception 'Source rollup mismatch'; end if;
 select count(*) into v_exams from uroexpert_exam.sessions s where s.user_id=v_uid and (s.finished_at is not null or s.deadline<=current_timestamp);
 if jsonb_array_length(v_actual->'exams')<>least(v_exams,20) then raise exception 'Exam history mismatch'; end if;
 begin
  perform public.uroexpert_analytics(1);
 exception when raise_exception then
  if sqlerrm='Invalid analytics period' then v_denied:=true; else raise; end if;
 end;
 if not v_denied then raise exception 'Invalid period allowed'; end if;
end $test$;
rollback;
select 'PASS: personal aggregate, zero-data account isolation, catalog/period/source/chapter totals, exam history, read-only privileges' as verification;
