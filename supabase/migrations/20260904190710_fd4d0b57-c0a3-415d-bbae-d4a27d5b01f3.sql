REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.import_starter_pack() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_legacy_content() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_starter_pack() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_legacy_content() TO authenticated;
