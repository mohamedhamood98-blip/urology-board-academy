CREATE FUNCTION public.uroexpert_book_progress_v1()
RETURNS TABLE(book_id uuid,total_mcqs bigint,answered_mcqs bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $function$
WITH personal AS (
 SELECT DISTINCT a.question_id
 FROM public.daily_question_activity a
 WHERE a.user_id=(SELECT auth.uid()) AND a.is_correct IS NOT NULL
   AND a.activity_date <= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Baghdad')::date
)
SELECT b.id AS book_id, count(q.id)::bigint AS total_mcqs, count(p.question_id)::bigint AS answered_mcqs
FROM public.books b
LEFT JOIN public.chapters c ON c.book_id=b.id AND c.is_published
LEFT JOIN public.questions q ON q.chapter_id=c.id AND q.is_published
LEFT JOIN personal p ON p.question_id=q.id
WHERE b.is_published AND (SELECT auth.uid()) IS NOT NULL
 AND NOT COALESCE(((SELECT auth.jwt())->>'is_anonymous')::boolean,false)
GROUP BY b.id
$function$;
REVOKE EXECUTE ON FUNCTION public.uroexpert_book_progress_v1() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.uroexpert_book_progress_v1() TO authenticated;
COMMENT ON FUNCTION public.uroexpert_book_progress_v1() IS 'Read-only per-book published MCQ totals and unique graded questions for the signed-in caller; respects existing RLS.';
