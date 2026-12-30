-- Restrict browser API roles; user ownership remains enforced by 001 RLS.
REVOKE ALL ON public.profiles, public.quiz_attempts, public.bookmarks, public.learning_progress, public.flashcard_progress FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.quiz_attempts, public.bookmarks, public.learning_progress, public.flashcard_progress TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.anatomy_structures, public.lessons, public.quizzes FROM anon, authenticated;
REVOKE ALL ON public.quizzes FROM anon, authenticated;
