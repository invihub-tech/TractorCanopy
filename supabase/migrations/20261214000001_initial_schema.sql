-- ============================================================================
-- Tractorcanopz: Supabase PostgreSQL Initial Schema, RLS Policies & Storage
-- Migrated from SQLite schema in server/db.js
-- ============================================================================

-- Helper trigger function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. BRANDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brands (
  name TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  accent_hex TEXT NOT NULL DEFAULT '#29512F',
  default_color TEXT NOT NULL DEFAULT 'Black',
  tagline TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  show_in_nav BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  group_name TEXT NOT NULL DEFAULT 'Accessories',
  tag_pattern TEXT NOT NULL DEFAULT '',
  show_in_nav BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. COMPONENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.components (
  component_id TEXT PRIMARY KEY,
  component_type TEXT NOT NULL,
  size TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  color_hex TEXT NOT NULL DEFAULT '',
  profile TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  dimensions TEXT NOT NULL DEFAULT '',
  weight_lbs NUMERIC(8, 2) DEFAULT 0,
  price NUMERIC(10, 2) DEFAULT 0,
  wholesale_price NUMERIC(10, 2) DEFAULT 0,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  notes TEXT NOT NULL DEFAULT ''
);

-- ----------------------------------------------------------------------------
-- 4. KITS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.kits (
  sku TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  plain_description TEXT NOT NULL,
  top_label TEXT NOT NULL,
  bracket_label TEXT NOT NULL,
  image TEXT NOT NULL,
  bracket_image TEXT NOT NULL,
  weight TEXT NOT NULL DEFAULT '60 lbs',
  dimensions TEXT NOT NULL DEFAULT '60 × 45 × 3 in',
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  catalog_product_id TEXT
);

-- ----------------------------------------------------------------------------
-- 5. FITMENT ROWS (Master Tractor/Mower Compatibility Matrix)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fitment_rows (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  series TEXT NOT NULL,
  series_family TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL,
  year_start INTEGER NOT NULL,
  year_end TEXT NOT NULL,
  tractor_type TEXT NOT NULL DEFAULT 'Compact',
  rops_profile TEXT NOT NULL DEFAULT '[VERIFY]',
  rops_width TEXT NOT NULL DEFAULT '[VERIFY]',
  rops_angle TEXT NOT NULL DEFAULT 'Standard',
  canopy_product TEXT NOT NULL DEFAULT '',
  mount_type TEXT NOT NULL DEFAULT 'Side Mount',
  top_size TEXT NOT NULL DEFAULT 'Large',
  top_color_default TEXT NOT NULL DEFAULT 'Orange',
  bracket_profile TEXT NOT NULL DEFAULT 'Standard ROPS',
  kit_sku TEXT NOT NULL DEFAULT '',
  kit_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  fitment_verified TEXT NOT NULL DEFAULT 'No',
  status TEXT NOT NULL DEFAULT 'Active',
  verified_date TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fitment_brand ON public.fitment_rows (brand);
CREATE INDEX IF NOT EXISTS idx_fitment_series ON public.fitment_rows (brand, series);
CREATE INDEX IF NOT EXISTS idx_fitment_model ON public.fitment_rows (model);

-- ----------------------------------------------------------------------------
-- 6. SERIES PAGES (SEO & Series Compatibility Guides)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.series_pages (
  slug TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  series TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  why_copy TEXT NOT NULL,
  does_not_fit TEXT NOT NULL,
  faqs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  priority_tier INTEGER NOT NULL DEFAULT 2
);

-- ----------------------------------------------------------------------------
-- 7. MODEL PAGES (Dedicated Tractor Model Guides)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.model_pages (
  slug TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  hp TEXT NOT NULL DEFAULT '',
  rops_label TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  hero_copy TEXT NOT NULL,
  specs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  box_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- ----------------------------------------------------------------------------
-- 8. PRODUCTS (Storefront Catalog & Unified 7-Tab PDP Fields)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  sub_category TEXT NOT NULL DEFAULT '',
  regular_price NUMERIC(10, 2),
  sale_price NUMERIC(10, 2),
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  on_sale BOOLEAN NOT NULL DEFAULT FALSE,
  featured_on_home BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00,
  image TEXT NOT NULL,
  gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  alt TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL DEFAULT '',
  video_title TEXT NOT NULL DEFAULT '',
  short_desc TEXT NOT NULL DEFAULT '',
  description_tab TEXT NOT NULL DEFAULT '',
  specs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  weight TEXT,
  dimensions TEXT,
  colors_json JSONB,
  color_hex TEXT NOT NULL DEFAULT '#DF5A16',
  accent_hex TEXT NOT NULL DEFAULT '#292929',
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  sku TEXT NOT NULL DEFAULT '',
  stock_status TEXT NOT NULL DEFAULT 'In Stock',
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  fitment_notes TEXT NOT NULL DEFAULT '',
  included_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  install_notes TEXT NOT NULL DEFAULT '',
  warranty_text TEXT NOT NULL DEFAULT '',
  shipping_text TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products (brand);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. SITE SETTINGS (CMS Key-Value JSON Store)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. SUBMISSIONS (Fitment Checks, Enquiries, Contact & Dealer Applications)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.submissions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  brand TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  year TEXT NOT NULL DEFAULT '',
  serial_number TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  photos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.submissions (status);

-- ----------------------------------------------------------------------------
-- 11. ORDERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  order_id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  shipping_address_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  order_note TEXT NOT NULL DEFAULT '',
  subtotal NUMERIC(10, 2) NOT NULL,
  shipping NUMERIC(10, 2) NOT NULL,
  tax NUMERIC(10, 2) NOT NULL,
  total NUMERIC(10, 2) NOT NULL,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_email ON public.orders (LOWER(email));

-- ----------------------------------------------------------------------------
-- 12. ANALYTICS EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_name TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 13. DEALERS (Partner Portal Logins & Wholesale Tiers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dealers (
  id TEXT PRIMARY KEY,
  dealership_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 20,
  payment_terms TEXT NOT NULL DEFAULT 'NET-30',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'suspended')),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dealers_email ON public.dealers (LOWER(email));

-- ----------------------------------------------------------------------------
-- 14. DEALER LOCATIONS (Authorized Dealer Locator Directory)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dealer_locations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  zip TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  brands_carried TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dealer_locations_state_zip ON public.dealer_locations (state, zip);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Note: service_role bypasses RLS automatically for Admin/Worker operations.
-- ============================================================================
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fitment_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dealers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dealer_locations ENABLE ROW LEVEL SECURITY;

-- Public read-only access for catalog & storefront configuration
CREATE POLICY "Public read brands" ON public.brands FOR SELECT USING (TRUE);
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (TRUE);
CREATE POLICY "Public read components" ON public.components FOR SELECT USING (TRUE);
CREATE POLICY "Public read kits" ON public.kits FOR SELECT USING (TRUE);
CREATE POLICY "Public read fitment_rows" ON public.fitment_rows FOR SELECT USING (TRUE);
CREATE POLICY "Public read series_pages" ON public.series_pages FOR SELECT USING (TRUE);
CREATE POLICY "Public read model_pages" ON public.model_pages FOR SELECT USING (TRUE);
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (TRUE);
CREATE POLICY "Public read site_settings" ON public.site_settings FOR SELECT USING (TRUE);
CREATE POLICY "Public read active dealer_locations" ON public.dealer_locations FOR SELECT USING (active = TRUE);

-- Admin write policies via Supabase Auth app_metadata role = 'admin'
CREATE POLICY "Admin manage brands" ON public.brands FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage categories" ON public.categories FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage components" ON public.components FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage kits" ON public.kits FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage fitment_rows" ON public.fitment_rows FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage series_pages" ON public.series_pages FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage model_pages" ON public.model_pages FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage products" ON public.products FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage site_settings" ON public.site_settings FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Public storefront submission / order / analytics intake (insert-only, no public reads)
CREATE POLICY "Public insert submissions" ON public.submissions FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Admin read/update submissions" ON public.submissions FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Public insert orders" ON public.orders FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Dealer read own orders" ON public.orders FOR SELECT
  USING (LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', '')));
CREATE POLICY "Admin manage orders" ON public.orders FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Public insert analytics" ON public.analytics_events FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Admin read analytics" ON public.analytics_events FOR SELECT
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Dealers: self-register only as 'pending', read own profile, admin manages all
CREATE POLICY "Public register pending dealer" ON public.dealers FOR INSERT
  WITH CHECK (status = 'pending');
CREATE POLICY "Dealer read own profile" ON public.dealers FOR SELECT
  USING (auth.uid() = auth_user_id OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', '')));
CREATE POLICY "Admin manage dealers" ON public.dealers FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage dealer_locations" ON public.dealer_locations FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================================
-- STORAGE BUCKET (Replaces local server/uploads/ directory)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('tractorcanopz-media', 'tractorcanopz-media', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read media bucket" ON storage.objects FOR SELECT
  USING (bucket_id = 'tractorcanopz-media');

CREATE POLICY "Public upload ROPS verification photos" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'tractorcanopz-media');

CREATE POLICY "Admin delete media objects" ON storage.objects FOR DELETE
  USING (
    bucket_id = 'tractorcanopz-media'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
