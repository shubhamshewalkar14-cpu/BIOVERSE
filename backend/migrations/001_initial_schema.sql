-- BIOVERSE — The Living Atlas
-- Initial PostgreSQL / Supabase schema migration (Phase 6)
-- Includes Row Level Security (RLS) policies, foreign keys, and lookup indexes.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. User Profiles (linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  preferred_level TEXT NOT NULL DEFAULT 'beginner' CHECK (preferred_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_sex TEXT NOT NULL DEFAULT 'male' CHECK (preferred_sex IN ('male', 'female')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Verified Anatomy Catalog Structures
CREATE TABLE IF NOT EXISTS public.anatomy_structures (
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  latin_name TEXT,
  system_layer TEXT NOT NULL,
  category TEXT NOT NULL,
  region TEXT,
  function_summary TEXT,
  sex_scope TEXT CHECK (sex_scope IN ('male', 'female')),
  reference_source TEXT NOT NULL DEFAULT 'open-anatomy-3d v0.1.0',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anatomy_category ON public.anatomy_structures(category);
CREATE INDEX IF NOT EXISTS idx_anatomy_layer ON public.anatomy_structures(system_layer);

-- 3. Guided Lessons
CREATE TABLE IF NOT EXISTS public.lessons (
  id TEXT PRIMARY KEY,
  system_id TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  body_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  reference_source TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 4. Quizzes & Questions
CREATE TABLE IF NOT EXISTS public.quizzes (
  id TEXT PRIMARY KEY,
  question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'tf', 'identify')),
  prompt TEXT NOT NULL,
  options_json JSONB NOT NULL,
  answer_index INTEGER NOT NULL,
  target_structure_key TEXT REFERENCES public.anatomy_structures(key),
  explanation TEXT NOT NULL
);

-- 5. User Quiz Attempts
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0),
  total INTEGER NOT NULL CHECK (total > 0),
  wrong_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON public.quiz_attempts(user_id, created_at DESC);

-- 6. User Bookmarks
CREATE TABLE IF NOT EXISTS public.bookmarks (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  structure_key TEXT NOT NULL REFERENCES public.anatomy_structures(key) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, structure_key)
);

-- 7. Lesson Progress
CREATE TABLE IF NOT EXISTS public.learning_progress (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, lesson_id)
);

-- 8. Flashcard Progress
CREATE TABLE IF NOT EXISTS public.flashcard_progress (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  mastered BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, card_id)
);

-- Enable Row Level Security on all user-scoped tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles owner access" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Quiz attempts owner access" ON public.quiz_attempts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bookmarks owner access" ON public.bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Learning progress owner access" ON public.learning_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Flashcard progress owner access" ON public.flashcard_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
