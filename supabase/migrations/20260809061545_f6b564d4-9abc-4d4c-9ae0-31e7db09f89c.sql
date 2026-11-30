ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS source_kind text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS source_ref text,
  ADD COLUMN IF NOT EXISTS source_post_url text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'live',
  ADD COLUMN IF NOT EXISTS first_seen_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS curated boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dedupe_key text;

UPDATE public.events SET curated = true, status = 'live', source_kind = 'manual';

CREATE UNIQUE INDEX IF NOT EXISTS events_dedupe_key_idx ON public.events (dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS events_status_idx ON public.events (status);

CREATE TABLE IF NOT EXISTS public.event_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  label text NOT NULL,
  handle text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_sources TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_sources TO authenticated;
GRANT ALL ON public.event_sources TO service_role;

ALTER TABLE public.event_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can manage event sources" ON public.event_sources;
CREATE POLICY "Anyone can manage event sources" ON public.event_sources FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.event_ingest_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger text NOT NULL DEFAULT 'cron',
  status text NOT NULL DEFAULT 'ok',
  items_found integer NOT NULL DEFAULT 0,
  items_added integer NOT NULL DEFAULT 0,
  items_updated integer NOT NULL DEFAULT 0,
  items_skipped integer NOT NULL DEFAULT 0,
  details jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.event_ingest_runs TO anon;
GRANT SELECT ON public.event_ingest_runs TO authenticated;
GRANT ALL ON public.event_ingest_runs TO service_role;

ALTER TABLE public.event_ingest_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read ingest runs" ON public.event_ingest_runs;
CREATE POLICY "Anyone can read ingest runs" ON public.event_ingest_runs FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.event_sources (kind, label, handle) VALUES
  ('luma', 'AI Events - San Francisco', 'https://luma.com/ai-sf'),
  ('luma', 'Bond AI / GenAI SF', 'https://luma.com/genai-sf'),
  ('luma', 'Air Street SF AI', 'https://luma.com/sfoai'),
  ('luma', 'Bay Area Founders Club', 'https://luma.com/bayareafoundersclub'),
  ('eventbrite', 'Eventbrite SF networking', 'https://www.eventbrite.com/d/ca--san-francisco/networking--events/'),
  ('eventbrite', 'Eventbrite SF tech', 'https://www.eventbrite.com/d/ca--san-francisco/technology--events/'),
  ('web', 'Funcheap SF free events', 'https://sf.funcheap.com/city-guide/september-street-fairs-festivals/'),
  ('instagram', 'Cerebral Valley', 'cerebralvalley'),
  ('instagram', 'Funcheap SF', 'sffuncheap'),
  ('instagram', 'The Fillmore', 'thefillmoresf')
ON CONFLICT DO NOTHING;