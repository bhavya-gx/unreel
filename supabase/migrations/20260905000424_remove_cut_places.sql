DELETE FROM public.itinerary_stops WHERE place_id IN (19,20);
DELETE FROM public.place_media WHERE place_id IN (19,20);
DELETE FROM public.place_notes WHERE place_id IN (19,20);
DELETE FROM public.place_visits WHERE place_id IN (19,20);
UPDATE public.user_places SET source_place_id = NULL WHERE source_place_id IN (19,20);
DELETE FROM public.places WHERE id IN (19,20);
DELETE FROM public.hidden_bars WHERE name ILIKE '%Lore Speakeasy%' OR name ILIKE '%Love Potion%';
