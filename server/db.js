import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  SEED_CATEGORIES,
  STATIC_DEFAULTS,
  buildProductTags,
  buildSeedModelPages,
  buildSeedSeriesPages,
} from './seedData.js';
import { hashPassword } from './auth.js';
import { slugify } from '../src/data/fitmentDatabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.join(__dirname, 'data');
export const UPLOADS_DIR = path.join(__dirname, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'tractorcanopz.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS brands (
      name TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      accent_hex TEXT NOT NULL DEFAULT '#29512F',
      default_color TEXT NOT NULL DEFAULT 'Black',
      tagline TEXT NOT NULL DEFAULT '',
      show_in_nav INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      group_name TEXT NOT NULL DEFAULT 'Accessories',
      tag_pattern TEXT NOT NULL DEFAULT '',
      show_in_nav INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS components (
      component_id TEXT PRIMARY KEY,
      component_type TEXT NOT NULL,
      size TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT '',
      color_hex TEXT NOT NULL DEFAULT '',
      profile TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      dimensions TEXT NOT NULL DEFAULT '',
      weight_lbs REAL DEFAULT 0,
      price REAL DEFAULT 0,
      wholesale_price REAL DEFAULT 0,
      in_stock INTEGER NOT NULL DEFAULT 1,
      lead_time_days INTEGER NOT NULL DEFAULT 3,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS kits (
      sku TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      plain_description TEXT NOT NULL,
      top_label TEXT NOT NULL,
      bracket_label TEXT NOT NULL,
      image TEXT NOT NULL,
      bracket_image TEXT NOT NULL,
      weight TEXT NOT NULL DEFAULT '60 lbs',
      dimensions TEXT NOT NULL DEFAULT '60 × 45 × 3 in',
      price REAL NOT NULL DEFAULT 0,
      lead_time_days INTEGER NOT NULL DEFAULT 3,
      catalog_product_id TEXT
    );

    CREATE TABLE IF NOT EXISTS fitment_rows (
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
      kit_price REAL NOT NULL DEFAULT 0,
      fitment_verified TEXT NOT NULL DEFAULT 'No',
      status TEXT NOT NULL DEFAULT 'Active',
      verified_date TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_fitment_brand ON fitment_rows(brand);
    CREATE INDEX IF NOT EXISTS idx_fitment_series ON fitment_rows(brand, series);
    CREATE INDEX IF NOT EXISTS idx_fitment_model ON fitment_rows(model);

    CREATE TABLE IF NOT EXISTS series_pages (
      slug TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      series TEXT NOT NULL,
      seo_title TEXT NOT NULL,
      meta_description TEXT NOT NULL,
      why_copy TEXT NOT NULL,
      does_not_fit TEXT NOT NULL,
      faqs_json TEXT NOT NULL,
      priority_tier INTEGER NOT NULL DEFAULT 2
    );

    CREATE TABLE IF NOT EXISTS model_pages (
      slug TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      hp TEXT NOT NULL DEFAULT '',
      rops_label TEXT NOT NULL DEFAULT '',
      seo_title TEXT NOT NULL,
      meta_description TEXT NOT NULL,
      hero_copy TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      box_items_json TEXT NOT NULL,
      faqs_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      sub_category TEXT NOT NULL DEFAULT '',
      regular_price REAL,
      sale_price REAL,
      is_new INTEGER NOT NULL DEFAULT 0,
      on_sale INTEGER NOT NULL DEFAULT 0,
      featured_on_home INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 5.0,
      image TEXT NOT NULL,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      alt TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      video_title TEXT NOT NULL DEFAULT '',
      short_desc TEXT NOT NULL DEFAULT '',
      description_tab TEXT NOT NULL DEFAULT '',
      specs_json TEXT NOT NULL DEFAULT '[]',
      weight TEXT,
      dimensions TEXT,
      colors_json TEXT,
      color_hex TEXT NOT NULL DEFAULT '#DF5A16',
      accent_hex TEXT NOT NULL DEFAULT '#292929',
      tags_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      sku TEXT NOT NULL DEFAULT '',
      stock_status TEXT NOT NULL DEFAULT 'In Stock',
      lead_time_days INTEGER NOT NULL DEFAULT 3,
      fitment_notes TEXT NOT NULL DEFAULT '',
      included_items_json TEXT NOT NULL DEFAULT '[]',
      install_notes TEXT NOT NULL DEFAULT '',
      warranty_text TEXT NOT NULL DEFAULT '',
      shipping_text TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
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
      photos_json TEXT NOT NULL DEFAULT '[]',
      payload_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      order_id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      shipping_address_json TEXT NOT NULL,
      order_note TEXT NOT NULL DEFAULT '',
      subtotal REAL NOT NULL,
      shipping REAL NOT NULL,
      tax REAL NOT NULL,
      total REAL NOT NULL,
      items_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_name TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dealers (
      id TEXT PRIMARY KEY,
      dealership_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      discount_percent REAL NOT NULL DEFAULT 20,
      payment_terms TEXT NOT NULL DEFAULT 'NET-30',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dealer_locations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      zip TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      brands_carried TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_dealer_locations_state_zip ON dealer_locations(state, zip);
  `);

  // Safe idempotent column migrations for existing tractorcanopz.db files
  const productCols = new Set(
    db.prepare('PRAGMA table_info(products)').all().map((c) => c.name)
  );
  const migrations = [
    ['sku', "TEXT NOT NULL DEFAULT ''"],
    ['stock_status', "TEXT NOT NULL DEFAULT 'In Stock'"],
    ['lead_time_days', 'INTEGER NOT NULL DEFAULT 3'],
    ['fitment_notes', "TEXT NOT NULL DEFAULT ''"],
    ['included_items_json', "TEXT NOT NULL DEFAULT '[]'"],
    ['install_notes', "TEXT NOT NULL DEFAULT ''"],
    ['warranty_text', "TEXT NOT NULL DEFAULT ''"],
    ['shipping_text', "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, def] of migrations) {
    if (!productCols.has(col)) {
      db.exec(`ALTER TABLE products ADD COLUMN ${col} ${def};`);
    }
  }

  const brandCols = new Set(
    db.prepare('PRAGMA table_info(brands)').all().map((c) => c.name)
  );
  if (!brandCols.has('logo_url')) {
    db.exec("ALTER TABLE brands ADD COLUMN logo_url TEXT NOT NULL DEFAULT '';");
  }
}

export function seedDatabase({ force = false } = {}) {
  // Always ensure at least one default partner dealer account exists
  const dealerCount = db.prepare('SELECT COUNT(*) AS cnt FROM dealers').get().cnt;
  if (dealerCount === 0) {
    const defaultEmail = (process.env.DEALER_EMAIL || 'dealer@tractorcanopz.com').trim().toLowerCase();
    const defaultPw = process.env.DEALER_PASSWORD || 'TractorDealer!2026';
    const defaultName = process.env.DEALER_NAME || 'Sample Partner Dealership';
    const defaultDiscount = Number(process.env.DEALER_DISCOUNT || 20);
    db.prepare(`
      INSERT INTO dealers (
        id, dealership_name, contact_name, email, phone,
        password_hash, discount_percent, payment_terms, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'dealer-default',
      defaultName,
      'Partner Buyer',
      defaultEmail,
      '(470) 839-5919',
      hashPassword(defaultPw),
      defaultDiscount,
      'NET-30',
      'active',
      new Date().toISOString()
    );
  }

  // Always ensure authorized dealer locator entries exist when table is empty
  const locCount = db.prepare('SELECT COUNT(*) AS cnt FROM dealer_locations').get().cnt;
  if (locCount === 0 || force) {
    if (force) {
      db.exec('DELETE FROM dealer_locations;');
    }
    const insertLocation = db.prepare(`
      INSERT OR REPLACE INTO dealer_locations (
        id, name, state, city, zip, address, phone, brands_carried, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const nowIso = new Date().toISOString();
    (STATIC_DEFAULTS.DEALER_LOCATIONS || []).forEach((loc) => {
      insertLocation.run(
        loc.id,
        loc.name,
        loc.state || '',
        loc.city || '',
        loc.zip || '',
        loc.address || '',
        loc.phone || '',
        loc.brandsCarried || '',
        loc.active === false ? 0 : 1,
        nowIso
      );
    });
  }

  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM brands').get();
  if (!force && countRow.cnt > 0) {
    return false;
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    if (force) {
      db.exec(`
        DELETE FROM brands;
        DELETE FROM categories;
        DELETE FROM components;
        DELETE FROM kits;
        DELETE FROM fitment_rows;
        DELETE FROM series_pages;
        DELETE FROM model_pages;
        DELETE FROM products;
        DELETE FROM site_settings;
      `);
    }

    const insertBrand = db.prepare(`
      INSERT OR REPLACE INTO brands (name, slug, accent_hex, default_color, tagline, show_in_nav, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    STATIC_DEFAULTS.BRAND_ORDER.forEach((brandName, idx) => {
      const b = STATIC_DEFAULTS.BRAND_CONFIG[brandName];
      if (!b) return;
      insertBrand.run(
        b.name,
        b.slug,
        b.accentHex,
        b.defaultColor,
        b.tagline,
        b.showInNav === false ? 0 : 1,
        idx
      );
    });

    const insertCat = db.prepare(`
      INSERT OR REPLACE INTO categories (id, name, slug, group_name, tag_pattern, show_in_nav, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    SEED_CATEGORIES.forEach((c, idx) => {
      insertCat.run(
        c.id,
        c.name,
        c.slug,
        c.group,
        c.tagPattern || '',
        c.showInNav === false ? 0 : 1,
        idx
      );
    });

    const insertComponent = db.prepare(`
      INSERT OR REPLACE INTO components (
        component_id, component_type, size, color, color_hex, profile, description,
        dimensions, weight_lbs, price, wholesale_price, in_stock, lead_time_days, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    STATIC_DEFAULTS.COMPONENTS_CATALOG.forEach((comp) => {
      insertComponent.run(
        comp.component_id,
        comp.component_type,
        comp.size || '',
        comp.color || '',
        comp.color_hex || '',
        comp.profile || '',
        comp.description || '',
        comp.dimensions || '',
        Number(comp.weight_lbs || 0),
        Number(comp.price || 0),
        Number(comp.wholesale_price || 0),
        comp.in_stock ? 1 : 0,
        Number(comp.lead_time_days || 3),
        comp.notes || ''
      );
    });

    const insertKit = db.prepare(`
      INSERT OR REPLACE INTO kits (
        sku, title, plain_description, top_label, bracket_label, image, bracket_image,
        weight, dimensions, price, lead_time_days, catalog_product_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    Object.values(STATIC_DEFAULTS.KIT_METADATA).forEach((k) => {
      insertKit.run(
        k.sku,
        k.title,
        k.plainDescription,
        k.topLabel,
        k.bracketLabel,
        k.image,
        k.bracketImage,
        k.weight || '60 lbs',
        k.dimensions || '60 × 45 × 3 in',
        Number(k.price || 0),
        Number(k.leadTimeDays || 3),
        k.catalogProductId || null
      );
    });

    const insertFit = db.prepare(`
      INSERT OR REPLACE INTO fitment_rows (
        id, brand, series, series_family, model, year_start, year_end, tractor_type,
        rops_profile, rops_width, rops_angle, canopy_product, mount_type, top_size,
        top_color_default, bracket_profile, kit_sku, kit_price, fitment_verified,
        status, verified_date, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    STATIC_DEFAULTS.FITMENT_ROWS.forEach((r) => {
      insertFit.run(
        r.id,
        r.brand,
        r.series,
        r.series_family || '',
        r.model,
        Number(r.year_start),
        String(r.year_end),
        r.tractor_type || 'Compact',
        r.rops_profile || '[VERIFY]',
        r.rops_width || '[VERIFY]',
        r.rops_angle || 'Standard',
        r.canopy_product || '',
        r.mount_type || 'Side Mount',
        r.top_size || 'Large',
        r.top_color_default || 'Orange',
        r.bracket_profile || 'Standard ROPS',
        r.kit_sku || '',
        Number(r.kit_price || 0),
        r.fitment_verified || 'No',
        r.status || 'Active',
        r.verified_date || '',
        r.notes || ''
      );
    });

    const insertSeries = db.prepare(`
      INSERT OR REPLACE INTO series_pages (
        slug, brand, series, seo_title, meta_description, why_copy, does_not_fit, faqs_json, priority_tier
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    buildSeedSeriesPages().forEach((sp) => {
      insertSeries.run(
        sp.slug,
        sp.brand,
        sp.series,
        sp.seoTitle,
        sp.metaDescription,
        sp.whyCopy,
        sp.doesNotFit,
        JSON.stringify(sp.faqs),
        sp.priorityTier
      );
    });

    const insertModel = db.prepare(`
      INSERT OR REPLACE INTO model_pages (
        slug, brand, model, hp, rops_label, seo_title, meta_description, hero_copy, specs_json, box_items_json, faqs_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    buildSeedModelPages().forEach((mp) => {
      insertModel.run(
        mp.slug,
        mp.brand,
        mp.model,
        mp.hp,
        mp.ropsLabel,
        mp.seoTitle,
        mp.metaDescription,
        mp.heroCopy,
        JSON.stringify(mp.specs),
        JSON.stringify(mp.boxItems),
        JSON.stringify(mp.faqs)
      );
    });

    const insertProduct = db.prepare(`
      INSERT OR REPLACE INTO products (
        id, slug, name, brand, category, sub_category, regular_price, sale_price,
        is_new, on_sale, featured_on_home, rating, image, gallery_json, alt,
        video_url, video_title, short_desc, description_tab, specs_json,
        weight, dimensions, colors_json, color_hex, accent_hex, tags_json, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    STATIC_DEFAULTS.PRODUCTS.forEach((p, idx) => {
      insertProduct.run(
        p.id,
        p.slug || slugify(p.name),
        p.name,
        p.brand,
        p.category,
        p.subCategory || '',
        p.regularPrice,
        p.salePrice,
        p.isNew ? 1 : 0,
        p.onSale ? 1 : 0,
        p.featuredOnHome ? 1 : 0,
        Number(p.rating || 5.0),
        p.image,
        JSON.stringify(p.gallery || [p.image]),
        p.alt || p.name,
        p.videoUrl || '',
        p.videoTitle || '',
        p.shortDesc || '',
        p.descriptionTab || '',
        JSON.stringify(p.specs || []),
        p.weight || null,
        p.dimensions || null,
        p.colors ? JSON.stringify(p.colors) : null,
        p.colorHex || '#DF5A16',
        p.accentHex || '#292929',
        JSON.stringify(buildProductTags(p)),
        idx
      );
    });

    const insertSetting = db.prepare(
      'INSERT OR REPLACE INTO site_settings (key, value_json) VALUES (?, ?)'
    );
    insertSetting.run('companyInfo', JSON.stringify(STATIC_DEFAULTS.COMPANY_INFO));
    insertSetting.run('heroSlides', JSON.stringify(STATIC_DEFAULTS.HERO_SLIDES));
    insertSetting.run('aboutParagraphs', JSON.stringify(STATIC_DEFAULTS.ABOUT_PARAGRAPHS));
    insertSetting.run('testimonials', JSON.stringify(STATIC_DEFAULTS.TESTIMONIALS));
    insertSetting.run('faqGroups', JSON.stringify(STATIC_DEFAULTS.FAQ_GROUPS));
    insertSetting.run('installationGuides', JSON.stringify(STATIC_DEFAULTS.INSTALLATION_GUIDES));
    insertSetting.run('termsSections', JSON.stringify(STATIC_DEFAULTS.TERMS_SECTIONS));

    db.exec('COMMIT;');
    return true;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

function parseJsonSafe(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

export function getSetting(key, fallback) {
  const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(key);
  return row ? parseJsonSafe(row.value_json, fallback) : fallback;
}

export function setSetting(key, value) {
  db.prepare('INSERT OR REPLACE INTO site_settings (key, value_json) VALUES (?, ?)').run(
    key,
    JSON.stringify(value)
  );
}

export function getStorefrontSnapshot() {
  const brandRows = db.prepare('SELECT * FROM brands ORDER BY sort_order ASC, name ASC').all();
  const brands = {};
  const brandOrder = [];
  brandRows.forEach((b) => {
    brands[b.name] = {
      name: b.name,
      slug: b.slug,
      accentHex: b.accent_hex,
      defaultColor: b.default_color,
      tagline: b.tagline,
      logoUrl: b.logo_url || '',
      showInNav: Boolean(b.show_in_nav),
    };
    brandOrder.push(b.name);
  });

  const categories = db
    .prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC')
    .all()
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      group: c.group_name,
      tagPattern: c.tag_pattern,
      showInNav: Boolean(c.show_in_nav),
    }));

  const products = db
    .prepare('SELECT * FROM products ORDER BY sort_order ASC, name ASC')
    .all()
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      category: p.category,
      subCategory: p.sub_category,
      regularPrice: p.regular_price,
      salePrice: p.sale_price,
      isNew: Boolean(p.is_new),
      onSale: Boolean(p.on_sale),
      featuredOnHome: Boolean(p.featured_on_home),
      rating: p.rating,
      image: p.image,
      gallery: parseJsonSafe(p.gallery_json, [p.image]),
      alt: p.alt,
      videoUrl: p.video_url,
      videoTitle: p.video_title,
      shortDesc: p.short_desc,
      descriptionTab: p.description_tab,
      specs: parseJsonSafe(p.specs_json, []),
      weight: p.weight,
      dimensions: p.dimensions,
      colors: p.colors_json ? parseJsonSafe(p.colors_json, undefined) : undefined,
      colorHex: p.color_hex,
      accentHex: p.accent_hex,
      tags: parseJsonSafe(p.tags_json, []),
      sku: p.sku || p.id.toUpperCase(),
      stockStatus: p.stock_status || 'In Stock',
      leadTimeDays: Number(p.lead_time_days || 3),
      fitmentNotes: p.fitment_notes || '',
      includedItems: parseJsonSafe(p.included_items_json, []),
      installNotes: p.install_notes || '',
      warrantyText: p.warranty_text || '',
      shippingText: p.shipping_text || '',
    }));

  const kitMetadata = {};
  db.prepare('SELECT * FROM kits ORDER BY sku ASC')
    .all()
    .forEach((k) => {
      kitMetadata[k.sku] = {
        sku: k.sku,
        title: k.title,
        plainDescription: k.plain_description,
        topLabel: k.top_label,
        bracketLabel: k.bracket_label,
        image: k.image,
        bracketImage: k.bracket_image,
        weight: k.weight,
        dimensions: k.dimensions,
        price: k.price,
        leadTimeDays: k.lead_time_days,
        catalogProductId: k.catalog_product_id,
      };
    });

  const components = db
    .prepare('SELECT * FROM components ORDER BY component_type DESC, component_id ASC')
    .all()
    .map((c) => ({
      ...c,
      in_stock: Boolean(c.in_stock),
    }));

  const fitmentRows = db.prepare('SELECT * FROM fitment_rows ORDER BY rowid ASC').all();

  const seriesPages = db
    .prepare('SELECT * FROM series_pages ORDER BY priority_tier ASC, brand ASC, series ASC')
    .all()
    .map((sp) => ({
      slug: sp.slug,
      brand: sp.brand,
      series: sp.series,
      seoTitle: sp.seo_title,
      metaDescription: sp.meta_description,
      whyCopy: sp.why_copy,
      doesNotFit: sp.does_not_fit,
      faqs: parseJsonSafe(sp.faqs_json, []),
      priorityTier: sp.priority_tier,
    }));

  const modelPages = db
    .prepare('SELECT * FROM model_pages ORDER BY brand ASC, model ASC')
    .all()
    .map((mp) => ({
      slug: mp.slug,
      brand: mp.brand,
      model: mp.model,
      hp: mp.hp,
      ropsLabel: mp.rops_label,
      seoTitle: mp.seo_title,
      metaDescription: mp.meta_description,
      heroCopy: mp.hero_copy,
      specs: parseJsonSafe(mp.specs_json, []),
      boxItems: parseJsonSafe(mp.box_items_json, []),
      faqs: parseJsonSafe(mp.faqs_json, []),
    }));

  const dealerLocations = db
    .prepare(
      'SELECT id, name, state, city, zip, address, phone, brands_carried AS brandsCarried, active, created_at AS createdAt FROM dealer_locations WHERE active = 1 ORDER BY state ASC, city ASC, name ASC'
    )
    .all()
    .map((loc) => ({
      ...loc,
      active: Boolean(loc.active),
    }));

  return {
    companyInfo: {
      ...STATIC_DEFAULTS.COMPANY_INFO,
      ...(getSetting('companyInfo', {}) || {}),
    },
    heroSlides: getSetting('heroSlides', STATIC_DEFAULTS.HERO_SLIDES),
    aboutParagraphs: getSetting('aboutParagraphs', STATIC_DEFAULTS.ABOUT_PARAGRAPHS),
    testimonials: getSetting('testimonials', STATIC_DEFAULTS.TESTIMONIALS),
    faqGroups: getSetting('faqGroups', STATIC_DEFAULTS.FAQ_GROUPS),
    installationGuides: getSetting('installationGuides', STATIC_DEFAULTS.INSTALLATION_GUIDES),
    termsSections: getSetting('termsSections', STATIC_DEFAULTS.TERMS_SECTIONS),
    brands,
    brandOrder,
    categories,
    products,
    fitmentRows,
    kitMetadata,
    components,
    seriesPages,
    modelPages,
    dealerLocations,
  };
}
