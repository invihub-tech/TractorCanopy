import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initSchema, seedDatabase } from './db.js';
import { hashPassword, loadEnvIfPresent } from './auth.js';

loadEnvIfPresent();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT_DIR, 'supabase', 'seed.sql');

initSchema();
seedDatabase();

function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function sqlNum(val, fallback = 'NULL') {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? String(n) : fallback;
}

function sqlBool(val) {
  return val ? 'TRUE' : 'FALSE';
}

function sqlJsonb(rawJson, fallback = '[]') {
  if (rawJson === null || rawJson === undefined || rawJson === '') {
    return `${sqlStr(fallback)}::jsonb`;
  }
  const str = typeof rawJson === 'string' ? rawJson : JSON.stringify(rawJson);
  return `${sqlStr(str)}::jsonb`;
}

const lines = [];
lines.push('-- ============================================================================');
lines.push('-- Tractorcanopz: Supabase PostgreSQL Seed Data');
lines.push(`-- Generated from server/data/tractorcanopz.db on ${new Date().toISOString()}`);
lines.push('-- ============================================================================');
lines.push('BEGIN;');
lines.push('');

// 1. Brands
const brands = db.prepare('SELECT * FROM brands ORDER BY sort_order ASC').all();
lines.push(`-- 1. Brands (${brands.length})`);
for (const b of brands) {
  lines.push(
    `INSERT INTO public.brands (name, slug, accent_hex, default_color, tagline, logo_url, show_in_nav, sort_order) VALUES (${sqlStr(
      b.name
    )}, ${sqlStr(b.slug)}, ${sqlStr(b.accent_hex)}, ${sqlStr(b.default_color)}, ${sqlStr(
      b.tagline
    )}, ${sqlStr(b.logo_url || '')}, ${sqlBool(b.show_in_nav)}, ${sqlNum(
      b.sort_order,
      '0'
    )}) ON CONFLICT (name) DO UPDATE SET slug = EXCLUDED.slug, accent_hex = EXCLUDED.accent_hex, default_color = EXCLUDED.default_color, tagline = EXCLUDED.tagline, logo_url = EXCLUDED.logo_url, show_in_nav = EXCLUDED.show_in_nav, sort_order = EXCLUDED.sort_order;`
  );
}
lines.push('');

// 2. Categories
const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all();
lines.push(`-- 2. Categories (${categories.length})`);
for (const c of categories) {
  lines.push(
    `INSERT INTO public.categories (id, name, slug, group_name, tag_pattern, show_in_nav, sort_order) VALUES (${sqlStr(
      c.id
    )}, ${sqlStr(c.name)}, ${sqlStr(c.slug)}, ${sqlStr(c.group_name)}, ${sqlStr(
      c.tag_pattern
    )}, ${sqlBool(c.show_in_nav)}, ${sqlNum(c.sort_order, '0')}) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, slug = EXCLUDED.slug, group_name = EXCLUDED.group_name, tag_pattern = EXCLUDED.tag_pattern, show_in_nav = EXCLUDED.show_in_nav, sort_order = EXCLUDED.sort_order;`
  );
}
lines.push('');

// 3. Components
const components = db.prepare('SELECT * FROM components ORDER BY component_id ASC').all();
lines.push(`-- 3. Components (${components.length})`);
for (const comp of components) {
  lines.push(
    `INSERT INTO public.components (component_id, component_type, size, color, color_hex, profile, description, dimensions, weight_lbs, price, wholesale_price, in_stock, lead_time_days, notes) VALUES (${sqlStr(
      comp.component_id
    )}, ${sqlStr(comp.component_type)}, ${sqlStr(comp.size)}, ${sqlStr(comp.color)}, ${sqlStr(
      comp.color_hex
    )}, ${sqlStr(comp.profile)}, ${sqlStr(comp.description)}, ${sqlStr(
      comp.dimensions
    )}, ${sqlNum(comp.weight_lbs, '0')}, ${sqlNum(comp.price, '0')}, ${sqlNum(
      comp.wholesale_price,
      '0'
    )}, ${sqlBool(comp.in_stock)}, ${sqlNum(comp.lead_time_days, '3')}, ${sqlStr(
      comp.notes
    )}) ON CONFLICT (component_id) DO UPDATE SET price = EXCLUDED.price, wholesale_price = EXCLUDED.wholesale_price, in_stock = EXCLUDED.in_stock, lead_time_days = EXCLUDED.lead_time_days;`
  );
}
lines.push('');

// 4. Kits
const kits = db.prepare('SELECT * FROM kits ORDER BY sku ASC').all();
lines.push(`-- 4. Kits (${kits.length})`);
for (const k of kits) {
  lines.push(
    `INSERT INTO public.kits (sku, title, plain_description, top_label, bracket_label, image, bracket_image, weight, dimensions, price, lead_time_days, catalog_product_id) VALUES (${sqlStr(
      k.sku
    )}, ${sqlStr(k.title)}, ${sqlStr(k.plain_description)}, ${sqlStr(k.top_label)}, ${sqlStr(
      k.bracket_label
    )}, ${sqlStr(k.image)}, ${sqlStr(k.bracket_image)}, ${sqlStr(k.weight)}, ${sqlStr(
      k.dimensions
    )}, ${sqlNum(k.price, '0')}, ${sqlNum(k.lead_time_days, '3')}, ${sqlStr(
      k.catalog_product_id
    )}) ON CONFLICT (sku) DO UPDATE SET title = EXCLUDED.title, price = EXCLUDED.price, lead_time_days = EXCLUDED.lead_time_days;`
  );
}
lines.push('');

// 5. Fitment Rows
const fitmentRows = db.prepare('SELECT * FROM fitment_rows ORDER BY rowid ASC').all();
lines.push(`-- 5. Fitment Rows (${fitmentRows.length})`);
for (const r of fitmentRows) {
  lines.push(
    `INSERT INTO public.fitment_rows (id, brand, series, series_family, model, year_start, year_end, tractor_type, rops_profile, rops_width, rops_angle, canopy_product, mount_type, top_size, top_color_default, bracket_profile, kit_sku, kit_price, fitment_verified, status, verified_date, notes) VALUES (${sqlStr(
      r.id
    )}, ${sqlStr(r.brand)}, ${sqlStr(r.series)}, ${sqlStr(r.series_family)}, ${sqlStr(
      r.model
    )}, ${sqlNum(r.year_start, '2020')}, ${sqlStr(r.year_end)}, ${sqlStr(
      r.tractor_type
    )}, ${sqlStr(r.rops_profile)}, ${sqlStr(r.rops_width)}, ${sqlStr(r.rops_angle)}, ${sqlStr(
      r.canopy_product
    )}, ${sqlStr(r.mount_type)}, ${sqlStr(r.top_size)}, ${sqlStr(
      r.top_color_default
    )}, ${sqlStr(r.bracket_profile)}, ${sqlStr(r.kit_sku)}, ${sqlNum(
      r.kit_price,
      '0'
    )}, ${sqlStr(r.fitment_verified)}, ${sqlStr(r.status)}, ${sqlStr(
      r.verified_date
    )}, ${sqlStr(r.notes)}) ON CONFLICT (id) DO UPDATE SET kit_sku = EXCLUDED.kit_sku, kit_price = EXCLUDED.kit_price, fitment_verified = EXCLUDED.fitment_verified, status = EXCLUDED.status;`
  );
}
lines.push('');

// 6. Series Pages
const seriesPages = db.prepare('SELECT * FROM series_pages ORDER BY slug ASC').all();
lines.push(`-- 6. Series Pages (${seriesPages.length})`);
for (const sp of seriesPages) {
  lines.push(
    `INSERT INTO public.series_pages (slug, brand, series, seo_title, meta_description, why_copy, does_not_fit, faqs_json, priority_tier) VALUES (${sqlStr(
      sp.slug
    )}, ${sqlStr(sp.brand)}, ${sqlStr(sp.series)}, ${sqlStr(sp.seo_title)}, ${sqlStr(
      sp.meta_description
    )}, ${sqlStr(sp.why_copy)}, ${sqlStr(sp.does_not_fit)}, ${sqlJsonb(
      sp.faqs_json,
      '[]'
    )}, ${sqlNum(sp.priority_tier, '2')}) ON CONFLICT (slug) DO UPDATE SET seo_title = EXCLUDED.seo_title, meta_description = EXCLUDED.meta_description, why_copy = EXCLUDED.why_copy, faqs_json = EXCLUDED.faqs_json;`
  );
}
lines.push('');

// 7. Model Pages
const modelPages = db.prepare('SELECT * FROM model_pages ORDER BY slug ASC').all();
lines.push(`-- 7. Model Pages (${modelPages.length})`);
for (const mp of modelPages) {
  lines.push(
    `INSERT INTO public.model_pages (slug, brand, model, hp, rops_label, seo_title, meta_description, hero_copy, specs_json, box_items_json, faqs_json) VALUES (${sqlStr(
      mp.slug
    )}, ${sqlStr(mp.brand)}, ${sqlStr(mp.model)}, ${sqlStr(mp.hp)}, ${sqlStr(
      mp.rops_label
    )}, ${sqlStr(mp.seo_title)}, ${sqlStr(mp.meta_description)}, ${sqlStr(
      mp.hero_copy
    )}, ${sqlJsonb(mp.specs_json, '[]')}, ${sqlJsonb(mp.box_items_json, '[]')}, ${sqlJsonb(
      mp.faqs_json,
      '[]'
    )}) ON CONFLICT (slug) DO UPDATE SET hero_copy = EXCLUDED.hero_copy, specs_json = EXCLUDED.specs_json, faqs_json = EXCLUDED.faqs_json;`
  );
}
lines.push('');

// 8. Products
const products = db.prepare('SELECT * FROM products ORDER BY sort_order ASC').all();
lines.push(`-- 8. Products (${products.length})`);
for (const p of products) {
  lines.push(
    `INSERT INTO public.products (id, slug, name, brand, category, sub_category, regular_price, sale_price, is_new, on_sale, featured_on_home, rating, image, gallery_json, alt, video_url, video_title, short_desc, description_tab, specs_json, weight, dimensions, colors_json, color_hex, accent_hex, tags_json, sort_order, sku, stock_status, lead_time_days, fitment_notes, included_items_json, install_notes, warranty_text, shipping_text) VALUES (${sqlStr(
      p.id
    )}, ${sqlStr(p.slug)}, ${sqlStr(p.name)}, ${sqlStr(p.brand)}, ${sqlStr(
      p.category
    )}, ${sqlStr(p.sub_category)}, ${sqlNum(p.regular_price)}, ${sqlNum(
      p.sale_price
    )}, ${sqlBool(p.is_new)}, ${sqlBool(p.on_sale)}, ${sqlBool(
      p.featured_on_home
    )}, ${sqlNum(p.rating, '5.0')}, ${sqlStr(p.image)}, ${sqlJsonb(
      p.gallery_json,
      '[]'
    )}, ${sqlStr(p.alt)}, ${sqlStr(p.video_url)}, ${sqlStr(p.video_title)}, ${sqlStr(
      p.short_desc
    )}, ${sqlStr(p.description_tab)}, ${sqlJsonb(p.specs_json, '[]')}, ${sqlStr(
      p.weight
    )}, ${sqlStr(p.dimensions)}, ${
      p.colors_json ? sqlJsonb(p.colors_json, 'null') : 'NULL'
    }, ${sqlStr(p.color_hex)}, ${sqlStr(p.accent_hex)}, ${sqlJsonb(
      p.tags_json,
      '[]'
    )}, ${sqlNum(p.sort_order, '0')}, ${sqlStr(p.sku || p.id.toUpperCase())}, ${sqlStr(
      p.stock_status || 'In Stock'
    )}, ${sqlNum(p.lead_time_days, '3')}, ${sqlStr(p.fitment_notes || '')}, ${sqlJsonb(
      p.included_items_json,
      '[]'
    )}, ${sqlStr(p.install_notes || '')}, ${sqlStr(p.warranty_text || '')}, ${sqlStr(
      p.shipping_text || ''
    )}) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, sale_price = EXCLUDED.sale_price, stock_status = EXCLUDED.stock_status, specs_json = EXCLUDED.specs_json, fitment_notes = EXCLUDED.fitment_notes, included_items_json = EXCLUDED.included_items_json, install_notes = EXCLUDED.install_notes, warranty_text = EXCLUDED.warranty_text, shipping_text = EXCLUDED.shipping_text;`
  );
}
lines.push('');

// 9. Site Settings
const settings = db.prepare('SELECT * FROM site_settings ORDER BY key ASC').all();
lines.push(`-- 9. Site Settings (${settings.length})`);
for (const s of settings) {
  lines.push(
    `INSERT INTO public.site_settings (key, value_json) VALUES (${sqlStr(
      s.key
    )}, ${sqlJsonb(s.value_json, '{}')}) ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json;`
  );
}
lines.push('');

// 10. Dealers
const dealers = db.prepare('SELECT * FROM dealers ORDER BY created_at ASC').all();
const defaultDealerPw = process.env.DEALER_PASSWORD || 'TractorDealer!2026';
lines.push(`-- 10. Dealers (${dealers.length})`);
for (const d of dealers) {
  // Ensure default seeded dealer uses Web-Crypto PBKDF2 hash compatible with Cloudflare Workers
  const exportHash =
    d.id === 'dealer-default' && !String(d.password_hash || '').startsWith('pbkdf2_sha256$')
      ? hashPassword(defaultDealerPw)
      : d.password_hash;
  lines.push(
    `INSERT INTO public.dealers (id, dealership_name, contact_name, email, phone, password_hash, discount_percent, payment_terms, status, created_at) VALUES (${sqlStr(
      d.id
    )}, ${sqlStr(d.dealership_name)}, ${sqlStr(d.contact_name)}, ${sqlStr(
      d.email
    )}, ${sqlStr(d.phone)}, ${sqlStr(exportHash)}, ${sqlNum(
      d.discount_percent,
      '20'
    )}, ${sqlStr(d.payment_terms)}, ${sqlStr(d.status)}, ${sqlStr(
      d.created_at
    )}::timestamptz) ON CONFLICT (id) DO UPDATE SET dealership_name = EXCLUDED.dealership_name, password_hash = EXCLUDED.password_hash, discount_percent = EXCLUDED.discount_percent, payment_terms = EXCLUDED.payment_terms, status = EXCLUDED.status;`
  );
}
lines.push('');

// 11. Dealer Locations
const dealerLocations = db
  .prepare('SELECT * FROM dealer_locations ORDER BY state ASC, city ASC, name ASC')
  .all();
lines.push(`-- 11. Dealer Locations (${dealerLocations.length})`);
for (const loc of dealerLocations) {
  lines.push(
    `INSERT INTO public.dealer_locations (id, name, state, city, zip, address, phone, brands_carried, active, created_at) VALUES (${sqlStr(
      loc.id
    )}, ${sqlStr(loc.name)}, ${sqlStr(loc.state)}, ${sqlStr(loc.city)}, ${sqlStr(
      loc.zip
    )}, ${sqlStr(loc.address)}, ${sqlStr(loc.phone)}, ${sqlStr(
      loc.brands_carried
    )}, ${sqlBool(loc.active)}, ${sqlStr(
      loc.created_at
    )}::timestamptz) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, state = EXCLUDED.state, city = EXCLUDED.city, zip = EXCLUDED.zip, address = EXCLUDED.address, phone = EXCLUDED.phone, brands_carried = EXCLUDED.brands_carried, active = EXCLUDED.active;`
  );
}
lines.push('');
lines.push('COMMIT;');
lines.push('');

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, lines.join('\n'), 'utf8');

console.log(
  JSON.stringify(
    {
      ok: true,
      outPath: OUT_PATH,
      counts: {
        brands: brands.length,
        categories: categories.length,
        components: components.length,
        kits: kits.length,
        fitment_rows: fitmentRows.length,
        series_pages: seriesPages.length,
        model_pages: modelPages.length,
        products: products.length,
        site_settings: settings.length,
        dealers: dealers.length,
      },
    },
    null,
    2
  )
);
