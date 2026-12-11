-- =========================================================
-- MyGrade: student profiles, subjects, grades, study sessions
-- =========================================================

-- ---------- Shared helper: keep updated_at current ----------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------- 1. Student profiles ----------
CREATE TABLE public.profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name  text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 40),
  level_id   text CHECK (level_id IS NULL OR char_length(level_id) BETWEEN 1 AND 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, level_id) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students read their own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

CREATE POLICY "Students update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- 2. Subjects ----------
CREATE TABLE public.subjects (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL DEFAULT auth.uid()
              REFERENCES public.profiles (id) ON DELETE CASCADE,
  name        text NOT NULL DEFAULT '' CHECK (char_length(name) <= 60),
  coefficient numeric(4,2) NOT NULL DEFAULT 1 CHECK (coefficient > 0),
  position    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)  -- lets grades and sessions prove the subject has the same owner
);

CREATE INDEX subjects_user_id_position_idx ON public.subjects (user_id, position);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects TO authenticated;
GRANT ALL ON public.subjects TO service_role;

ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students read their own subjects"
  ON public.subjects FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students add their own subjects"
  ON public.subjects FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students update their own subjects"
  ON public.subjects FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students delete their own subjects"
  ON public.subjects FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE TRIGGER subjects_set_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- 3. Grades and tests ----------
CREATE TABLE public.grades (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL DEFAULT auth.uid()
             REFERENCES public.profiles (id) ON DELETE CASCADE,
  subject_id uuid NOT NULL,
  label      text NOT NULL DEFAULT '' CHECK (char_length(label) <= 60),
  score      numeric(4,2) NOT NULL CHECK (score >= 0 AND score <= 20),
  test_date  date,
  position   integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- a grade can only belong to a subject owned by the same student
  FOREIGN KEY (subject_id, user_id)
    REFERENCES public.subjects (id, user_id) ON DELETE CASCADE
);

CREATE INDEX grades_subject_id_user_id_idx ON public.grades (subject_id, user_id);
CREATE INDEX grades_user_id_idx ON public.grades (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.grades TO authenticated;
GRANT ALL ON public.grades TO service_role;

ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students read their own grades"
  ON public.grades FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students add their own grades"
  ON public.grades FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students update their own grades"
  ON public.grades FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students delete their own grades"
  ON public.grades FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE TRIGGER grades_set_updated_at
  BEFORE UPDATE ON public.grades
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- 4. Study planner sessions ----------
CREATE TABLE public.study_sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL DEFAULT auth.uid()
                REFERENCES public.profiles (id) ON DELETE CASCADE,
  subject_id    uuid,                       -- optional link to one of the student's subjects
  subject_label text NOT NULL DEFAULT '' CHECK (char_length(subject_label) <= 40),
  title         text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  day_of_week   smallint NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),  -- 1 = Monday
  is_done       boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  -- if the subject is deleted, the session stays and only the link is cleared
  FOREIGN KEY (subject_id, user_id)
    REFERENCES public.subjects (id, user_id) ON DELETE SET NULL (subject_id)
);

CREATE INDEX study_sessions_user_id_day_idx ON public.study_sessions (user_id, day_of_week);
CREATE INDEX study_sessions_subject_id_idx ON public.study_sessions (subject_id, user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_sessions TO authenticated;
GRANT ALL ON public.study_sessions TO service_role;

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students read their own study sessions"
  ON public.study_sessions FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students add their own study sessions"
  ON public.study_sessions FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students update their own study sessions"
  ON public.study_sessions FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Students delete their own study sessions"
  ON public.study_sessions FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE TRIGGER study_sessions_set_updated_at
  BEFORE UPDATE ON public.study_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Automatic profile on registration ----------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'full_name',
                  NEW.raw_user_meta_data ->> 'name', ''), 40)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at()  FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();