begin;
-- Separate, private examination records. Existing questions and daily activity are never written.
create schema uroexpert_exam;
revoke all on schema uroexpert_exam from public, anon, authenticated;
create table uroexpert_exam.sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 started_at timestamptz not null,
 deadline timestamptz not null,
 finished_at timestamptz,
 questions jsonb not null,
 answers jsonb not null default '{}'::jsonb,
 flags jsonb not null default '{}'::jsonb,
 check (deadline > started_at),
 check (finished_at is null or finished_at >= started_at)
);
alter table uroexpert_exam.sessions enable row level security;
revoke all on uroexpert_exam.sessions from public, anon, authenticated;
create unique index mock_exam_one_active on uroexpert_exam.sessions(user_id) where finished_at is null;
create index mock_exam_history on uroexpert_exam.sessions(user_id, started_at desc);

-- Single authenticated RPC. Server time controls admission of answers and finalization.
-- The private snapshot contains stable stems, options and keys; keys never enter an active response.
create function public.uroexpert_mock_exam(
 p_action text, p_session uuid default null, p_count integer default null,
 p_minutes integer default null, p_book_ids uuid[] default null,
 p_question uuid default null, p_choice uuid default null, p_flag boolean default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 v_uid uuid := auth.uid();
 v_now timestamptz;
 v_session uroexpert_exam.sessions%rowtype;
 v_questions jsonb;
 v_question jsonb;
 v_correct integer;
 v_answered integer;
 v_remaining integer;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if p_action is null or p_action not in ('history','start','get','answer','flag','finish') then
   raise exception 'Invalid exam action';
 end if;
 -- Serialize this account's requests (including concurrent browser tabs).
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 12));
 v_now := clock_timestamp();
 update uroexpert_exam.sessions s set finished_at=s.deadline
 where s.user_id=v_uid and s.finished_at is null and s.deadline<=v_now;
 if p_action='history' then
   return jsonb_build_object('history',coalesce((
     select jsonb_agg(row_data order by started_at desc) from (
       select s.started_at,jsonb_build_object('id',s.id,'started_at',s.started_at,'deadline',s.deadline,
         'finished_at',s.finished_at,'total',jsonb_array_length(s.questions),
         'answered',(select count(*) from jsonb_object_keys(s.answers)),
         'correct',case when s.finished_at is not null then
           (select count(*) from jsonb_array_elements(s.questions) q where s.answers->>(q->>'id')=q->>'correct_choice_id') else null end) as row_data
       from uroexpert_exam.sessions s where s.user_id=v_uid
       order by (s.finished_at is null) desc, s.started_at desc limit 21
     ) recent
   ),'[]'::jsonb));
 end if;
 if p_action='start' then
   select * into v_session from uroexpert_exam.sessions s where s.user_id=v_uid and s.finished_at is null;
   if not found then
     if p_count is null or p_count not in (25,50,100,150) or p_minutes is null or p_minutes<10 or p_minutes>240
      or (p_book_ids is not null and (cardinality(p_book_ids)=0 or cardinality(p_book_ids)>100)) then
       raise exception 'Invalid examination settings';
     end if;
     -- Only published single-choice questions with a valid key and at least two choices.
     select jsonb_agg(jsonb_build_object('id',x.id,'stem',x.question_text,'book',x.book_title,
       'chapter',x.chapter_title,'source_question_number',x.source_question_number,
       'choices',(select jsonb_agg(jsonb_build_object('id',c.id,'label',c.choice_label,'text',c.choice_text) order by c.sort_order,c.id)
         from public.answer_choices c where c.question_id=x.id),
       'correct_choice_id',x.correct_choice_id,'explanation',x.explanation) order by x.rnd)
       into v_questions
     from (
       select q.id,q.question_text,b.title as book_title,ch.title as chapter_title,q.source_question_number,
         k.correct_choice_id,coalesce(k.explanation,q.explanation) as explanation,random() as rnd
       from public.questions q
       join public.chapters ch on ch.id=q.chapter_id and ch.is_published
       join public.books b on b.id=ch.book_id and b.is_published
       join public.question_keys k on k.question_id=q.id
       join public.answer_choices kc on kc.id=k.correct_choice_id and kc.question_id=q.id
       where q.is_published and q.question_type='single_choice'
         and (p_book_ids is null or b.id=any(p_book_ids))
         and (select count(*) from public.answer_choices c where c.question_id=q.id)>=2
       order by rnd limit p_count
     ) x;
     if coalesce(jsonb_array_length(v_questions),0)<>p_count then
       raise exception 'Not enough eligible questions. Choose a smaller exam or more sources.';
     end if;
     v_now := clock_timestamp();
     insert into uroexpert_exam.sessions(user_id,started_at,deadline,questions)
     values(v_uid,v_now,v_now+make_interval(mins=>p_minutes),v_questions) returning * into v_session;
   end if;
 else
   select * into v_session from uroexpert_exam.sessions s where s.id=p_session and s.user_id=v_uid;
   if not found then raise exception 'Exam not found'; end if;
 end if;
 v_now := clock_timestamp();
 if v_session.finished_at is null and v_now>=v_session.deadline then
   update uroexpert_exam.sessions s set finished_at=s.deadline where s.id=v_session.id returning * into v_session;
 end if;
 if v_session.finished_at is null and p_action in ('answer','flag') then
   select q into v_question from jsonb_array_elements(v_session.questions) q where q->>'id'=p_question::text;
   if not found then raise exception 'Question not in this exam'; end if;
   if p_action='answer' then
     if p_choice is not null and not exists(select 1 from jsonb_array_elements(v_question->'choices') c where c->>'id'=p_choice::text) then
       raise exception 'Invalid choice';
     end if;
     update uroexpert_exam.sessions s
       set answers=case when p_choice is null then s.answers-p_question::text else jsonb_set(s.answers,array[p_question::text],to_jsonb(p_choice::text)) end
       where s.id=v_session.id returning * into v_session;
   else
     if p_flag is null then raise exception 'Invalid flag'; end if;
     update uroexpert_exam.sessions s
       set flags=case when p_flag then jsonb_set(s.flags,array[p_question::text],'true'::jsonb) else s.flags-p_question::text end
       where s.id=v_session.id returning * into v_session;
   end if;
 elsif v_session.finished_at is null and p_action='finish' then
   update uroexpert_exam.sessions s set finished_at=least(v_now,s.deadline)
     where s.id=v_session.id returning * into v_session;
 end if;
 v_remaining:=greatest(0,ceil(extract(epoch from (v_session.deadline-clock_timestamp())))::integer);
 if v_session.finished_at is null and p_action in ('answer','flag') then
   return jsonb_build_object('id',v_session.id,'remaining_seconds',v_remaining,'finished_at',null,
     'answers',v_session.answers,'flags',v_session.flags);
 end if;
 select count(*) into v_answered from jsonb_object_keys(v_session.answers);
 if v_session.finished_at is null then
   select jsonb_agg(q-'correct_choice_id'-'explanation' order by ord) into v_questions
     from jsonb_array_elements(v_session.questions) with ordinality as items(q,ord);
 else
   v_questions:=v_session.questions;
   select count(*) into v_correct from jsonb_array_elements(v_questions) q where v_session.answers->>(q->>'id')=q->>'correct_choice_id';
 end if;
 return jsonb_build_object('id',v_session.id,'started_at',v_session.started_at,'deadline',v_session.deadline,
   'finished_at',v_session.finished_at,'remaining_seconds',case when v_session.finished_at is null then v_remaining else 0 end,
   'questions',v_questions,'answers',v_session.answers,'flags',v_session.flags,'answered',v_answered,'correct',v_correct);
end $$;
revoke all on function public.uroexpert_mock_exam(text,uuid,integer,integer,uuid[],uuid,uuid,boolean) from public,anon;
grant execute on function public.uroexpert_mock_exam(text,uuid,integer,integer,uuid[],uuid,uuid,boolean) to authenticated;
commit;
