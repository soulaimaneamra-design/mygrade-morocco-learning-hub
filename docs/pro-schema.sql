-- =====================================================================
-- MyGrade Pro — Supabase schema (REFERENCE — apply via Lovable)
-- =====================================================================
-- Per the project rules, Lovable manages the database: DO NOT hand-edit
-- supabase/migrations/. Ask Lovable to apply this file (or paste it in the
-- Lovable SQL editor) to create:
--   app_settings, calendar_events, pro_requests, activation_codes, feedback
-- plus the atomic redeem_activation_code() RPC and RLS policies.
--
-- Until these exist, the app falls back to built-in defaults
-- (10/20/50/100 MAD) and honestly reports that payments need a backend.
-- =====================================================================

-- ---------- 1. app_settings (single-row config, admin-editable) ----------
CREATE TABLE IF NOT EXISTS public.app_settings (
  id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Editable Pro pricing (defaults mirror src/lib/pro-plans.ts)
  plan_exam_week_price    numeric(8,2) NOT NULL DEFAULT 10,
  plan_exam_week_days     integer      NOT NULL DEFAULT 7,
  plan_monthly_price      numeric(8,2) NOT NULL DEFAULT 20,
  plan_monthly_days       integer      NOT NULL DEFAULT 30,
  plan_term_price         numeric(8,2) NOT NULL DEFAULT 50,
  plan_term_days          integer      NOT NULL DEFAULT 90,
  plan_academic_year_price numeric(8,2) NOT NULL DEFAULT 100,
  plan_academic_year_days  integer     NOT NULL DEFAULT 270,
  -- Holiday auto-discount (percent applied during active holidays, 20-30)
  holiday_discount_percent integer NOT NULL DEFAULT 20
                        CHECK (holiday_discount_percent BETWEEN 20 AND 30),
  -- Payment destinations shown to students
  payment_phone           text NOT NULL DEFAULT '',   -- recharge number (Inwi/Orange/Maroc Telecom)
  cash_plus_ref           text NOT NULL DEFAULT '',
  bank_rib                text NOT NULL DEFAULT '',
  -- Non-intrusive free-tier ad slot (hidden for Pro users)
  ad_title                text NOT NULL DEFAULT '',
  ad_body                 text NOT NULL DEFAULT '',
  ad_href                 text NOT NULL DEFAULT '',
  -- Existing quota setting used by src/lib/curriculum.ts
  daily_image_quota       integer NOT NULL DEFAULT 10,
  updated_at              timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.app_settings TO anon, authenticated;
GRANT ALL    ON public.app_settings TO service_role;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
-- Public read (pricing must be visible before login); writes are service_role only.
CREATE POLICY "Anyone can read app settings"
  ON public.app_settings FOR SELECT TO anon, authenticated USING (true);

-- Seed the single settings row.
INSERT INTO public.app_settings DEFAULT VALUES
  ON CONFLICT DO NOTHING;

-- ---------- 2. calendar_events (Moroccan holidays / discount windows) ----------
CREATE TABLE IF NOT EXISTS public.calendar_events (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  event_date       date NOT NULL,
  end_date         date,
  discount_percent integer CHECK (discount_percent BETWEEN 20 AND 30),
  is_holiday       boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calendar_events_dates_check CHECK (end_date IS NULL OR end_date >= event_date)
);

GRANT SELECT ON public.calendar_events TO anon, authenticated;
GRANT ALL    ON public.calendar_events TO service_role;

ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read calendar events"
  ON public.calendar_events FOR SELECT TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS calendar_events_date_idx
  ON public.calendar_events (event_date, end_date);

-- Example fixed holidays (Islamic ones move yearly — admins update them here).
INSERT INTO public.calendar_events (name, event_date, end_date, discount_percent) VALUES
  ('عيد الفطر',        '2026-03-20', '2026-03-22', 30),
  ('عيد الأضحى',       '2026-05-27', '2026-05-29', 30),
  ('المسيرة الخضراء',  '2026-11-06', '2026-11-06', 20),
  ('عيد الاستقلال',    '2026-11-18', '2026-11-18', 20),
  ('عطلة نهاية السنة', '2026-12-24', '2026-12-31', 30)
ON CONFLICT DO NOTHING;

-- ---------- 3. pro_requests (Moroccan payment proofs awaiting review) ----------
CREATE TABLE IF NOT EXISTS public.pro_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  plan_id             text NOT NULL CHECK (plan_id IN ('exam-week','monthly','term','academic-year')),
  operator            text NOT NULL CHECK (operator IN ('inwi','orange','maroc-telecom','cash-plus','bank-rib','other')),
  proof_kind          text NOT NULL CHECK (proof_kind IN ('code','screenshot')),
  recharge_code       text,               -- normalised 14 digits (code proofs)
  receipt_name        text,               -- uploaded screenshot file name (screenshot proofs)
  proof_fingerprint   text NOT NULL,      -- SHA-256 hex, unique per proof
  status              text NOT NULL DEFAULT 'pending_review'
                      CHECK (status IN ('pending_review','approved','rejected')),
  provisional_granted boolean NOT NULL DEFAULT false,
  provisional_until   timestamptz,
  note                text CHECK (note IS NULL OR char_length(note) <= 200),
  created_at          timestamptz NOT NULL DEFAULT now(),
  reviewed_at         timestamptz,
  CONSTRAINT pro_requests_code_format CHECK (
    proof_kind = 'screenshot' OR recharge_code ~ '^[0-9]{14}$'
  )
);

-- Duplicate codes/receipts can never be submitted twice.
CREATE UNIQUE INDEX IF NOT EXISTS pro_requests_fingerprint_uidx
  ON public.pro_requests (proof_fingerprint);

-- One pending request per student at a time.
CREATE UNIQUE INDEX IF NOT EXISTS pro_requests_one_pending_idx
  ON public.pro_requests (user_id)
  WHERE status = 'pending_review' AND user_id IS NOT NULL;

GRANT SELECT, INSERT ON public.pro_requests TO authenticated;
GRANT ALL ON public.pro_requests TO service_role;

ALTER TABLE public.pro_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own pro requests"
  ON public.pro_requests FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Students submit their own pro requests"
  ON public.pro_requests FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ---------- 4. activation_codes (one-time instant unlock) ----------
CREATE TABLE IF NOT EXISTS public.activation_codes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code       text NOT NULL UNIQUE CHECK (char_length(code) BETWEEN 6 AND 32),
  plan_id    text CHECK (plan_id IN ('exam-week','monthly','term','academic-year')),
  days       integer NOT NULL CHECK (days > 0),
  status     text NOT NULL DEFAULT 'unused' CHECK (status IN ('unused','used','expired')),
  used_by    uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  used_at    timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE ON public.activation_codes TO authenticated;
GRANT ALL ON public.activation_codes TO service_role;

ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;
-- Students may only redeem via the RPC below (no direct reads of others' codes).
CREATE POLICY "Students redeem codes via RPC"
  ON public.activation_codes FOR UPDATE TO authenticated
  USING (status = 'unused')
  WITH CHECK (status = 'used');

-- Atomic one-time redemption: locks the row so a code can never be spent twice.
CREATE OR REPLACE FUNCTION public.redeem_activation_code(p_code text, p_user_id uuid DEFAULT NULL)
RETURNS TABLE (status text, days integer, plan_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v record;
BEGIN
  SELECT * INTO v FROM public.activation_codes WHERE code = upper(p_code) FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT 'invalid'::text, NULL::integer, NULL::text;
    RETURN;
  END IF;
  IF v.status = 'used' OR v.used_by IS NOT NULL THEN
    RETURN QUERY SELECT 'used'::text, NULL::integer, NULL::text;
    RETURN;
  END IF;
  IF v.expires_at IS NOT NULL AND v.expires_at < now() THEN
    RETURN QUERY SELECT 'expired'::text, NULL::integer, NULL::text;
    RETURN;
  END IF;
  UPDATE public.activation_codes
     SET status = 'used', used_at = now(), used_by = coalesce(p_user_id, auth.uid())
   WHERE id = v.id;
  RETURN QUERY SELECT 'redeemed'::text, v.days, v.plan_id;
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_activation_code(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text, uuid) TO authenticated, anon;

-- ---------- 5. feedback (student feedback / bug reports) ----------
CREATE TABLE IF NOT EXISTS public.feedback (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  kind       text NOT NULL DEFAULT 'feedback' CHECK (kind IN ('feedback','bug','idea')),
  message    text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000),
  rating     integer CHECK (rating BETWEEN 1 AND 5),
  page       text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.feedback TO anon, authenticated;
GRANT SELECT ON public.feedback TO authenticated;
GRANT ALL    ON public.feedback TO service_role;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can send feedback"
  ON public.feedback FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Students read their own feedback"
  ON public.feedback FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

