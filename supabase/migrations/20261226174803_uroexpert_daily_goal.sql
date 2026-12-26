begin;
create function public.uroexpert_daily_goal() returns jsonb
language sql stable security invoker set search_path='' as $$
 with context as (select auth.uid() as uid,(current_timestamp at time zone 'Asia/Baghdad')::date as today),
 daily as (
  select a.activity_date as day,count(*)::integer as attempts
  from public.daily_question_activity a cross join context c
  where a.user_id=c.uid and a.is_correct is not null and a.activity_date between c.today-6 and c.today
  group by a.activity_date
 ), days as (
  select c.today-i as day,coalesce(d.attempts,0) as attempts
  from context c cross join generate_series(0,6) i left join daily d on d.day=c.today-i
 )
 select jsonb_build_object('today',c.today,'daily',(select jsonb_agg(to_jsonb(d) order by d.day) from days d))
 from context c where c.uid is not null
$$;
revoke all on function public.uroexpert_daily_goal() from public,anon;
grant execute on function public.uroexpert_daily_goal() to authenticated;
commit;
