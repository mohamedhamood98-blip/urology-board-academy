begin;
-- Read an already-attempted question without adding or modifying activity.
create function public.uroexpert_review_answer(p_question_id uuid,p_choice_id uuid)
returns table(is_correct boolean,correct_choice_label text,correct_choice_text text,explanation text)
language plpgsql stable security definer set search_path = ''
as $$
declare v_user_id uuid := auth.uid();
begin
 if v_user_id is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.daily_question_activity a where a.user_id=v_user_id and a.question_id=p_question_id and a.selected_choice_id is not null) then
   raise exception 'Answer this question once before reviewing';
 end if;
 if not exists(select 1 from public.answer_choices c where c.id=p_choice_id and c.question_id=p_question_id) then raise exception 'Invalid answer choice'; end if;
 return query
 select p_choice_id=k.correct_choice_id,c.choice_label,c.choice_text,coalesce(k.explanation,q.explanation)
 from public.questions q join public.question_keys k on k.question_id=q.id
 join public.answer_choices c on c.id=k.correct_choice_id and c.question_id=q.id
 where q.id=p_question_id and q.is_published and q.question_type='single_choice';
end $$;
revoke all on function public.uroexpert_review_answer(uuid,uuid) from public,anon;
grant execute on function public.uroexpert_review_answer(uuid,uuid) to authenticated;
commit;
