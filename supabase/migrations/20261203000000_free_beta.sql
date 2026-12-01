-- Free beta: keep existing media readable/deletable, prohibit new storage use through the API.
CREATE POLICY "Free beta pauses uploads" ON storage.objects AS RESTRICTIVE
  FOR INSERT TO authenticated WITH CHECK (bucket_id <> 'place-media');

-- Google-only registration. Existing email/password accounts can still authenticate.
-- app_metadata is set by Auth, not by signUp's editable user_metadata.
CREATE OR REPLACE FUNCTION public.enforce_beta_seat_cap() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF coalesce(NEW.raw_app_meta_data->>'provider','') <> 'google' THEN
    RAISE EXCEPTION 'New accounts must use Google sign-in.';
  END IF;
  PERFORM pg_advisory_xact_lock(92715001);
  IF (SELECT count(*) FROM auth.users)>=public.beta_setting_int('seat_cap',75) THEN
    RAISE EXCEPTION 'The beta is full. Join the waitlist.';
  END IF;
  RETURN NEW;
END $$;
