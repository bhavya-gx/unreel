-- 1. profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  display_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own profile" ON public.profiles FOR ALL TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. user_maps
CREATE TABLE public.user_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  title text NOT NULL DEFAULT 'My map',
  share_id text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(9), 'base64url'),
  visibility text NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_maps TO authenticated;
GRANT SELECT ON public.user_maps TO anon;
GRANT ALL ON public.user_maps TO service_role;
ALTER TABLE public.user_maps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own map" ON public.user_maps FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone can read shared maps" ON public.user_maps FOR SELECT TO anon, authenticated
  USING (visibility = 'shared');
CREATE TRIGGER update_user_maps_updated_at BEFORE UPDATE ON public.user_maps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. user_home_bases
CREATE TABLE public.user_home_bases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  label text NOT NULL,
  address text NOT NULL,
  lat double precision NOT NULL,
  lon double precision NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_home_bases TO authenticated;
GRANT ALL ON public.user_home_bases TO service_role;
ALTER TABLE public.user_home_bases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own home bases" ON public.user_home_bases FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_user_home_bases_updated_at BEFORE UPDATE ON public.user_home_bases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. user_places
CREATE TABLE public.user_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  map_id uuid NOT NULL REFERENCES public.user_maps(id) ON DELETE CASCADE,
  name text NOT NULL,
  emoji text NOT NULL DEFAULT '📍',
  category text NOT NULL DEFAULT 'other',
  address text NOT NULL DEFAULT '',
  lat double precision,
  lon double precision,
  note text,
  rating numeric(2,1),
  review text,
  verdict text NOT NULL DEFAULT 'explore',
  visited boolean NOT NULL DEFAULT false,
  visited_on date,
  position integer NOT NULL DEFAULT 0,
  source_place_id integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_places_map_idx ON public.user_places(map_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_places TO authenticated;
GRANT SELECT ON public.user_places TO anon;
GRANT ALL ON public.user_places TO service_role;
ALTER TABLE public.user_places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own places" ON public.user_places FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone can read places on shared maps" ON public.user_places FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.user_maps m WHERE m.id = map_id AND m.visibility = 'shared'));
CREATE TRIGGER update_user_places_updated_at BEFORE UPDATE ON public.user_places
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. user_place_media
CREATE TABLE public.user_place_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  place_id uuid NOT NULL REFERENCES public.user_places(id) ON DELETE CASCADE,
  path text NOT NULL,
  kind text NOT NULL DEFAULT 'image',
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_place_media_place_idx ON public.user_place_media(place_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_place_media TO authenticated;
GRANT SELECT ON public.user_place_media TO anon;
GRANT ALL ON public.user_place_media TO service_role;
ALTER TABLE public.user_place_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own media" ON public.user_place_media FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone can read media on shared maps" ON public.user_place_media FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.user_places p JOIN public.user_maps m ON m.id = p.map_id
    WHERE p.id = place_id AND m.visibility = 'shared'));

-- 6. user_place_reels
CREATE TABLE public.user_place_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  place_id uuid NOT NULL REFERENCES public.user_places(id) ON DELETE CASCADE,
  url text NOT NULL,
  provider text NOT NULL DEFAULT 'other',
  title text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_place_reels_place_idx ON public.user_place_reels(place_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_place_reels TO authenticated;
GRANT SELECT ON public.user_place_reels TO anon;
GRANT ALL ON public.user_place_reels TO service_role;
ALTER TABLE public.user_place_reels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reels" ON public.user_place_reels FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone can read reels on shared maps" ON public.user_place_reels FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.user_places p JOIN public.user_maps m ON m.id = p.map_id
    WHERE p.id = place_id AND m.visibility = 'shared'));

-- 7. auto-create profile + map on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_maps (user_id, title)
  VALUES (NEW.id, 'My map')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. starter pack import
CREATE OR REPLACE FUNCTION public.import_starter_pack()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  mid uuid;
  n integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id INTO mid FROM public.user_maps WHERE user_id = uid;
  IF mid IS NULL THEN
    INSERT INTO public.user_maps (user_id) VALUES (uid) RETURNING id INTO mid;
  END IF;
  INSERT INTO public.user_places (user_id, map_id, name, emoji, category, address, lat, lon, note, verdict, position, source_place_id)
  SELECT uid, mid, p.name, p.emoji, p.cat, p.addr, p.lat, p.lon, p.note, p.verdict, p.id, p.id
  FROM public.places p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.user_places up WHERE up.map_id = mid AND up.source_place_id = p.id
  );
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.import_starter_pack() FROM public;
GRANT EXECUTE ON FUNCTION public.import_starter_pack() TO authenticated;

-- 9. one-time legacy claim by the very first account
CREATE OR REPLACE FUNCTION public.claim_legacy_content()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  first_uid uuid;
  mid uuid;
  places_added integer := 0;
  media_added integer := 0;
  bases_added integer := 0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id INTO first_uid FROM auth.users ORDER BY created_at ASC LIMIT 1;
  IF first_uid IS DISTINCT FROM uid THEN RAISE EXCEPTION 'Only the first account can claim legacy content'; END IF;

  SELECT id INTO mid FROM public.user_maps WHERE user_id = uid;
  IF mid IS NULL THEN
    INSERT INTO public.user_maps (user_id) VALUES (uid) RETURNING id INTO mid;
  END IF;

  -- home bases from anchors
  INSERT INTO public.user_home_bases (user_id, label, address, lat, lon, is_active)
  SELECT uid, a.label, a.address, a.lat, a.lon, (a.key = 'usf')
  FROM public.anchors a
  WHERE NOT EXISTS (SELECT 1 FROM public.user_home_bases b WHERE b.user_id = uid AND b.address = a.address);
  GET DIAGNOSTICS bases_added = ROW_COUNT;

  -- curated places that carry personal content
  INSERT INTO public.user_places (user_id, map_id, name, emoji, category, address, lat, lon, note, verdict, visited, visited_on, position, source_place_id)
  SELECT uid, mid, p.name, p.emoji, p.cat, p.addr, p.lat, p.lon,
         COALESCE(p.note, '') || COALESCE(E'\n' || (SELECT string_agg(n.body, E'\n') FROM public.place_notes n WHERE n.place_id = p.id), ''),
         p.verdict,
         COALESCE((SELECT v.visited FROM public.place_visits v WHERE v.place_id = p.id), false),
         (SELECT v.visited_on FROM public.place_visits v WHERE v.place_id = p.id),
         p.id, p.id
  FROM public.places p
  WHERE (EXISTS (SELECT 1 FROM public.place_notes n WHERE n.place_id = p.id)
      OR EXISTS (SELECT 1 FROM public.place_media m WHERE m.place_id = p.id)
      OR EXISTS (SELECT 1 FROM public.place_visits v WHERE v.place_id = p.id AND v.visited))
    AND NOT EXISTS (SELECT 1 FROM public.user_places up WHERE up.map_id = mid AND up.source_place_id = p.id);
  GET DIAGNOSTICS places_added = ROW_COUNT;

  INSERT INTO public.user_place_media (user_id, place_id, path, kind, caption)
  SELECT uid, up.id, COALESCE(m.path, m.url), m.kind, m.caption
  FROM public.place_media m
  JOIN public.user_places up ON up.map_id = mid AND up.source_place_id = m.place_id
  WHERE NOT EXISTS (
    SELECT 1 FROM public.user_place_media x WHERE x.place_id = up.id AND x.path = COALESCE(m.path, m.url));
  GET DIAGNOSTICS media_added = ROW_COUNT;

  -- clear the old shared-anonymous content
  DELETE FROM public.place_media;
  DELETE FROM public.place_notes;
  DELETE FROM public.place_visits;
  DELETE FROM public.itinerary_stops;
  DELETE FROM public.event_rsvps;
  DELETE FROM public.anchors;

  RETURN jsonb_build_object('places', places_added, 'media', media_added, 'home_bases', bases_added);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_legacy_content() FROM public;
GRANT EXECUTE ON FUNCTION public.claim_legacy_content() TO authenticated;

-- 10. lock down the old anonymous journal tables
DROP POLICY IF EXISTS "Anyone can manage place media" ON public.place_media;
DROP POLICY IF EXISTS "Anyone can manage place notes" ON public.place_notes;
DROP POLICY IF EXISTS "Anyone can manage place visits" ON public.place_visits;
DROP POLICY IF EXISTS "Anyone can manage itinerary stops" ON public.itinerary_stops;
DROP POLICY IF EXISTS "Anyone can manage event rsvps" ON public.event_rsvps;
DROP POLICY IF EXISTS "Anyone can read journal backups" ON public.journal_backups;
REVOKE ALL ON public.place_media, public.place_notes, public.place_visits,
  public.itinerary_stops, public.event_rsvps, public.journal_backups FROM anon, authenticated;
