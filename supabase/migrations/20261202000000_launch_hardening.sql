-- Public-launch hardening. Apply transactionally before deploying the matching app.
BEGIN;

-- Parent ownership must agree with the row owner, including updates to parent IDs.
DROP POLICY IF EXISTS "Users manage own places" ON public.user_places;
CREATE POLICY "Users manage own places" ON public.user_places FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS
    (SELECT 1 FROM public.user_maps m WHERE m.id = map_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users manage own reels" ON public.user_place_reels;
CREATE POLICY "Users manage own reels" ON public.user_place_reels FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS
    (SELECT 1 FROM public.user_places p WHERE p.id = place_id AND p.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users manage own media" ON public.user_place_media;
CREATE POLICY "Users manage own media" ON public.user_place_media FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS
    (SELECT 1 FROM public.user_places p WHERE p.id = place_id AND p.user_id = auth.uid())
    AND path LIKE auth.uid()::text || '/' || place_id::text || '/%');

DROP POLICY IF EXISTS "Anyone can read shared maps" ON public.user_maps;
DROP POLICY IF EXISTS "Anyone can read places on shared maps" ON public.user_places;
DROP POLICY IF EXISTS "Anyone can read media on shared maps" ON public.user_place_media;
DROP POLICY IF EXISTS "Anyone can read reels on shared maps" ON public.user_place_reels;
REVOKE ALL ON public.user_maps, public.user_places, public.user_place_reels, public.user_place_media FROM anon;
ALTER TABLE public.user_maps ALTER COLUMN share_id SET DEFAULT replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
ALTER TABLE public.user_maps ADD CONSTRAINT map_visibility_valid CHECK (visibility IN ('private', 'shared')) NOT VALID;

CREATE OR REPLACE FUNCTION public.read_shared_map(p_token text) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('title', m.title, 'places', COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'address', p.address,
      'lat', p.lat, 'lon', p.lon, 'emoji', p.emoji, 'category', p.category,
      'reels', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', r.id, 'url', r.url, 'provider', r.provider))
        FROM public.user_place_reels r WHERE r.place_id = p.id AND r.user_id = m.user_id), '[]'::jsonb)) ORDER BY p.name)
    FROM public.user_places p WHERE p.map_id = m.id AND p.user_id = m.user_id), '[]'::jsonb))
  FROM public.user_maps m WHERE m.share_id = p_token AND m.visibility = 'shared'
    AND char_length(p_token) BETWEEN 12 AND 128;
$$;
REVOKE ALL ON FUNCTION public.read_shared_map(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.read_shared_map(text) TO service_role;

CREATE OR REPLACE FUNCTION public.set_map_sharing(p_enabled boolean, p_rotate boolean DEFAULT false)
RETURNS public.user_maps LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result public.user_maps;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  UPDATE public.user_maps SET visibility = CASE WHEN p_enabled THEN 'shared' ELSE 'private' END,
    share_id = CASE WHEN p_rotate OR NOT p_enabled THEN replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') ELSE share_id END
    WHERE user_id = auth.uid() RETURNING * INTO result;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.set_map_sharing(boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_map_sharing(boolean,boolean) TO authenticated;

-- Clients must never read submission history or seed trusted cached results.
REVOKE ALL ON public.reel_lookups, public.client_errors FROM anon, authenticated;
DROP POLICY IF EXISTS "Signed-in users read the reel cache" ON public.reel_lookups;
DROP POLICY IF EXISTS "Signed-in users add to the reel cache" ON public.reel_lookups;
DROP POLICY IF EXISTS "Anyone can log a client error" ON public.client_errors;
GRANT ALL ON public.reel_lookups, public.client_errors TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.client_errors_id_seq TO service_role;
-- Old cache entries use colliding identities; they are disposable derived data.
DELETE FROM public.reel_lookups;

-- A service-only, atomic, shared budget. Missing migration must fail closed in app code.
CREATE TABLE public.app_rate_limits (
  bucket text NOT NULL, actor text NOT NULL, window_start timestamptz NOT NULL,
  count integer NOT NULL DEFAULT 0 CHECK (count >= 0), PRIMARY KEY (bucket,actor,window_start)
);
ALTER TABLE public.app_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_rate_limits TO service_role;
CREATE OR REPLACE FUNCTION public.consume_app_budget(p_bucket text,p_actor text,p_limit int,p_global_limit int,p_window_seconds int)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w timestamptz; n int; g int; retry int;
BEGIN
  IF char_length(p_bucket) > 60 OR char_length(p_actor) > 160 OR p_limit < 1 OR p_global_limit < 1 OR p_window_seconds NOT BETWEEN 1 AND 86400 THEN RAISE EXCEPTION 'Invalid budget'; END IF;
  w := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);
  retry := greatest(1,ceil(extract(epoch FROM w + make_interval(secs => p_window_seconds) - now()))::int);
  PERFORM pg_advisory_xact_lock(hashtextextended(p_bucket, 0));
  SELECT count INTO n FROM public.app_rate_limits WHERE bucket=p_bucket AND actor='user:'||p_actor AND window_start=w;
  SELECT count INTO g FROM public.app_rate_limits WHERE bucket=p_bucket AND actor='global' AND window_start=w;
  IF coalesce(n,0)>=p_limit OR coalesce(g,0)>=p_global_limit THEN RETURN jsonb_build_object('allowed',false,'remaining',0,'retry_after',retry); END IF;
  INSERT INTO public.app_rate_limits(bucket,actor,window_start,count) VALUES (p_bucket,'user:'||p_actor,w,1),(p_bucket,'global',w,1)
    ON CONFLICT(bucket,actor,window_start) DO UPDATE SET count=app_rate_limits.count+1;
  RETURN jsonb_build_object('allowed',true,'remaining',p_limit-coalesce(n,0)-1,'retry_after',retry);
END $$;
REVOKE ALL ON FUNCTION public.consume_app_budget(text,text,int,int,int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_app_budget(text,text,int,int,int) TO service_role;

CREATE TABLE public.support_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 email text NOT NULL CHECK(char_length(email) BETWEEN 3 AND 254),
 message text NOT NULL CHECK(char_length(message) BETWEEN 10 AND 2000),
 kind text NOT NULL CHECK(kind IN ('help','waitlist','privacy'))
);
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.support_requests TO service_role;

-- Bound direct authenticated writes, not only the frontend forms.
CREATE OR REPLACE FUNCTION public.enforce_user_record_limit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int; cap int; owner uuid := NEW.user_id;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(TG_TABLE_NAME||owner::text,0));
  cap := CASE TG_TABLE_NAME WHEN 'user_home_bases' THEN 10 WHEN 'beta_feedback' THEN 20 ELSE 1000 END;
  IF TG_TABLE_NAME='beta_feedback' THEN
    SELECT count(*) INTO n FROM public.beta_feedback WHERE user_id=owner AND created_at>now()-interval '1 day';
  ELSE EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id=$1',TG_TABLE_NAME) INTO n USING owner; END IF;
  IF n >= cap THEN RAISE EXCEPTION 'Storage limit reached. Remove an item before adding another.'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_user_record_limit() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER user_places_limit BEFORE INSERT ON public.user_places FOR EACH ROW EXECUTE FUNCTION public.enforce_user_record_limit();
CREATE TRIGGER user_reels_limit BEFORE INSERT ON public.user_place_reels FOR EACH ROW EXECUTE FUNCTION public.enforce_user_record_limit();
CREATE TRIGGER user_media_limit BEFORE INSERT ON public.user_place_media FOR EACH ROW EXECUTE FUNCTION public.enforce_user_record_limit();
CREATE TRIGGER user_bases_limit BEFORE INSERT ON public.user_home_bases FOR EACH ROW EXECUTE FUNCTION public.enforce_user_record_limit();
CREATE TRIGGER feedback_limit BEFORE INSERT ON public.beta_feedback FOR EACH ROW EXECUTE FUNCTION public.enforce_user_record_limit();
ALTER TABLE public.user_places ADD CONSTRAINT place_text_limits CHECK(char_length(name)<=200 AND char_length(address)<=500 AND char_length(coalesce(note,''))<=2000 AND char_length(coalesce(review,''))<=2000 AND char_length(emoji)<=16 AND char_length(category)<=30) NOT VALID;
ALTER TABLE public.user_places ADD CONSTRAINT place_coordinates CHECK((lat IS NULL AND lon IS NULL) OR (lat BETWEEN -90 AND 90 AND lon BETWEEN -180 AND 180)) NOT VALID;
ALTER TABLE public.user_place_reels ADD CONSTRAINT reel_supported_url CHECK (
 url ~ '^https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}$' OR
 url ~ '^https://www\.instagram\.com/(reel|p)/[A-Za-z0-9_-]{5,64}/$' OR
 url ~ '^https://www\.tiktok\.com/@[A-Za-z0-9._-]{1,64}/video/[0-9]{10,30}$') NOT VALID;
ALTER TABLE public.beta_feedback ADD CONSTRAINT feedback_context_limit CHECK(octet_length(context::text)<=2000) NOT VALID;

-- Consent is editable only by its owner, without granting changes to the tester's email/status.
CREATE OR REPLACE FUNCTION public.set_contact_consent(p_consent boolean) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 UPDATE public.beta_testers SET consent_contact=p_consent,consent_at=now() WHERE user_id=auth.uid();
$$;
REVOKE ALL ON FUNCTION public.set_contact_consent(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.set_contact_consent(boolean) TO authenticated;

-- Serialize the signup seat check. It is enforced at auth.users, not just in the UI.
CREATE OR REPLACE FUNCTION public.enforce_beta_seat_cap() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(92715001);
 IF (SELECT count(*) FROM auth.users)>=public.beta_setting_int('seat_cap',75) THEN RAISE EXCEPTION 'The beta is full. Join the waitlist.'; END IF;
 RETURN NEW;
END $$;

-- Cleanup runs only after the app has removed storage objects and invokes Auth deletion.
CREATE OR REPLACE FUNCTION public.cleanup_deleted_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 DELETE FROM public.user_place_media WHERE user_id=OLD.id;
 DELETE FROM public.user_place_reels WHERE user_id=OLD.id;
 DELETE FROM public.user_places WHERE user_id=OLD.id;
 DELETE FROM public.user_maps WHERE user_id=OLD.id;
 DELETE FROM public.user_home_bases WHERE user_id=OLD.id;
 DELETE FROM public.profiles WHERE id=OLD.id;
 DELETE FROM public.beta_feedback WHERE user_id=OLD.id;
 DELETE FROM public.support_requests WHERE email=OLD.email;
 DELETE FROM public.usage_daily WHERE scope='reel:'||OLD.id::text;
 DELETE FROM public.app_rate_limits WHERE actor='user:'||OLD.id::text;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.cleanup_deleted_account() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER cleanup_unreel_user BEFORE DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.cleanup_deleted_account();

CREATE OR REPLACE FUNCTION public.prune_operational_data() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 DELETE FROM public.client_errors WHERE created_at<now()-interval '30 days';
 DELETE FROM public.beta_events WHERE created_at<now()-interval '30 days';
 DELETE FROM public.beta_feedback WHERE created_at<now()-interval '90 days';
 DELETE FROM public.support_requests WHERE created_at<now()-interval '90 days';
 DELETE FROM public.reel_lookups WHERE created_at<now()-interval '7 days';
 DELETE FROM public.app_rate_limits WHERE window_start<now()-interval '2 days';
 DELETE FROM public.usage_daily WHERE day<current_date-30;
 DELETE FROM public.geocode_cache WHERE created_at<now()-interval '7 days';
END $$;
REVOKE ALL ON FUNCTION public.prune_operational_data() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prune_operational_data() TO service_role;

-- Storage remains private. Actual media authorization is via owner-only signed URLs.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('place-media','place-media',false,10485760,ARRAY['image/jpeg','image/png','image/webp','video/mp4','video/webm']) ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
DROP POLICY IF EXISTS "Users upload own media" ON storage.objects;
CREATE POLICY "Users upload own media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
 bucket_id='place-media' AND (storage.foldername(name))[1]=auth.uid()::text AND EXISTS
 (SELECT 1 FROM public.user_places p WHERE p.id::text=(storage.foldername(storage.objects.name))[2] AND p.user_id=auth.uid())
 AND (SELECT count(*) FROM storage.objects o WHERE o.bucket_id='place-media' AND (storage.foldername(o.name))[1]=auth.uid()::text)<100
);
-- Keep the user's existing cap choice; expose it consistently through the quota-status RPC.
CREATE OR REPLACE FUNCTION public.reel_quota_status() RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('user_limit',public.beta_setting_int('reel_daily_cap_user',3),
 'global_limit',public.beta_setting_int('reel_daily_cap_global',15),
 'remaining',greatest(0,public.beta_setting_int('reel_daily_cap_user',3)-coalesce((SELECT count FROM public.usage_daily WHERE day=current_date AND scope='reel:'||auth.uid()::text),0)),
 'global_remaining',greatest(0,public.beta_setting_int('reel_daily_cap_global',15)-coalesce((SELECT count FROM public.usage_daily WHERE day=current_date AND scope='reel:global'),0)),
 'resets_at',(current_date+1)::timestamptz);
$$;
REVOKE ALL ON FUNCTION public.reel_quota_status() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reel_quota_status() TO authenticated;

-- A request UUID makes a retry return the original place; both inserts share one transaction.
ALTER TABLE public.user_places ADD COLUMN save_request_id uuid;
CREATE UNIQUE INDEX user_places_save_request_idx ON public.user_places(user_id,save_request_id) WHERE save_request_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.save_place_with_reel(p_request_id uuid,p_map_id uuid,p_name text,p_address text,p_lat double precision,p_lon double precision,p_emoji text,p_category text,p_url text,p_provider text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE result uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
 IF p_request_id IS NULL OR p_lat IS NULL OR p_lon IS NULL OR length(trim(p_name))=0 OR length(trim(p_address))=0 THEN RAISE EXCEPTION 'Confirm a place first'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text||p_request_id::text,0));
 SELECT id INTO result FROM public.user_places WHERE user_id=auth.uid() AND save_request_id=p_request_id;
 IF result IS NOT NULL THEN RETURN result; END IF;
 INSERT INTO public.user_places(user_id,map_id,name,address,lat,lon,emoji,category,save_request_id)
 VALUES(auth.uid(),p_map_id,p_name,p_address,p_lat,p_lon,p_emoji,p_category,p_request_id) RETURNING id INTO result;
 INSERT INTO public.user_place_reels(user_id,place_id,url,provider) VALUES(auth.uid(),result,p_url,p_provider);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.save_place_with_reel(uuid,uuid,text,text,double precision,double precision,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_place_with_reel(uuid,uuid,text,text,double precision,double precision,text,text,text,text) TO authenticated;

-- Updates cannot move objects outside the permitted parent, or overwrite stored files.
DROP POLICY IF EXISTS "Users update own media" ON storage.objects;
CREATE OR REPLACE FUNCTION public.limit_media_objects() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_prefix text := (storage.foldername(NEW.name))[1];
BEGIN
 IF NEW.bucket_id <> 'place-media' THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('uploads:'||owner_prefix,0));
 IF (SELECT count(*) FROM storage.objects WHERE bucket_id='place-media' AND (storage.foldername(name))[1]=owner_prefix)>=100 THEN RAISE EXCEPTION 'Upload limit reached (100 files)'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.limit_media_objects() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER limit_unreel_uploads BEFORE INSERT ON storage.objects FOR EACH ROW EXECUTE FUNCTION public.limit_media_objects();
ALTER TABLE public.user_maps ADD CONSTRAINT map_title_limit CHECK(length(title) BETWEEN 1 AND 100) NOT VALID;
ALTER TABLE public.user_home_bases ADD CONSTRAINT home_input_limits CHECK(length(label)<=100 AND length(address)<=500 AND lat BETWEEN -90 AND 90 AND lon BETWEEN -180 AND 180) NOT VALID;
ALTER TABLE public.user_place_reels ADD CONSTRAINT reel_title_limit CHECK(length(coalesce(title,''))<=500 AND provider IN ('instagram','youtube','tiktok')) NOT VALID;
ALTER TABLE public.user_place_media ADD CONSTRAINT media_input_limits CHECK(length(path)<=250 AND length(coalesce(caption,''))<=500 AND kind IN ('image','video')) NOT VALID;
ALTER TABLE public.profiles ADD CONSTRAINT profile_name_limit CHECK(length(coalesce(display_name,''))<=100) NOT VALID;

-- Public venue caching and a rolling global dispatch interval for the optional OSM fallback.
CREATE TABLE public.geocode_cache(key text PRIMARY KEY,result jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.geocode_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.geocode_cache FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.geocode_cache TO service_role;
CREATE TABLE public.provider_dispatch(provider text PRIMARY KEY,next_at timestamptz NOT NULL);
ALTER TABLE public.provider_dispatch ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.provider_dispatch FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.reserve_osm_slot() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE slot timestamptz; wait_ms integer;
BEGIN
 PERFORM pg_advisory_xact_lock(92715002);
 SELECT greatest(next_at,clock_timestamp()) INTO slot FROM public.provider_dispatch WHERE provider='nominatim';
 slot := coalesce(slot,clock_timestamp());
 wait_ms := greatest(0,ceil(extract(epoch FROM slot-clock_timestamp())*1000)::integer);
 IF wait_ms>5000 THEN RAISE EXCEPTION 'Search is busy. Please try again shortly.'; END IF;
 INSERT INTO public.provider_dispatch(provider,next_at) VALUES('nominatim',slot+interval '1.1 second') ON CONFLICT(provider) DO UPDATE SET next_at=excluded.next_at;
 RETURN wait_ms;
END $$;
REVOKE ALL ON FUNCTION public.reserve_osm_slot() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_osm_slot() TO service_role;
-- Serialize the existing usage-event cap too.
CREATE OR REPLACE FUNCTION public.log_event(p_name text,p_props jsonb DEFAULT '{}'::jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('events:'||auth.uid()::text,0));
 IF (SELECT count(*) FROM public.beta_events WHERE user_id=auth.uid() AND created_at>now()-interval '1 day')>=500 THEN RETURN; END IF;
 INSERT INTO public.beta_events(user_id,name,props) VALUES(auth.uid(),left(p_name,40),CASE WHEN pg_column_size(p_props)<2000 THEN p_props ELSE '{}'::jsonb END);
 UPDATE public.beta_testers SET last_seen_at=now() WHERE user_id=auth.uid() AND last_seen_at<now()-interval '10 minutes';
END $$;
REVOKE ALL ON FUNCTION public.consume_reel_lookup() FROM PUBLIC,anon;
-- Superseded private origin data and unreviewed events are not public API data.
REVOKE ALL ON public.anchors FROM anon,authenticated;
DROP POLICY IF EXISTS "Public can read events" ON public.events;
CREATE POLICY "Public can read reviewed events" ON public.events FOR SELECT TO anon,authenticated USING(status='live');
-- Only the operator can change ingestion sources or read operational diagnostics.
DROP POLICY IF EXISTS "Anyone can manage event sources" ON public.event_sources;
DROP POLICY IF EXISTS "Anyone can read ingest runs" ON public.event_ingest_runs;
REVOKE ALL ON public.event_sources,public.event_ingest_runs FROM anon,authenticated;
COMMIT;
