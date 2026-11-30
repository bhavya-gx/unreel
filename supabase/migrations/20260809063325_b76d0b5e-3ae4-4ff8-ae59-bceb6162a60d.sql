ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS lat double precision,
  ADD COLUMN IF NOT EXISTS lon double precision,
  ADD COLUMN IF NOT EXISTS geocoded_at timestamptz;

CREATE TABLE IF NOT EXISTS public.event_rsvps (
  event_id text PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  interested boolean NOT NULL DEFAULT false,
  rsvped boolean NOT NULL DEFAULT false,
  ticket boolean NOT NULL DEFAULT false,
  went boolean NOT NULL DEFAULT false,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_rsvps TO anon, authenticated;
GRANT ALL ON public.event_rsvps TO service_role;

ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can manage event rsvps"
  ON public.event_rsvps FOR ALL
  USING (true) WITH CHECK (true);

CREATE TRIGGER update_event_rsvps_updated_at
  BEFORE UPDATE ON public.event_rsvps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();