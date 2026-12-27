# Zyran Fragrances — Perfume E‑commerce

A dark, premium, animated perfume store built with **React (Vite)** and **Supabase** (Auth, Postgres, Storage, Realtime).

- **Storefront:** home, shop with filters/search/sort, product pages with a notes pyramid, cart drawer, checkout (cash on delivery), "My orders" tracking
- **Auth:** Supabase email + password: sign up, sign in, email confirmation, forgot/reset password
- **Admin panel** (`/admin`), only for **zyranfragnance@gmail.com**:
  - Dashboard: total orders, revenue, today's orders, orders by status, low stock, recent orders (refreshes live when a new order comes in)
  - Products: change price or photo directly in the list, plus add, edit, delete, show/hide, feature on the home page, stock
  - Orders: filter by status, search, pagination, order detail, change status and payment status, call/WhatsApp/email the customer
- **WhatsApp:** a floating chat button on every store page (and a footer link) opens WhatsApp with **0304 5999511**. Change it in `src/lib/config.js` (`WHATSAPP_NUMBER`).
- **Security:** prices and stock are checked **on the server** (`place_order` function), and Row Level Security means only the admin can change products or orders. Cancelling an order puts its stock back automatically.

---

## 1. Create the Supabase project

1. Go to <https://supabase.com> → **New project**.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and click **Run**.
3. Run `supabase/seed.sql` to add the 4 Zyran perfumes (Crown, Naz e Gul, White Mirage, 9 to 5). It hides any older products the first time, and does nothing if run again. Then run `supabase/update-notes.sql` to add their fragrance notes.
4. **Authentication → URL Configuration**
   - **Site URL:** your live domain (e.g. `https://zyranfragrances.com`), or `http://localhost:5173` while developing
   - **Redirect URLs:** add `http://localhost:5173/**` and `https://YOUR-DOMAIN/**`

5. **Authentication → Emails → SMTP Settings → Enable custom SMTP.** Without this Supabase sends only 2 emails an hour ("email rate limit exceeded"), from its own address.
   - Sender email `zyranfragnance@gmail.com`, sender name `Zyran Fragrances`
   - Host `smtp.gmail.com`, port `465`, username `zyranfragnance@gmail.com`
   - Password: a Gmail **App Password** (section 5 shows how to make one), not the normal Gmail password
   - Then **Authentication → Rate Limits**: raise the emails per hour if needed (it starts at 30)
6. **Authentication → Emails → Templates** (deploy the site first, the links need its code)
   - **Confirm sign up:** subject `Confirm your Zyran Fragrances account`, body from `supabase/email-templates/confirm-signup.html`
   - **Reset password:** subject `Reset your Zyran Fragrances password`, body from `supabase/email-templates/reset-password.html`

## 2. Make zyranfragnance@gmail.com the admin

The database makes that email the admin automatically.

1. Run the site, go to **/signup**, and register with **zyranfragnance@gmail.com**.
2. Confirm the email from the inbox, then sign in. You'll be sent to **/admin**.

> **Products not showing / "permission denied for table products"?** Your database is missing the table grants. Run the whole `supabase/schema.sql` again (it is safe to re-run); section 6a adds them.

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
**Hostinger / cPanel:** run `npm run build` and upload everything inside `dist` to `public_html`, including the hidden `.htaccess` file. Without it, direct links such as `/reset-password` show a 404 page.
**Netlify:** build command `npm run build`, publish directory `dist`. `public/_redirects` handles routing.

After deploying, add your live domain to the Supabase **Site URL / Redirect URLs** (step 1.4).

### Production checklist
- [ ] Supabase custom SMTP and email templates are set up (steps 1.5 and 1.6)
- [ ] Auth → Providers → Email: keep **Confirm email** turned on
- [ ] Upload real product photos from the admin panel (4:5 portrait works best)
- [ ] Shipping is Rs 250, and free from Rs 5,000. To change it, edit **both** `src/lib/config.js` and the `place_order` function in `schema.sql`

## 5. Order status emails (customer is told when the status changes)

When the admin changes an order's status (confirmed, shipped, delivered…), three things happen:

1. **Email:** the customer gets an email from your Gmail, sent by the `order-status-email` Edge Function.
2. **Live on the website:** if the customer has the site open, a notification pops up and **My orders** updates on its own.
3. **WhatsApp (manual):** on the order page the admin has a **WhatsApp status update** button with the message already written.

### One-time setup for the email
1. **Gmail App Password:** sign in to zyranfragnance@gmail.com, turn on **2-Step Verification**, then open <https://myaccount.google.com/apppasswords> and create an app password (16 letters).
2. **Supabase → Edge Functions → Secrets** and add:
   - `SMTP_USER` = `zyranfragnance@gmail.com`
   - `SMTP_PASS` = the 16-letter app password (no spaces)
   - `SITE_URL` = your live site, e.g. `https://zyranfragrances.com` (optional, adds a "Track your order" button)
3. **Deploy the function**, using either option:
   - **Dashboard:** Edge Functions → **Deploy a new function → Via Editor**, name it exactly `order-status-email`, paste `supabase/functions/order-status-email/index.ts`, then Deploy.
   - **CLI:** `npx supabase login`, then `npx supabase functions deploy order-status-email --project-ref YOUR-PROJECT-REF`
4. Run `supabase/schema.sql` again (safe), so that live status updates work.

Test it by opening an order in **/admin/orders** and changing its status. You should see "Status email sent to …". If the email fails, the status is still saved and the toast shows the reason. **Resend status email** tries again.

> Gmail allows roughly 500 emails a day, which is plenty for a small store. Later you can point `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` at a provider such as Brevo or Resend (port 465) without changing any code.

## Project structure

```
supabase/schema.sql      tables, RLS, admin role, place_order(), stats, storage
supabase/seed.sql        the 4 Zyran perfumes
src/lib/                 supabase client, config (shipping, families), formatters
src/context/             AuthContext (session + role), CartContext (localStorage)
src/components/          Navbar, CartDrawer, ProductCard, BottleArt, route guards…
src/pages/               Home, Shop, ProductDetail, Checkout, MyOrders, Auth…
src/pages/admin/         AdminLayout, Dashboard, Products, ProductForm, Orders, OrderDetail
```
