ALTER TABLE public.places ADD COLUMN IF NOT EXISTS verified_at timestamptz;

CREATE TABLE public.verification_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'ok',
  issues_found integer NOT NULL DEFAULT 0,
  issues_fixed integer NOT NULL DEFAULT 0,
  details jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.verification_runs TO anon;
GRANT SELECT, INSERT ON public.verification_runs TO authenticated;
GRANT ALL ON public.verification_runs TO service_role;
ALTER TABLE public.verification_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read verification runs" ON public.verification_runs FOR SELECT USING (true);

CREATE TABLE public.journal_backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reason text NOT NULL DEFAULT 'manual',
  note_count integer NOT NULL DEFAULT 0,
  media_count integer NOT NULL DEFAULT 0,
  visit_count integer NOT NULL DEFAULT 0,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.journal_backups TO anon;
GRANT SELECT, INSERT ON public.journal_backups TO authenticated;
GRANT ALL ON public.journal_backups TO service_role;
ALTER TABLE public.journal_backups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read journal backups" ON public.journal_backups FOR SELECT USING (true);

CREATE INDEX idx_verification_runs_created_at ON public.verification_runs (created_at DESC);
CREATE INDEX idx_journal_backups_created_at ON public.journal_backups (created_at DESC);