-- Unreel public beta: privacy cleanup, seat cap, daily reel-lookup caps, shared reel cache, client error log.
-- Safe to paste into the Supabase SQL editor as one script. Re-runnable.

-- 0. Fix sign-up. Migration 20260904190710 revoked EXECUTE on handle_new_user() from PUBLIC, which also
--    took it away from supabase_auth_admin, the role that fires the trigger. Every sign-up since then has
--    failed with "Database error saving new user". Trigger functions on auth.users need this grant.
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;

-- 1. Privacy. The app no longer shows origin-specific drive times, and anchors were personal addresses.
DELETE FROM public.anchors;
ALTER TABLE public.places DROP COLUMN IF EXISTS drive_usf;
ALTER TABLE public.places DROP COLUMN IF EXISTS drive_dia;

-- 2. Beta settings, readable by everyone, writable only from the dashboard.
CREATE TABLE IF NOT EXISTS public.beta_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL
);
INSERT INTO public.beta_settings (key, value) VALUES
  ('seat_cap', '75'),
  ('reel_daily_cap_user', '10'),
  ('reel_daily_cap_global', '30')
ON CONFLICT (key) DO NOTHING;
ALTER TABLE public.beta_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.beta_settings TO anon, authenticated;
DROP POLICY IF EXISTS "Public can read beta settings" ON public.beta_settings;
CREATE POLICY "Public can read beta settings" ON public.beta_settings FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.beta_setting_int(p_key text, p_default int)
RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT (value #>> '{}')::int FROM public.beta_settings WHERE key = p_key), p_default);
$$;

-- 3. Seat cap, enforced where sign-ups actually happen.
CREATE OR REPLACE FUNCTION public.enforce_beta_seat_cap()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cap int := public.beta_setting_int('seat_cap', 75); n int;
BEGIN
  SELECT count(*) INTO n FROM auth.users;
  IF n >= cap THEN
    RAISE EXCEPTION 'The beta is full right now. Ask for a seat and we will open one up.';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_beta_seat_cap() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_beta_seat_cap() TO supabase_auth_admin;
DROP TRIGGER IF EXISTS beta_seat_cap ON auth.users;
CREATE TRIGGER beta_seat_cap BEFORE INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.enforce_beta_seat_cap();

CREATE OR REPLACE FUNCTION public.beta_status()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'seats_used', (SELECT count(*) FROM auth.users),
    'seat_cap', public.beta_setting_int('seat_cap', 75)
  );
$$;
GRANT EXECUTE ON FUNCTION public.beta_status() TO anon, authenticated;

-- 4. Daily usage counters and the reel-lookup cap (per user and global).
CREATE TABLE IF NOT EXISTS public.usage_daily (
  day date NOT NULL,
  scope text NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (day, scope)
);
ALTER TABLE public.usage_daily ENABLE ROW LEVEL SECURITY;
-- Nobody reads or writes this directly; the function below does, as definer. Read it in the dashboard.

CREATE OR REPLACE FUNCTION public.consume_reel_lookup()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  d date := current_date;
  cap_user int := public.beta_setting_int('reel_daily_cap_user', 10);
  cap_global int := public.beta_setting_int('reel_daily_cap_global', 30);
  n_user int; n_global int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO public.usage_daily (day, scope) VALUES (d, 'reel:global') ON CONFLICT DO NOTHING;
  INSERT INTO public.usage_daily (day, scope) VALUES (d, 'reel:' || uid::text) ON CONFLICT DO NOTHING;
  SELECT count INTO n_global FROM public.usage_daily WHERE day = d AND scope = 'reel:global' FOR UPDATE;
  SELECT count INTO n_user FROM public.usage_daily WHERE day = d AND scope = 'reel:' || uid::text FOR UPDATE;
  IF n_user >= cap_user THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'user_cap', 'remaining', 0);
  END IF;
  IF n_global >= cap_global THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'global_cap', 'remaining', 0);
  END IF;
  UPDATE public.usage_daily SET count = count + 1 WHERE day = d AND scope IN ('reel:global', 'reel:' || uid::text);
  RETURN jsonb_build_object('allowed', true, 'remaining', cap_user - n_user - 1);
END $$;
GRANT EXECUTE ON FUNCTION public.consume_reel_lookup() TO authenticated;

-- 5. Shared reel cache: the same link never costs a second scrape, whoever pastes it.
CREATE TABLE IF NOT EXISTS public.reel_lookups (
  url_key text PRIMARY KEY,
  url text NOT NULL,
  result jsonb NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.reel_lookups ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.reel_lookups TO authenticated;
DROP POLICY IF EXISTS "Signed-in users read the reel cache" ON public.reel_lookups;
CREATE POLICY "Signed-in users read the reel cache" ON public.reel_lookups FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Signed-in users add to the reel cache" ON public.reel_lookups;
CREATE POLICY "Signed-in users add to the reel cache" ON public.reel_lookups FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());

-- 6. Browser errors, insert-only from the app, read in the dashboard.
CREATE TABLE IF NOT EXISTS public.client_errors (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  path text,
  message text,
  stack text,
  user_agent text
);
ALTER TABLE public.client_errors ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.client_errors TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.client_errors_id_seq TO anon, authenticated;
DROP POLICY IF EXISTS "Anyone can log a client error" ON public.client_errors;
CREATE POLICY "Anyone can log a client error" ON public.client_errors FOR INSERT TO anon, authenticated WITH CHECK (true);
