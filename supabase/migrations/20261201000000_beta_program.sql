-- Unreel beta program: tester records with consent, in-app feedback, usage events, daily digest.
-- Safe to re-run.

-- 1. Beta testers: one row per sign-up, created by a trigger. Never blocks sign-up if it fails.
CREATE TABLE IF NOT EXISTS public.beta_testers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  consent_contact boolean NOT NULL DEFAULT false,
  consent_at timestamptz,
  source text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'churned', 'removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.beta_testers ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.beta_testers TO authenticated;
DROP POLICY IF EXISTS "Testers read their own record" ON public.beta_testers;
CREATE POLICY "Testers read their own record" ON public.beta_testers FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.record_beta_tester()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE consent boolean := COALESCE((NEW.raw_user_meta_data ->> 'consent_contact')::boolean, false);
BEGIN
  INSERT INTO public.beta_testers (user_id, email, consent_contact, consent_at, source)
  VALUES (NEW.id, NEW.email, consent, CASE WHEN consent THEN now() END, left(NEW.raw_user_meta_data ->> 'source', 80))
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- a bookkeeping failure must never stop someone signing up
END $$;
REVOKE ALL ON FUNCTION public.record_beta_tester() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_beta_tester() TO supabase_auth_admin;
DROP TRIGGER IF EXISTS record_beta_tester ON auth.users;
CREATE TRIGGER record_beta_tester AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.record_beta_tester();

-- Backfill anyone who signed up before this ran (consent unknown, so false).
INSERT INTO public.beta_testers (user_id, email, created_at)
SELECT id, email, created_at FROM auth.users ON CONFLICT (user_id) DO NOTHING;

-- 2. Feedback from the in-app button. Insert-only for the app; read it in the dashboard or the digest.
CREATE TABLE IF NOT EXISTS public.beta_feedback (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  kind text NOT NULL DEFAULT 'general' CHECK (kind IN ('general', 'bug', 'idea', 'wrong_place', 'right_place')),
  rating int CHECK (rating BETWEEN 1 AND 5),
  message text CHECK (char_length(message) <= 2000),
  path text CHECK (char_length(path) <= 300),
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  user_agent text CHECK (char_length(user_agent) <= 300)
);
ALTER TABLE public.beta_feedback ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.beta_feedback TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.beta_feedback_id_seq TO authenticated;
DROP POLICY IF EXISTS "Signed-in users send feedback" ON public.beta_feedback;
CREATE POLICY "Signed-in users send feedback" ON public.beta_feedback FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- 3. Usage events: what people actually do. Capped per user per day so nobody can flood the table.
CREATE TABLE IF NOT EXISTS public.beta_events (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) <= 40),
  props jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS beta_events_day_idx ON public.beta_events (created_at, name);
ALTER TABLE public.beta_events ENABLE ROW LEVEL SECURITY;
-- No direct grants: the app goes through log_event().

CREATE OR REPLACE FUNCTION public.log_event(p_name text, p_props jsonb DEFAULT '{}'::jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); n int;
BEGIN
  IF uid IS NULL THEN RETURN; END IF;
  SELECT count(*) INTO n FROM public.beta_events WHERE user_id = uid AND created_at > now() - interval '1 day';
  IF n >= 500 THEN RETURN; END IF;
  INSERT INTO public.beta_events (user_id, name, props) VALUES (uid, left(p_name, 40), CASE WHEN pg_column_size(p_props) < 2000 THEN p_props ELSE '{}'::jsonb END);
  UPDATE public.beta_testers SET last_seen_at = now() WHERE user_id = uid AND last_seen_at < now() - interval '10 minutes';
END $$;
REVOKE ALL ON FUNCTION public.log_event(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_event(text, jsonb) TO authenticated;

-- 4. Daily digest, last 24 hours. Service role only (the cron route calls it).
CREATE OR REPLACE FUNCTION public.beta_digest()
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'generated_at', now(),
    'testers_total', (SELECT count(*) FROM public.beta_testers),
    'seat_cap', public.beta_setting_int('seat_cap', 75),
    'new_testers', (SELECT coalesce(jsonb_agg(jsonb_build_object('email', email, 'contact_ok', consent_contact)), '[]'::jsonb)
                    FROM public.beta_testers WHERE created_at > now() - interval '1 day'),
    'active_testers', (SELECT count(DISTINCT user_id) FROM public.beta_events WHERE created_at > now() - interval '1 day'),
    'events', (SELECT coalesce(jsonb_object_agg(name, c), '{}'::jsonb)
               FROM (SELECT name, count(*) c FROM public.beta_events WHERE created_at > now() - interval '1 day' GROUP BY name) e),
    'reel_lookups_today', (SELECT coalesce(count, 0) FROM public.usage_daily WHERE day = current_date AND scope = 'reel:global'),
    'reel_lookups_cap', public.beta_setting_int('reel_daily_cap_global', 30),
    'feedback', (SELECT coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'rating', rating, 'message', message, 'path', path) ORDER BY created_at DESC), '[]'::jsonb)
                 FROM public.beta_feedback WHERE created_at > now() - interval '1 day'),
    'errors', (SELECT coalesce(jsonb_agg(jsonb_build_object('path', path, 'message', message, 'n', c)), '[]'::jsonb)
               FROM (SELECT path, left(message, 120) AS message, count(*) c FROM public.client_errors
                     WHERE created_at > now() - interval '1 day' GROUP BY 1, 2 ORDER BY c DESC LIMIT 5) x)
  );
$$;
REVOKE ALL ON FUNCTION public.beta_digest() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.beta_digest() TO service_role;

-- 5. Stop leaking the seat count to the public page: beta_status stays for the sign-up gate only (open or full).
