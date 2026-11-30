CREATE TABLE public.itinerary_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id integer NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  plan_day date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_day, place_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.itinerary_stops TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.itinerary_stops TO authenticated;
GRANT ALL ON public.itinerary_stops TO service_role;

ALTER TABLE public.itinerary_stops ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can manage itinerary stops"
ON public.itinerary_stops FOR ALL
TO anon, authenticated
USING (true) WITH CHECK (true);

CREATE TRIGGER update_itinerary_stops_updated_at
BEFORE UPDATE ON public.itinerary_stops
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();