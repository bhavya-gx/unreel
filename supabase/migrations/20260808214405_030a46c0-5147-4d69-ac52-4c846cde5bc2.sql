UPDATE public.places SET
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  "when" = REPLACE(REPLACE("when", '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.day_trips SET
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.vintage_markets SET
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.hidden_bars SET
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.exclusions SET
  reason = REPLACE(REPLACE(reason, '—', ' - '), '  -  ', ' - ');