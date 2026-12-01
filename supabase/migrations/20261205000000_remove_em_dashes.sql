-- Replace em dashes in curated venue labels. Keep applied migrations intact.
-- Update imported labels only when they still match the original preset name.
WITH renamed(id, old_name, new_name) AS (VALUES
  (107, 'Dandelion Chocolate' || ' ' || chr(8212) || ' ' || 'Ferry Building', 'Dandelion Chocolate (Ferry Building)'),
  (112, 'Biscoff Coffee Corner' || ' ' || chr(8212) || ' ' || 'Pier 39', 'Biscoff Coffee Corner (Pier 39)'),
  (114, 'Ritual Coffee' || ' ' || chr(8212) || ' ' || 'Mission', 'Ritual Coffee (Mission)'),
  (126, 'Bay Padel' || ' ' || chr(8212) || ' ' || 'Treasure Island', 'Bay Padel (Treasure Island)'),
  (141, 'Dog Eared Books' || ' ' || chr(8212) || ' ' || 'Valencia', 'Dog Eared Books (Valencia)'),
  (147, 'Amélie' || ' ' || chr(8212) || ' ' || 'San Francisco', 'Amélie (San Francisco)')
)
UPDATE public.user_places AS p
SET name = r.new_name
FROM renamed AS r
WHERE p.source_place_id = r.id AND p.name = r.old_name;

WITH renamed(id, old_name, new_name) AS (VALUES
  (107, 'Dandelion Chocolate' || ' ' || chr(8212) || ' ' || 'Ferry Building', 'Dandelion Chocolate (Ferry Building)'),
  (112, 'Biscoff Coffee Corner' || ' ' || chr(8212) || ' ' || 'Pier 39', 'Biscoff Coffee Corner (Pier 39)'),
  (114, 'Ritual Coffee' || ' ' || chr(8212) || ' ' || 'Mission', 'Ritual Coffee (Mission)'),
  (126, 'Bay Padel' || ' ' || chr(8212) || ' ' || 'Treasure Island', 'Bay Padel (Treasure Island)'),
  (141, 'Dog Eared Books' || ' ' || chr(8212) || ' ' || 'Valencia', 'Dog Eared Books (Valencia)'),
  (147, 'Amélie' || ' ' || chr(8212) || ' ' || 'San Francisco', 'Amélie (San Francisco)')
)
UPDATE public.places AS p
SET name = r.new_name
FROM renamed AS r
WHERE p.id = r.id AND p.name = r.old_name;
