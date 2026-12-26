begin;
-- Personal aggregate analytics. No data is changed or returned from other accounts.
create function public.uroexpert_analytics(p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
 v_uid uuid := auth.uid();
 v_today date := (current_timestamp at time zone 'Asia/Baghdad')::date;
 v_from date;
 v_payload jsonb;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if p_days is null or p_days not in (0,7,30,90) then raise exception 'Invalid analytics period'; end if;
 v_from:=case when p_days=0 then null else v_today-(p_days-1) end;
 with catalog as materialized (
   select q.id,q.chapter_id,ch.title as chapter_title,ch.chapter_number,ch.sort_order,
     case when b.title ~* '^AUA[[:space:]]+20[0-9]{2}' then 'AUA MCQ Review' else b.title end as source,
     b.title as book_title
   from public.questions q join public.chapters ch on ch.id=q.chapter_id and ch.is_published
   join public.books b on b.id=ch.book_id and b.is_published where q.is_published
 ), activity as materialized (
   select a.question_id,a.is_correct,a.answered_at,a.activity_date,a.id
   from public.daily_question_activity a join catalog c on c.id=a.question_id
   where a.user_id=v_uid and a.is_correct is not null and (v_from is null or a.activity_date>=v_from)
     and a.activity_date<=v_today
 ), latest as (
   select distinct on (question_id) question_id,is_correct from activity order by question_id,answered_at desc nulls last,id desc
 ), chapter_stats as (
   select c.source,c.book_title,c.chapter_id,c.chapter_title,c.chapter_number,c.sort_order,
     count(*) as total,count(l.question_id) as attempted,count(*) filter(where l.is_correct) as correct
   from catalog c left join latest l on l.question_id=c.id
   group by c.source,c.book_title,c.chapter_id,c.chapter_title,c.chapter_number,c.sort_order
 ), source_stats as (
   select source,sum(total) as total,sum(attempted) as attempted,sum(correct) as correct
   from chapter_stats group by source
 ), daily as (
   select activity_date as day,count(*) as attempts,count(*) filter(where is_correct) as correct
   from activity where activity_date>=v_today-29 group by activity_date
 ), exams as (
   select s.id,s.started_at,coalesce(s.finished_at,s.deadline) as finished_at,
     jsonb_array_length(s.questions) as total,
     (select count(*) from jsonb_object_keys(s.answers)) as answered,
     (select count(*) from jsonb_array_elements(s.questions) q where s.answers->>(q->>'id')=q->>'correct_choice_id') as correct
   from uroexpert_exam.sessions s where s.user_id=v_uid and (s.finished_at is not null or s.deadline<=current_timestamp)
     and (v_from is null or (coalesce(s.finished_at,s.deadline) at time zone 'Asia/Baghdad')::date>=v_from)
   order by coalesce(s.finished_at,s.deadline) desc,s.id limit 20
 )
 select jsonb_build_object(
   'period_days',p_days,'today',v_today,'from',v_from,
   'summary',jsonb_build_object('total',(select count(*) from catalog),'attempted',(select count(*) from latest),
     'correct',(select count(*) from latest where is_correct),'attempts',(select count(*) from activity),
     'active_days',(select count(distinct activity_date) from activity)),
   'sources',coalesce((select jsonb_agg(to_jsonb(src) order by src.source) from source_stats src),'[]'::jsonb),
   'chapters',coalesce((select jsonb_agg(to_jsonb(ch) order by ch.source,ch.book_title,ch.sort_order nulls last,ch.chapter_title) from chapter_stats ch),'[]'::jsonb),
   'daily',coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from daily d),'[]'::jsonb),
   'exams',coalesce((select jsonb_agg(to_jsonb(e) order by e.finished_at desc,e.id) from exams e),'[]'::jsonb)
 ) into v_payload;
 return v_payload;
end $$;
revoke all on function public.uroexpert_analytics(integer) from public,anon;
grant execute on function public.uroexpert_analytics(integer) to authenticated;
commit;
