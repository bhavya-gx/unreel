-- Lower the daily reel-lookup caps for the early beta so free credits last. Raise them later by editing beta_settings.
UPDATE public.beta_settings SET value = '3'::jsonb  WHERE key = 'reel_daily_cap_user';
UPDATE public.beta_settings SET value = '15'::jsonb WHERE key = 'reel_daily_cap_global';
