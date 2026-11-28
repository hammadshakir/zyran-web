-- Optional: sample products so the store isn't empty on day one.
-- Run AFTER schema.sql. Edit or delete them later from the admin panel.

insert into public.products
  (name, slug, tagline, description, category, concentration, gender, size_ml, price, compare_at_price, stock,
   top_notes, heart_notes, base_notes, accent, is_featured)
values
  ('Noir Oud', 'noir-oud', 'Smoked agarwood after midnight',
   'A deep, resinous oud wrapped in smoke and leather, softened by a warm amber trail. Made for evenings that end late.',
   'Oud', 'Extrait de Parfum', 'Unisex', 50, 8500, 9500, 25,
   '{Saffron,Pink Pepper}', '{Agarwood,Leather}', '{Amber,Smoked Woods}', '#6b4a2b', true),

  ('Velvet Rose', 'velvet-rose', 'A rose in dark velvet',
   'Taif rose petals layered over plum and patchouli — romantic, dense and unmistakably elegant.',
   'Floral', 'Eau de Parfum', 'Women', 50, 6500, null, 30,
   '{Plum,Bergamot}', '{Taif Rose,Peony}', '{Patchouli,Musk}', '#8a2c3b', true),

  ('Amber Dusk', 'amber-dusk', 'Golden hour, bottled',
   'Honeyed amber and vanilla glow over a spiced heart of cardamom and tonka. Warm, close to the skin, addictive.',
   'Oriental', 'Eau de Parfum', 'Unisex', 100, 7200, null, 40,
   '{Cardamom,Mandarin}', '{Amber,Honey}', '{Vanilla,Tonka Bean}', '#b9822f', true),

  ('Citrus Veil', 'citrus-veil', 'Sunlight on cold water',
   'A bright, sparkling citrus lifted by neroli and settled on clean white musk. Effortless for every day.',
   'Fresh', 'Eau de Toilette', 'Men', 100, 4200, null, 50,
   '{Bergamot,Lemon,Grapefruit}', '{Neroli,Mint}', '{White Musk,Vetiver}', '#c7b46a', false),

  ('Santal Mist', 'santal-mist', 'Creamy sandalwood, quiet confidence',
   'Milky sandalwood and cedar with a whisper of iris — soft, refined and long on the skin.',
   'Woody', 'Eau de Parfum', 'Men', 50, 5800, 6500, 20,
   '{Cardamom,Violet Leaf}', '{Iris,Sandalwood}', '{Cedarwood,Cashmeran}', '#9c7b5b', true),

  ('Midnight Musk', 'midnight-musk', 'Skin, but better',
   'A sensual musk wrapped around jasmine and ambrette seed. Intimate, magnetic, made to be noticed up close.',
   'Musk', 'Eau de Parfum', 'Women', 50, 5200, null, 35,
   '{Pear,Pink Pepper}', '{Jasmine,Ambrette}', '{Musk,Benzoin}', '#5b4a6e', false)
on conflict (slug) do nothing;
