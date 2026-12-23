# Manual Deployment Guide: Cloudflare + Supabase

This repository is configured so you can host both the React storefront (`dist/`) and all `/api/*` + `/uploads/*` backend routes on **Cloudflare** (Workers with Static Assets or Cloudflare Pages Functions) backed by **Supabase** (PostgreSQL + Storage).

---

## Part 1: Set Up Supabase (Database & Storage)

1. **Create a Supabase project** at [supabase.com/dashboard](https://supabase.com/dashboard).
2. **Apply the database schema & Storage bucket:**
   - Open **SQL Editor** in your Supabase project.
   - Click **New query**, paste the full contents of [`supabase/migrations/20261214000001_initial_schema.sql`](./supabase/migrations/20261214000001_initial_schema.sql), and click **Run**.
   - This creates all 14 tables (`brands`, `categories`, `components`, `kits`, `fitment_rows`, `series_pages`, `model_pages`, `products`, `site_settings`, `submissions`, `orders`, `analytics_events`, `dealers`, `dealer_locations`), Row Level Security (RLS) policies, and the public `tractorcanopz-media` Storage bucket.
3. **Seed initial catalog & fitment data:**
   - (Optional) If you edited local SQLite data first, regenerate the seed file with:
     ```bash
     npm run supabase:seed
     ```
   - Open a new **SQL Editor** query, paste the contents of [`supabase/seed.sql`](./supabase/seed.sql), and click **Run**.
4. **Copy your Supabase API credentials:**
   - Go to **Project Settings → Data API** (for Project URL) and **Project Settings → API Keys**:
     - **Project URL** → `SUPABASE_URL` (e.g. `https://xxxxxxxxxxxx.supabase.co`)
     - **Secret key (`sb_secret_...`)** (or legacy `service_role` key) → `SUPABASE_SERVICE_ROLE_KEY` (keep server-side only; never use `sb_publishable_...` here and never prefix secrets with `VITE_`).

---

## Part 2: Prepare Required Cloudflare Secrets

Set these **7 environment variables / secrets** in Cloudflare (never in `.env` committed to Git or `VITE_*` variables):

| Variable | Description | Example / Notes |
| --- | --- | --- |
| `SUPABASE_URL` | Your Supabase project URL | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` key | Server-side secret only |
| `ADMIN_EMAIL` | Admin Back Office login email | `admin@tractorcanopz.com` |
| `ADMIN_PASSWORD` | Strong Admin password (10+ chars) | Required (`change-me-strong-password` is rejected) |
| `ADMIN_NAME` | Display name in Admin Back Office | `Tractorcanopz Admin` |
| `JWT_SECRET` | Random 32+ char signing secret | Generate via `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGIN` | Allowed production domain(s) | `https://tractorcanopz.com,https://your-app.workers.dev` |

---

## Part 3: Deploy to Cloudflare

You can deploy either via **Cloudflare Pages** (recommended — works with Git Connect or `npx wrangler pages deploy`) or **Cloudflare Workers**.

### Option A — Cloudflare Pages + Pages Functions (`functions/`) (Recommended)

1. Make sure all files (including `functions/` and `cloudflare/`) are **committed and pushed to GitHub**. *(Do not add a root `wrangler.jsonc` when managing build settings and variables in the Cloudflare Pages Dashboard, so Dashboard variables and `functions/` stay active without config conflicts.)*
2. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git** and select your GitHub repository.
3. Configure build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - Cloudflare Pages automatically wires [`functions/api/[[path]].js`](./functions/api/[[path]].js) and [`functions/uploads/[[path]].js`](./functions/uploads/[[path]].js) so `/api/*` and `/uploads/*` never return `405 Method Not Allowed`.
4. Under **Settings → Variables and Secrets (Production)**, add all 7 variables from the table above (mark `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`, and `JWT_SECRET` as encrypted secrets).
5. Trigger **Save and Deploy** (or run `npm run build ; npx wrangler pages deploy dist` from CLI, which deploys both `dist/` and `functions/`).

### Option B — Cloudflare Workers with Static Assets (uses `wrangler.worker.jsonc`)

1. Run the production build locally:
   ```bash
   npm run build
   ```
2. Log in to Cloudflare via Wrangler:
   ```bash
   npx wrangler login
   ```
3. Upload each secret to your Worker:
   ```bash
   npx wrangler secret put SUPABASE_URL -c wrangler.worker.jsonc
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY -c wrangler.worker.jsonc
   npx wrangler secret put ADMIN_EMAIL -c wrangler.worker.jsonc
   npx wrangler secret put ADMIN_PASSWORD -c wrangler.worker.jsonc
   npx wrangler secret put ADMIN_NAME -c wrangler.worker.jsonc
   npx wrangler secret put JWT_SECRET -c wrangler.worker.jsonc
   npx wrangler secret put CORS_ORIGIN -c wrangler.worker.jsonc
   ```
4. Deploy the Worker + `dist/` static assets:
   ```bash
   npx wrangler deploy -c wrangler.worker.jsonc
   ```

---

## Part 4: Post-Deploy Verification

1. Open `https://<your-domain>/api/health` — confirm it returns:
   ```json
   { "ok": true, "db": "supabase", "counts": { "brands": 11, "categories": 12, "products": 13, "fitmentRows": 297, ... } }
   ```
2. Open `https://<your-domain>` and confirm the storefront, brand logos, and 3-step fitment selector load cleanly.
3. Sign in at **Admin Back Office** using `ADMIN_EMAIL` and `ADMIN_PASSWORD` and confirm you can edit a setting or product and see it persist across page reloads.
4. Test **Dealer Portal** login (default seeded dealer email `dealer@tractorcanopz.com` — update its password in Admin Back Office → Dealers right after go-live) and **Find My Canopy / Verify Fitment** photo upload to verify Supabase Storage (`/uploads/...`).
