-- Run after the migration in a transaction on an authorized test database.
-- No test records persist; no user identifiers or medical content are returned.
begin;
do $test$
declare
 v_uid uuid;
 v_other uuid := '00000000-0000-0000-0000-000000000000';
 v_exam jsonb;
 v_result jsonb;
 v_q uuid;
 v_choice uuid;
 v_id uuid;
 v_denied boolean;
 v_before bigint;
 v_after bigint;
begin
 if has_function_privilege('anon','public.uroexpert_mock_exam(text,uuid,integer,integer,uuid[],uuid,uuid,boolean)','EXECUTE')
    or not has_function_privilege('authenticated','public.uroexpert_mock_exam(text,uuid,integer,integer,uuid[],uuid,uuid,boolean)','EXECUTE')
    or has_schema_privilege('authenticated','uroexpert_exam','USAGE') then
   raise exception 'Unexpected permissions';
 end if;
 select u.id into v_uid from auth.users u
 where not exists(select 1 from uroexpert_exam.sessions s where s.user_id=u.id and s.finished_at is null)
 limit 1;
 if v_uid is null then raise exception 'No available test account'; end if;
 perform set_config('request.jwt.claim.sub',v_uid::text,true);
 select count(*) into v_before from public.daily_question_activity where user_id=v_uid;
 v_exam:=public.uroexpert_mock_exam('start',p_count=>25,p_minutes=>10);
 v_id:=(v_exam->>'id')::uuid;
 if jsonb_array_length(v_exam->'questions')<>25 or v_exam->>'finished_at' is not null then raise exception 'Start failed'; end if;
 if exists(select 1 from jsonb_array_elements(v_exam->'questions') q where q ? 'correct_choice_id' or q ? 'explanation') then raise exception 'Answer key leaked'; end if;
 if (public.uroexpert_mock_exam('start',p_count=>50,p_minutes=>60)->>'id')::uuid<>v_id then raise exception 'Duplicate active session'; end if;
 v_q:=(v_exam->'questions'->0->>'id')::uuid;
 v_choice:=(v_exam->'questions'->0->'choices'->0->>'id')::uuid;
 v_result:=public.uroexpert_mock_exam('answer',p_session=>v_id,p_question=>v_q,p_choice=>v_choice);
 if v_result->'answers'->>v_q::text is distinct from v_choice::text or v_result ? 'questions' then raise exception 'Autosave failed or leaked questions'; end if;
 v_result:=public.uroexpert_mock_exam('flag',p_session=>v_id,p_question=>v_q,p_flag=>true);
 if not (v_result->'flags' ? v_q::text) then raise exception 'Flag failed'; end if;
 v_result:=public.uroexpert_mock_exam('get',p_session=>v_id);
 if v_result->'answers'->>v_q::text is distinct from v_choice::text then raise exception 'Resume failed'; end if;
 v_denied:=false;
 begin
   perform public.uroexpert_mock_exam('answer',p_session=>v_id,p_question=>v_q,p_choice=>v_other);
 exception when raise_exception then
   if sqlerrm='Invalid choice' then v_denied:=true; else raise; end if;
 end;
 if not v_denied then raise exception 'Invalid choice allowed'; end if;
 perform set_config('request.jwt.claim.sub',v_other::text,true);
 v_denied:=false;
 begin
   perform public.uroexpert_mock_exam('get',p_session=>v_id);
 exception when raise_exception then
   if sqlerrm='Exam not found' then v_denied:=true; else raise; end if;
 end;
 if not v_denied then raise exception 'Other account accessed exam'; end if;
 perform set_config('request.jwt.claim.sub',v_uid::text,true);
 v_result:=public.uroexpert_mock_exam('finish',p_session=>v_id);
 if v_result->>'finished_at' is null or not (v_result->'questions'->0 ? 'correct_choice_id') then raise exception 'Result missing'; end if;
 if (v_result->>'correct')::int <> (case when v_result->'questions'->0->>'correct_choice_id'=v_choice::text then 1 else 0 end) then raise exception 'Incorrect score'; end if;
 -- An answer edit after finish must not change the saved score/answer.
 v_result:=public.uroexpert_mock_exam('answer',p_session=>v_id,p_question=>v_q,p_choice=>null);
 if v_result->'answers'->>v_q::text is distinct from v_choice::text then raise exception 'Closed exam changed'; end if;
 v_exam:=public.uroexpert_mock_exam('start',p_count=>25,p_minutes=>10);
 v_id:=(v_exam->>'id')::uuid;
 v_q:=(v_exam->'questions'->0->>'id')::uuid;
 v_choice:=(v_exam->'questions'->0->'choices'->0->>'id')::uuid;
 -- Simulate a passed deadline in the test session only.
 update uroexpert_exam.sessions set started_at=clock_timestamp()-interval '11 minutes',deadline=clock_timestamp()-interval '1 minute' where id=v_id;
 v_result:=public.uroexpert_mock_exam('answer',p_session=>v_id,p_question=>v_q,p_choice=>v_choice);
 if v_result->>'finished_at' is null or v_result->'answers' ? v_q::text then raise exception 'Late answer permitted'; end if;
 if v_result->>'finished_at' is distinct from v_result->>'deadline' then raise exception 'Incorrect expiration time'; end if;
 select count(*) into v_after from public.daily_question_activity where user_id=v_uid;
 if v_before<>v_after then raise exception 'Daily activity changed'; end if;
end $test$;
rollback;
select 'PASS: private sessions, keys hidden, resume, scoring, authorization, late answers rejected, daily activity unchanged' as verification;
