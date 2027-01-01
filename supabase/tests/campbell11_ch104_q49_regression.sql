-- Campbell 11th review, chapter 104: original PDF Q49 (app item displayed as MCQ 56).
-- Content-only regression check; no printed question content or user data.
-- Run against the production content dataset; a staging dataset may omit this question.
select
  q.is_published and c.is_published and b.is_published as published,
  (select count(*) from public.answer_choices a where a.question_id=q.id)=5 as five_choices,
  (select md5(string_agg(a.choice_label||':'||a.choice_text,'|' order by a.sort_order)) from public.answer_choices a where a.question_id=q.id)='63961f724d2c39d074abe4145541f74d' as choices_match_verified_source,
  chosen.choice_label='c' and k.correct_choice_ids=array[chosen.id] as correct_key,
  q.explanation=k.explanation and md5(q.explanation)=md5('Both of the above.') as explanations_consistent
from public.questions q
join public.chapters c on c.id=q.chapter_id
join public.books b on b.id=c.book_id
join public.question_keys k on k.question_id=q.id
join public.answer_choices chosen on chosen.id=k.correct_choice_id and chosen.question_id=q.id
where q.id='f45dccf6-6cca-44d2-b634-934adb29b922'
  and b.id='1f603124-b91c-4155-b57f-1d7bb8e63b3d'
  and c.chapter_number=104;
