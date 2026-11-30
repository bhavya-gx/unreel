CREATE TABLE public.place_visits (
  place_id integer PRIMARY KEY REFERENCES public.places(id) ON DELETE CASCADE,
  visited boolean NOT NULL DEFAULT false,
  visited_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.place_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id integer NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  body text NOT NULL,
  author text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX place_notes_place_id_idx ON public.place_notes(place_id);

CREATE TABLE public.place_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id integer NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  url text NOT NULL,
  path text,
  kind text NOT NULL DEFAULT 'image',
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX place_media_place_id_idx ON public.place_media(place_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.place_visits TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.place_notes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.place_media TO anon, authenticated;
GRANT ALL ON public.place_visits TO service_role;
GRANT ALL ON public.place_notes TO service_role;
GRANT ALL ON public.place_media TO service_role;

ALTER TABLE public.place_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.place_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.place_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can manage place visits" ON public.place_visits FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Anyone can manage place notes" ON public.place_notes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Anyone can manage place media" ON public.place_media FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_place_visits_updated_at BEFORE UPDATE ON public.place_visits
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_place_notes_updated_at BEFORE UPDATE ON public.place_notes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();