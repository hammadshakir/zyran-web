# Zyran Fragrances — Perfume E‑commerce

A dark, premium, animated perfume store built with **React (Vite)** and **Supabase** (Auth, Postgres, Storage, Realtime).

- **Storefront:** home, shop with filters/search/sort, product pages with a notes pyramid, cart drawer, checkout (cash on delivery), "My orders" tracking
- **Auth:** Supabase email + password: sign up, sign in, email confirmation, forgot/reset password
- **Admin panel** (`/admin`), only for **izaurascent@gmail.com**:
  - Dashboard: total orders, revenue, today's orders, orders by status, low stock, recent orders (refreshes live when a new order comes in)
  - Products: add, edit, delete, image upload, show/hide, feature on the home page, stock
  - Orders: filter by status, search, pagination, order detail, change status and payment status, call/WhatsApp/email the customer
- **Security:** prices and stock are checked **on the server** (`place_order` function), and Row Level Security means only the admin can change products or orders. Cancelling an order puts its stock back automatically.

---

## 1. Create the Supabase project

1. Go to <https://supabase.com> → **New project**.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and click **Run**.
3. *(Optional)* Run `supabase/seed.sql` to add 6 sample perfumes.
4. **Authentication → URL Configuration**
   - **Site URL:** your live domain (e.g. `https://zyranfragrances.com`), or `http://localhost:5173` while developing
   - **Redirect URLs:** add `http://localhost:5173/**` and `https://YOUR-DOMAIN/**`

## 2. Make izaurascent@gmail.com the admin

The database makes that email the admin automatically.

1. Run the site, go to **/signup**, and register with **izaurascent@gmail.com**.
2. Confirm the email from the inbox, then sign in. You'll be sent to **/admin**.

> If that account existed before you ran the schema, run the schema again (or only its section 8). It will promote the account.
> Nobody else can make themselves admin: the role field is protected in the database.

## 3. Run locally

```bash
cp .env.example .env      # then paste your values from Project Settings → API
npm install
npm run dev               # http://localhost:5173
```

`.env`:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```
Only the **anon/public** key goes in the frontend. Never put the `service_role` key here.

## 4. Deploy

**Vercel** (recommended): import the repo, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables, then deploy. `vercel.json` already handles SPA routing.
**Netlify:** build command `npm run build`, publish directory `dist`. `public/_redirects` handles routing.

After deploying, add your live domain to the Supabase **Site URL / Redirect URLs** (step 1.4).

### Production checklist
- [ ] Supabase **Auth → SMTP**: connect your own email provider (the built-in one is rate limited) so confirmation and reset emails arrive reliably
- [ ] Auth → Providers → Email: keep **Confirm email** turned on
- [ ] Upload real product photos from the admin panel (4:5 portrait works best)
- [ ] Shipping is Rs 250, and free from Rs 5,000. To change it, edit **both** `src/lib/config.js` and the `place_order` function in `schema.sql`

## Project structure

```
supabase/schema.sql      tables, RLS, admin role, place_order(), stats, storage
supabase/seed.sql        optional sample products
src/lib/                 supabase client, config (shipping, families), formatters
src/context/             AuthContext (session + role), CartContext (localStorage)
src/components/          Navbar, CartDrawer, ProductCard, BottleArt, route guards…
src/pages/               Home, Shop, ProductDetail, Checkout, MyOrders, Auth…
src/pages/admin/         AdminLayout, Dashboard, Products, ProductForm, Orders, OrderDetail
```
