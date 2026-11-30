-- Portable share ids. encode(..., 'base64url') exists only on Postgres 18+. Lovable Cloud had it,
-- a standard Supabase project does not, and sign-up failed inside handle_new_user() with
-- 'unrecognized encoding: "base64url"'. Same output shape, works on Postgres 15 and up.
ALTER TABLE public.user_maps ALTER COLUMN share_id SET DEFAULT replace(translate(encode(gen_random_bytes(9), 'base64'), '+/', '-_'), '=', '');
