-- =====================================================================
--  The 4 Zyran perfumes. Run AFTER schema.sql, once:
--  Supabase Dashboard → SQL Editor → New query → paste → Run
--
--  * Older products are HIDDEN, not deleted. Turn them back on in /admin/products.
--  * Safe to run again: once all 4 exist it changes nothing, so prices and
--    photos edited in the admin panel are never overwritten.
-- =====================================================================
do $$
begin
  if (select count(*) from public.products
       where slug in ('crown', 'naz-e-gul', 'white-mirage', '9-to-5')) = 4 then
    raise notice 'The 4 Zyran perfumes already exist, nothing changed.';
    return;
  end if;

  update public.products
     set is_active = false, is_featured = false
   where slug not in ('crown', 'naz-e-gul', 'white-mirage', '9-to-5');

  insert into public.products
    (name, slug, tagline, description, category, concentration, gender, size_ml, price, stock, image_url, accent, is_featured)
  values
    ('9 to 5', '9-to-5', 'Your signature, all day',
     'An eau de parfum for the working day, in a black bottle with a polished gold cap. Presented in a matt black gift tube.',
     'Fresh', 'Eau de Parfum', 'Unisex', 50, 2500, 20, '/products/9-to-5.jpg', '#c9a240', true),

    ('White Mirage', 'white-mirage', 'Quiet, bright, unforgettable',
     'An eau de parfum in a pearl white bottle with gold lettering. Presented in a white gift tube.',
     'Musk', 'Eau de Parfum', 'Unisex', 50, 3000, 20, '/products/white-mirage.jpg', '#d8cfc0', true),

    ('Naz e Gul', 'naz-e-gul', 'The pride of the flower',
     'An eau de parfum in a sculpted cut-glass bottle with a faceted pink and gold cap. Presented in a pink gift box.',
     'Floral', 'Eau de Parfum', 'Women', 50, 3000, 20, '/products/naz-e-gul.jpg', '#e0245e', true),

    ('Crown', 'crown', 'Scent of royalty',
     'An eau de parfum in a tapered black bottle with gold lettering. Presented in a copper brown gift box.',
     'Oriental', 'Eau de Parfum', 'Unisex', 50, 3000, 20, '/products/crown.jpg', '#a65a48', true)
  on conflict (slug) do nothing;
end $$;
