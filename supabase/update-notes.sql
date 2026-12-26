-- Adds the real fragrance notes and descriptions. Prices, photos and stock are not touched.
-- Run in Supabase -> SQL Editor.

update public.products set
  category    = 'Woody',
  description = 'A bold, polished scent for confident days. Bergamot and ambroxan open fresh, softened by powdery orris root. Amber, jasmine and warm woods build at the heart, before musk, patchouli and cashalox settle into a deep, lasting trail. Made for the office, and everything after it.',
  top_notes   = array['Ambroxan', 'Bergamot', 'Orris Root'],
  heart_notes = array['Woody Notes', 'Floral Notes', 'Ambergris', 'Amber', 'Jasmine'],
  base_notes  = array['Woody Notes', 'Musk', 'Patchouli', 'Cashalox']
where slug = '9-to-5';

update public.products set
  category    = 'Floral',
  description = 'A bright, charming floral with a sweet side. Pear blossom, red berries and Italian mandarin sparkle first, then gardenia, jasmine and frangipani come into full bloom. Brown sugar and patchouli leave a warm, indulgent finish.',
  top_notes   = array['Pear Blossom', 'Red Berries', 'Italian Mandarin'],
  heart_notes = array['Gardenia', 'Jasmine', 'Frangipani'],
  base_notes  = array['Brown Sugar', 'Patchouli']
where slug = 'naz-e-gul';

update public.products set
  category    = 'Oriental',
  description = 'A scent for king and queen alike, where smoky fruit meets airy, resinous sweetness. Pineapple, apple and black currant glow against saffron and bergamot. Jasmine and hedione lift a heart of birch and patchouli, and amberwood, cedar, oakmoss and salty ambergris carry it to a long finish.',
  top_notes   = array['Pineapple', 'Bergamot', 'Apple', 'Black Currant', 'Saffron'],
  heart_notes = array['Jasmine', 'Hedione', 'Birch', 'Patchouli'],
  base_notes  = array['Amberwood', 'Cedar', 'Oakmoss', 'Musk', 'Ambroxan', 'Ambergris']
where slug = 'crown';

-- Result: 3 perfumes with their notes (White Mirage stays empty for now)
select name, category, top_notes, heart_notes, base_notes from public.products where is_active order by name;
