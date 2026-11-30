UPDATE public.places SET
  name = REPLACE(REPLACE(name, '—', ' - '), '  -  ', ' - '),
  addr = REPLACE(REPLACE(addr, '—', ' - '), '  -  ', ' - '),
  rating = REPLACE(REPLACE(rating, '—', ' - '), '  -  ', ' - '),
  reviews = REPLACE(REPLACE(reviews, '—', ' - '), '  -  ', ' - '),
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  "when" = REPLACE(REPLACE("when", '—', ' - '), '  -  ', ' - '),
  verdict = REPLACE(REPLACE(verdict, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - '),
  price = REPLACE(REPLACE(price, '—', ' - '), '  -  ', ' - '),
  drive_usf = REPLACE(REPLACE(drive_usf, '—', ' - '), '  -  ', ' - '),
  drive_dia = REPLACE(REPLACE(drive_dia, '—', ' - '), '  -  ', ' - ');

UPDATE public.day_trips SET
  name = REPLACE(REPLACE(name, '—', ' - '), '  -  ', ' - '),
  addr = REPLACE(REPLACE(addr, '—', ' - '), '  -  ', ' - '),
  drive = REPLACE(REPLACE(drive, '—', ' - '), '  -  ', ' - '),
  rating = REPLACE(REPLACE(rating, '—', ' - '), '  -  ', ' - '),
  reviews = REPLACE(REPLACE(reviews, '—', ' - '), '  -  ', ' - '),
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.vintage_markets SET
  name = REPLACE(REPLACE(name, '—', ' - '), '  -  ', ' - '),
  addr = REPLACE(REPLACE(addr, '—', ' - '), '  -  ', ' - '),
  rating = REPLACE(REPLACE(rating, '—', ' - '), '  -  ', ' - '),
  reviews = REPLACE(REPLACE(reviews, '—', ' - '), '  -  ', ' - '),
  "when" = REPLACE(REPLACE("when", '—', ' - '), '  -  ', ' - '),
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.hidden_bars SET
  name = REPLACE(REPLACE(name, '—', ' - '), '  -  ', ' - '),
  addr = REPLACE(REPLACE(addr, '—', ' - '), '  -  ', ' - '),
  rating = REPLACE(REPLACE(rating, '—', ' - '), '  -  ', ' - '),
  reviews = REPLACE(REPLACE(reviews, '—', ' - '), '  -  ', ' - '),
  consensus = REPLACE(REPLACE(consensus, '—', ' - '), '  -  ', ' - '),
  note = REPLACE(REPLACE(note, '—', ' - '), '  -  ', ' - ');

UPDATE public.exclusions SET
  reason = REPLACE(REPLACE(reason, '—', ' - '), '  -  ', ' - ');

UPDATE public.categories SET
  label = REPLACE(REPLACE(label, '—', ' - '), '  -  ', ' - ');

UPDATE public.anchors SET
  label = REPLACE(REPLACE(label, '—', ' - '), '  -  ', ' - '),
  address = REPLACE(REPLACE(address, '—', ' - '), '  -  ', ' - ');