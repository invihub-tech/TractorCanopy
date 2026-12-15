import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  UPLOADS_DIR,
  db,
  getSetting,
  getStorefrontSnapshot,
  initSchema,
  seedDatabase,
  setSetting,
} from './db.js';
import {
  hashPassword,
  loadEnvIfPresent,
  requireAdmin,
  requireDealer,
  signToken,
  verifyAdminCredentials,
  verifyPassword,
} from './auth.js';
import { buildProductTags, STATIC_DEFAULTS } from './seedData.js';
import { rowMatchesYear, slugify } from '../src/data/fitmentDatabase.js';

loadEnvIfPresent();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT || 5000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.heic': 'image/heic',
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  });
  res.end(payload);
}

function readBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function saveBase64Upload(dataUrl, fallbackName = 'upload.jpg') {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const base64Data = match[2];
  const extMap = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/heic': '.heic',
  };
  const ext = extMap[mime] || path.extname(fallbackName) || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const target = path.join(UPLOADS_DIR, safeName);
  fs.writeFileSync(target, Buffer.from(base64Data, 'base64'));
  return `/uploads/${safeName}`;
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime });
  fs.createReadStream(filePath).pipe(res);
}

export function createRequestHandler({ serveDist = true } = {}) {
  initSchema();
  seedDatabase();

  return async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      });
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    try {
      // --- PUBLIC API ---
      if (req.method === 'GET' && pathname === '/api/health') {
        const counts = {
          brands: db.prepare('SELECT COUNT(*) AS c FROM brands').get().c,
          categories: db.prepare('SELECT COUNT(*) AS c FROM categories').get().c,
          products: db.prepare('SELECT COUNT(*) AS c FROM products').get().c,
          fitmentRows: db.prepare('SELECT COUNT(*) AS c FROM fitment_rows').get().c,
          seriesPages: db.prepare('SELECT COUNT(*) AS c FROM series_pages').get().c,
          modelPages: db.prepare('SELECT COUNT(*) AS c FROM model_pages').get().c,
          orders: db.prepare('SELECT COUNT(*) AS c FROM orders').get().c,
          submissions: db.prepare('SELECT COUNT(*) AS c FROM submissions').get().c,
        };
        return sendJson(res, 200, { ok: true, db: 'sqlite', counts });
      }

      if (req.method === 'GET' && pathname === '/api/storefront') {
        return sendJson(res, 200, getStorefrontSnapshot());
      }

      if (req.method === 'GET' && pathname === '/api/fitment') {
        const brand = parsedUrl.searchParams.get('brand');
        const series = parsedUrl.searchParams.get('series');
        const year = parsedUrl.searchParams.get('year');
        const model = parsedUrl.searchParams.get('model');
        const verified = parsedUrl.searchParams.get('verified');

        let rows = db.prepare('SELECT * FROM fitment_rows ORDER BY rowid ASC').all();
        if (brand) rows = rows.filter((r) => r.brand.toLowerCase() === brand.toLowerCase());
        if (series) rows = rows.filter((r) => r.series.toLowerCase() === series.toLowerCase());
        if (model) rows = rows.filter((r) => r.model.toLowerCase().includes(model.toLowerCase()));
        if (verified) rows = rows.filter((r) => r.fitment_verified === verified);
        if (year) rows = rows.filter((r) => rowMatchesYear(r, year));
        return sendJson(res, 200, { count: rows.length, rows });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/series/')) {
        const slug = pathname.replace('/api/series/', '');
        const sp = db.prepare('SELECT * FROM series_pages WHERE slug = ?').get(slug);
        if (!sp) return sendJson(res, 404, { error: 'Series page not found' });
        const rows = db
          .prepare('SELECT * FROM fitment_rows WHERE brand = ? AND series = ?')
          .all(sp.brand, sp.series);
        return sendJson(res, 200, {
          ...sp,
          faqs: JSON.parse(sp.faqs_json || '[]'),
          models: rows,
        });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/models/')) {
        const slug = pathname.replace('/api/models/', '');
        const mp = db.prepare('SELECT * FROM model_pages WHERE slug = ?').get(slug);
        if (!mp) return sendJson(res, 404, { error: 'Model page not found' });
        return sendJson(res, 200, {
          ...mp,
          specs: JSON.parse(mp.specs_json || '[]'),
          boxItems: JSON.parse(mp.box_items_json || '[]'),
          faqs: JSON.parse(mp.faqs_json || '[]'),
        });
      }

      if (req.method === 'POST' && pathname === '/api/fitment/verify') {
        const body = await readBody(req);
        if (!body.name || !body.email) {
          return sendJson(res, 400, { error: 'Name and email are required.' });
        }

        const savedPhotos = [];
        if (Array.isArray(body.photos)) {
          for (const item of body.photos.slice(0, 3)) {
            if (typeof item === 'object' && item?.dataUrl) {
              const savedUrl = saveBase64Upload(item.dataUrl, item.name);
              if (savedUrl) savedPhotos.push({ name: item.name || 'rops.jpg', url: savedUrl });
            } else if (typeof item === 'string') {
              savedPhotos.push({ name: item, url: null });
            }
          }
        }

        const id = `sub-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
        const createdAt = new Date().toISOString();
        db.prepare(`
          INSERT INTO submissions (
            id, type, name, email, phone, brand, model, year, serial_number,
            notes, photos_json, payload_json, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          id,
          'fitment_verification',
          String(body.name),
          String(body.email),
          String(body.phone || ''),
          String(body.brand || ''),
          String(body.model || ''),
          String(body.year || ''),
          String(body.serialNumber || ''),
          String(body.notes || ''),
          JSON.stringify(savedPhotos),
          JSON.stringify({ ...body, photos: savedPhotos }),
          'new',
          createdAt
        );
        return sendJson(res, 201, { ok: true, id, photos: savedPhotos, createdAt });
      }

      if (req.method === 'POST' && pathname === '/api/submissions') {
        const body = await readBody(req);
        const id = `sub-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
        const createdAt = new Date().toISOString();
        db.prepare(`
          INSERT INTO submissions (
            id, type, name, email, phone, brand, model, year, serial_number,
            notes, photos_json, payload_json, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          id,
          String(body.type || 'enquiry'),
          String(body.name || body.contactName || body.dealership || ''),
          String(body.email || ''),
          String(body.phone || ''),
          String(body.brand || ''),
          String(body.model || ''),
          String(body.year || ''),
          String(body.serialNumber || ''),
          String(body.message || body.notes || ''),
          '[]',
          JSON.stringify(body),
          'new',
          createdAt
        );
        return sendJson(res, 201, { ok: true, id, createdAt });
      }

      if (req.method === 'POST' && pathname === '/api/orders') {
        const body = await readBody(req);
        if (!body.email || !body.firstName || !body.address || !Array.isArray(body.items) || body.items.length === 0) {
          return sendJson(res, 400, { error: 'Missing required customer or cart items.' });
        }
        const subtotal = body.items.reduce(
          (sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 1),
          0
        );
        const shipping = 100.0;
        const tax = Number((subtotal * 0.06).toFixed(2));
        const total = Number((subtotal + shipping + tax).toFixed(2));
        const orderId = `TC-${Math.floor(100000 + Math.random() * 900000)}`;
        const createdAt = new Date().toISOString();

        db.prepare(`
          INSERT INTO orders (
            order_id, customer_name, email, phone, shipping_address_json,
            order_note, subtotal, shipping, tax, total, items_json, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          orderId,
          `${body.firstName} ${body.lastName || ''}`.trim(),
          String(body.email),
          String(body.phone || ''),
          JSON.stringify({
            address: body.address,
            city: body.city || '',
            state: body.state || 'Georgia',
            zip: body.zip || '',
          }),
          String(body.orderNote || ''),
          subtotal,
          shipping,
          tax,
          total,
          JSON.stringify(body.items),
          'confirmed',
          createdAt
        );
        return sendJson(res, 201, {
          ok: true,
          orderId,
          subtotal,
          shipping,
          tax,
          total,
          createdAt,
        });
      }

      if (req.method === 'POST' && pathname === '/api/analytics') {
        const body = await readBody(req);
        if (!body.eventName) return sendJson(res, 400, { error: 'eventName required' });
        db.prepare(
          'INSERT INTO analytics_events (event_name, payload_json, created_at) VALUES (?, ?, ?)'
        ).run(
          String(body.eventName),
          JSON.stringify(body.payload || {}),
          new Date().toISOString()
        );
        return sendJson(res, 201, { ok: true });
      }

      // --- AUTH ---
      if (req.method === 'POST' && pathname === '/api/auth/login') {
        const body = await readBody(req);
        const check = verifyAdminCredentials(body.email, body.password);
        if (!check.ok) {
          return sendJson(res, 401, { ok: false, error: check.error });
        }
        const token = signToken(check.user);
        return sendJson(res, 200, { ok: true, token, user: check.user });
      }

      if (req.method === 'GET' && pathname === '/api/auth/me') {
        const auth = requireAdmin(req);
        if (!auth.ok) return sendJson(res, 401, { ok: false, error: auth.error });
        return sendJson(res, 200, { ok: true, user: auth.session });
      }

      // --- DEALER AUTH & PORTAL ---
      if (req.method === 'POST' && pathname === '/api/dealer/register') {
        const body = await readBody(req);
        const dealershipName = String(body.dealershipName || '').trim();
        const contactName = String(body.contactName || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '').trim();
        const password = String(body.password || '');

        if (!dealershipName || !contactName || !email || password.length < 6) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Dealership name, contact name, email, and password (6+ chars) are required.',
          });
        }

        const existing = db.prepare('SELECT id FROM dealers WHERE email = ?').get(email);
        if (existing) {
          return sendJson(res, 409, {
            ok: false,
            error: 'A dealer account with that email already exists.',
          });
        }

        const id = `dlr-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
        const createdAt = new Date().toISOString();
        db.prepare(`
          INSERT INTO dealers (
            id, dealership_name, contact_name, email, phone,
            password_hash, discount_percent, payment_terms, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          id,
          dealershipName,
          contactName,
          email,
          phone,
          hashPassword(password),
          20,
          'NET-30',
          'pending',
          createdAt
        );
        return sendJson(res, 201, {
          ok: true,
          status: 'pending',
          message: 'Dealer account registered! An administrator will activate your wholesale pricing shortly.',
        });
      }

      if (req.method === 'POST' && pathname === '/api/dealer/login') {
        const body = await readBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const dealer = db.prepare('SELECT * FROM dealers WHERE email = ?').get(email);

        if (!dealer || !verifyPassword(password, dealer.password_hash)) {
          return sendJson(res, 401, { ok: false, error: 'Invalid dealer email or password.' });
        }
        if (dealer.status !== 'active') {
          return sendJson(res, 403, {
            ok: false,
            error:
              dealer.status === 'pending'
                ? 'Your dealer account is pending admin activation.'
                : 'Your dealer account is currently suspended.',
          });
        }

        const dealerProfile = {
          id: dealer.id,
          dealershipName: dealer.dealership_name,
          contactName: dealer.contact_name,
          email: dealer.email,
          phone: dealer.phone,
          discountPercent: Number(dealer.discount_percent || 20),
          paymentTerms: dealer.payment_terms || 'NET-30',
          status: dealer.status,
          role: 'dealer',
        };
        const token = signToken(dealerProfile);
        return sendJson(res, 200, { ok: true, token, dealer: dealerProfile });
      }

      if (req.method === 'GET' && pathname === '/api/dealer/me') {
        const auth = requireDealer(req);
        if (!auth.ok) return sendJson(res, 401, { ok: false, error: auth.error });
        const dealer = db
          .prepare('SELECT * FROM dealers WHERE id = ?')
          .get(auth.session.id);
        if (!dealer || dealer.status !== 'active') {
          return sendJson(res, 403, { ok: false, error: 'Dealer account unavailable.' });
        }
        return sendJson(res, 200, {
          ok: true,
          dealer: {
            id: dealer.id,
            dealershipName: dealer.dealership_name,
            contactName: dealer.contact_name,
            email: dealer.email,
            phone: dealer.phone,
            discountPercent: Number(dealer.discount_percent || 20),
            paymentTerms: dealer.payment_terms || 'NET-30',
            status: dealer.status,
            role: 'dealer',
          },
        });
      }

      if (req.method === 'GET' && pathname === '/api/dealer/orders') {
        const auth = requireDealer(req);
        if (!auth.ok) return sendJson(res, 401, { ok: false, error: auth.error });
        const orders = db
          .prepare('SELECT * FROM orders WHERE LOWER(email) = LOWER(?) ORDER BY created_at DESC LIMIT 100')
          .all(auth.session.email)
          .map((o) => ({
            ...o,
            shippingAddress: JSON.parse(o.shipping_address_json || '{}'),
            items: JSON.parse(o.items_json || '[]'),
          }));
        return sendJson(res, 200, { orders });
      }

      // --- PROTECTED ADMIN ENDPOINTS ---
      if (pathname.startsWith('/api/admin/')) {
        const auth = requireAdmin(req);
        if (!auth.ok) return sendJson(res, 401, { ok: false, error: auth.error });

        // Brands
        if (req.method === 'POST' && pathname === '/api/admin/brands') {
          const b = await readBody(req);
          const name = String(b.name || '').trim();
          if (!name) return sendJson(res, 400, { error: 'Brand name required' });
          const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM brands').get().m;
          db.prepare(`
            INSERT OR REPLACE INTO brands (name, slug, accent_hex, default_color, tagline, show_in_nav, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(
            name,
            slugify(name),
            b.accentHex || '#29512F',
            b.defaultColor || 'Black',
            b.tagline || `${name} Tractor & Equipment Canopies`,
            b.showInNav === false ? 0 : 1,
            maxOrder + 1
          );
          return sendJson(res, 201, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/brands/')) {
          const name = pathname.replace('/api/admin/brands/', '');
          const existing = db.prepare('SELECT * FROM brands WHERE name = ?').get(name);
          if (!existing) return sendJson(res, 404, { error: 'Brand not found' });
          const b = await readBody(req);
          db.prepare(`
            UPDATE brands SET accent_hex = ?, default_color = ?, tagline = ?, show_in_nav = ? WHERE name = ?
          `).run(
            b.accentHex ?? existing.accent_hex,
            b.defaultColor ?? existing.default_color,
            b.tagline ?? existing.tagline,
            b.showInNav === undefined ? existing.show_in_nav : b.showInNav ? 1 : 0,
            name
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/brands/')) {
          const name = pathname.replace('/api/admin/brands/', '');
          db.prepare('DELETE FROM brands WHERE name = ?').run(name);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Categories
        if (req.method === 'POST' && pathname === '/api/admin/categories') {
          const c = await readBody(req);
          const name = String(c.name || '').trim();
          if (!name) return sendJson(res, 400, { error: 'Category name required' });
          const id = c.id || `cat-${slugify(name)}-${Date.now().toString(36)}`;
          const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM categories').get().m;
          db.prepare(`
            INSERT INTO categories (id, name, slug, group_name, tag_pattern, show_in_nav, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(
            id,
            name,
            slugify(name),
            c.group || 'Accessories',
            c.tagPattern || `accessory-type:${slugify(name)}`,
            c.showInNav === false ? 0 : 1,
            maxOrder + 1
          );
          return sendJson(res, 201, { ok: true, id, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/categories/')) {
          const id = pathname.replace('/api/admin/categories/', '');
          const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Category not found' });
          const c = await readBody(req);
          const newName = c.name ? c.name.trim() : existing.name;
          db.prepare(`
            UPDATE categories SET name = ?, slug = ?, group_name = ?, show_in_nav = ? WHERE id = ?
          `).run(
            newName,
            slugify(newName),
            c.group ?? existing.group_name,
            c.showInNav === undefined ? existing.show_in_nav : c.showInNav ? 1 : 0,
            id
          );
          if (newName !== existing.name) {
            db.prepare('UPDATE products SET category = ? WHERE category = ?').run(newName, existing.name);
          }
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/categories/')) {
          const id = pathname.replace('/api/admin/categories/', '');
          db.prepare('DELETE FROM categories WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Products
        if (req.method === 'POST' && pathname === '/api/admin/products') {
          const p = await readBody(req);
          const name = String(p.name || '').trim();
          if (!name) return sendJson(res, 400, { error: 'Product name required' });
          let imagePath = p.image || '/assets/images/l-series.jpg';
          if (imagePath.startsWith('data:')) {
            imagePath = saveBase64Upload(imagePath, `${slugify(name)}.jpg`) || '/assets/images/l-series.jpg';
          }
          const id = p.id || `${slugify(name)}-${Date.now().toString(36)}`;
          const gallery = Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : [imagePath];
          const tags = Array.isArray(p.tags) ? p.tags : buildProductTags({ ...p, id });
          const minOrder = db.prepare('SELECT COALESCE(MIN(sort_order), 0) AS m FROM products').get().m;

          db.prepare(`
            INSERT INTO products (
              id, slug, name, brand, category, sub_category, regular_price, sale_price,
              is_new, on_sale, featured_on_home, rating, image, gallery_json, alt,
              video_url, video_title, short_desc, description_tab, specs_json,
              weight, dimensions, colors_json, color_hex, accent_hex, tags_json, sort_order,
              sku, stock_status, lead_time_days, fitment_notes, included_items_json,
              install_notes, warranty_text, shipping_text
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            id,
            slugify(name),
            name,
            p.brand || 'Kubota',
            p.category || 'Canopies',
            p.subCategory || 'COMPACT TRACTORS',
            p.regularPrice === '' || p.regularPrice === null ? null : Number(p.regularPrice),
            p.salePrice === '' || p.salePrice === null ? null : Number(p.salePrice),
            p.isNew ? 1 : 0,
            p.onSale ? 1 : 0,
            p.featuredOnHome ? 1 : 0,
            Number(p.rating || 5.0),
            imagePath,
            JSON.stringify(gallery),
            p.alt || name,
            p.videoUrl || '',
            p.videoTitle || '',
            p.shortDesc || '',
            p.descriptionTab || p.shortDesc || '',
            JSON.stringify(Array.isArray(p.specs) ? p.specs : []),
            p.weight || null,
            p.dimensions || null,
            p.colors ? JSON.stringify(p.colors) : null,
            p.colorHex || '#DF5A16',
            p.accentHex || '#292929',
            JSON.stringify(tags),
            minOrder - 1,
            p.sku ? String(p.sku).trim() : id.toUpperCase(),
            p.stockStatus || 'In Stock',
            Number(p.leadTimeDays || 3),
            p.fitmentNotes || '',
            JSON.stringify(Array.isArray(p.includedItems) ? p.includedItems : []),
            p.installNotes || '',
            p.warrantyText || '',
            p.shippingText || ''
          );
          return sendJson(res, 201, { ok: true, id, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/products/')) {
          const id = pathname.replace('/api/admin/products/', '');
          const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Product not found' });
          const p = await readBody(req);
          let imagePath = p.image ?? existing.image;
          if (typeof imagePath === 'string' && imagePath.startsWith('data:')) {
            imagePath = saveBase64Upload(imagePath, `${slugify(p.name || existing.name)}.jpg`) || existing.image;
          }
          const existingGallery = JSON.parse(existing.gallery_json || '[]');
          const nextGallery =
            p.gallery || (imagePath !== existing.image ? [imagePath, ...existingGallery.slice(1)] : existingGallery);
          const nextName = p.name ? p.name.trim() : existing.name;

          db.prepare(`
            UPDATE products SET
              slug = ?, name = ?, brand = ?, category = ?, sub_category = ?,
              regular_price = ?, sale_price = ?, is_new = ?, on_sale = ?,
              featured_on_home = ?, image = ?, gallery_json = ?, short_desc = ?,
              description_tab = ?, specs_json = ?, weight = ?, dimensions = ?,
              colors_json = ?, video_url = ?, video_title = ?,
              sku = ?, stock_status = ?, lead_time_days = ?, fitment_notes = ?,
              included_items_json = ?, install_notes = ?, warranty_text = ?, shipping_text = ?
            WHERE id = ?
          `).run(
            slugify(nextName),
            nextName,
            p.brand ?? existing.brand,
            p.category ?? existing.category,
            p.subCategory ?? existing.sub_category,
            p.regularPrice === undefined ? existing.regular_price : p.regularPrice === '' || p.regularPrice === null ? null : Number(p.regularPrice),
            p.salePrice === undefined ? existing.sale_price : p.salePrice === '' || p.salePrice === null ? null : Number(p.salePrice),
            p.isNew === undefined ? existing.is_new : p.isNew ? 1 : 0,
            p.onSale === undefined ? existing.on_sale : p.onSale ? 1 : 0,
            p.featuredOnHome === undefined ? existing.featured_on_home : p.featuredOnHome ? 1 : 0,
            imagePath,
            JSON.stringify(nextGallery),
            p.shortDesc ?? existing.short_desc,
            p.descriptionTab ?? p.shortDesc ?? existing.description_tab,
            p.specs ? JSON.stringify(p.specs) : existing.specs_json,
            p.weight === undefined ? existing.weight : p.weight,
            p.dimensions === undefined ? existing.dimensions : p.dimensions,
            p.colors === undefined ? existing.colors_json : p.colors ? JSON.stringify(p.colors) : null,
            p.videoUrl ?? existing.video_url,
            p.videoTitle ?? existing.video_title,
            p.sku === undefined ? existing.sku : String(p.sku || '').trim(),
            p.stockStatus ?? existing.stock_status,
            p.leadTimeDays === undefined ? existing.lead_time_days : Number(p.leadTimeDays || 3),
            p.fitmentNotes ?? existing.fitment_notes,
            p.includedItems === undefined ? existing.included_items_json : JSON.stringify(Array.isArray(p.includedItems) ? p.includedItems : []),
            p.installNotes ?? existing.install_notes,
            p.warrantyText ?? existing.warranty_text,
            p.shippingText ?? existing.shipping_text,
            id
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
          const id = pathname.replace('/api/admin/products/', '');
          db.prepare('DELETE FROM products WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Fitment rows
        if (req.method === 'POST' && pathname === '/api/admin/fitment') {
          const r = await readBody(req);
          if (!r.model) return sendJson(res, 400, { error: 'Model is required' });
          const id = r.id || `fit-${Date.now().toString(36)}`;
          db.prepare(`
            INSERT INTO fitment_rows (
              id, brand, series, series_family, model, year_start, year_end, tractor_type,
              rops_profile, rops_width, rops_angle, canopy_product, mount_type, top_size,
              top_color_default, bracket_profile, kit_sku, kit_price, fitment_verified,
              status, verified_date, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            id,
            r.brand || 'Kubota',
            r.series || 'Standard Series',
            r.series_family || '',
            String(r.model).trim(),
            Number(r.year_start || 2020),
            String(r.year_end || 'present'),
            r.tractor_type || 'Compact',
            r.rops_profile || '3x2 Rectangular',
            r.rops_width || '[VERIFY]',
            r.rops_angle || 'Standard',
            r.canopy_product || 'Side Mount - Large',
            r.mount_type || 'Side Mount',
            r.top_size || 'Large',
            r.top_color_default || 'Orange',
            r.bracket_profile || 'Standard ROPS',
            r.kit_sku || 'KIT-TM-LRG-ORG-STD',
            Number(r.kit_price || 0),
            r.fitment_verified || 'No',
            r.status || 'Active',
            r.fitment_verified === 'Yes' ? new Date().toISOString().slice(0, 10) : '',
            r.notes || ''
          );
          return sendJson(res, 201, { ok: true, id, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/fitment/')) {
          const id = pathname.replace('/api/admin/fitment/', '');
          const existing = db.prepare('SELECT * FROM fitment_rows WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Fitment row not found' });
          const r = await readBody(req);
          const verified = r.fitment_verified ?? existing.fitment_verified;
          db.prepare(`
            UPDATE fitment_rows SET
              brand = ?, series = ?, model = ?, year_start = ?, year_end = ?,
              rops_profile = ?, bracket_profile = ?, kit_sku = ?, kit_price = ?,
              fitment_verified = ?, status = ?, verified_date = ?, notes = ?
            WHERE id = ?
          `).run(
            r.brand ?? existing.brand,
            r.series ?? existing.series,
            r.model ?? existing.model,
            r.year_start !== undefined ? Number(r.year_start) : existing.year_start,
            r.year_end !== undefined ? String(r.year_end) : existing.year_end,
            r.rops_profile ?? existing.rops_profile,
            r.bracket_profile ?? existing.bracket_profile,
            r.kit_sku ?? existing.kit_sku,
            r.kit_price !== undefined ? Number(r.kit_price) : existing.kit_price,
            verified,
            r.status ?? existing.status,
            verified === 'Yes' && !existing.verified_date
              ? new Date().toISOString().slice(0, 10)
              : existing.verified_date,
            r.notes ?? existing.notes,
            id
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/fitment/')) {
          const id = pathname.replace('/api/admin/fitment/', '');
          db.prepare('DELETE FROM fitment_rows WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Kits
        if (req.method === 'PUT' && pathname.startsWith('/api/admin/kits/')) {
          const sku = pathname.replace('/api/admin/kits/', '');
          const existing = db.prepare('SELECT * FROM kits WHERE sku = ?').get(sku);
          if (!existing) return sendJson(res, 404, { error: 'Kit not found' });
          const k = await readBody(req);
          db.prepare(`
            UPDATE kits SET title = ?, plain_description = ?, price = ?, lead_time_days = ? WHERE sku = ?
          `).run(
            k.title ?? existing.title,
            k.plainDescription ?? existing.plain_description,
            k.price !== undefined ? Number(k.price) : existing.price,
            k.leadTimeDays !== undefined ? Number(k.leadTimeDays) : existing.lead_time_days,
            sku
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Settings & Content
        if (req.method === 'PUT' && pathname === '/api/admin/settings') {
          const body = await readBody(req);
          const allowedKeys = [
            'companyInfo',
            'heroSlides',
            'aboutParagraphs',
            'testimonials',
            'faqGroups',
            'installationGuides',
            'termsSections',
          ];
          allowedKeys.forEach((key) => {
            if (body[key] !== undefined) {
              setSetting(key, body[key]);
            }
          });
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'POST' && pathname === '/api/admin/testimonials') {
          const item = await readBody(req);
          const current = getSetting('testimonials', STATIC_DEFAULTS.TESTIMONIALS);
          setSetting('testimonials', [item, ...current]);
          return sendJson(res, 201, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/testimonials/')) {
          const idx = Number(pathname.replace('/api/admin/testimonials/', ''));
          const current = getSetting('testimonials', STATIC_DEFAULTS.TESTIMONIALS);
          setSetting(
            'testimonials',
            current.filter((_, i) => i !== idx)
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Submissions, Orders, Analytics
        if (req.method === 'GET' && pathname === '/api/admin/submissions') {
          const rows = db
            .prepare('SELECT * FROM submissions ORDER BY created_at DESC LIMIT 200')
            .all()
            .map((r) => ({
              ...r,
              photos: JSON.parse(r.photos_json || '[]'),
              payload: JSON.parse(r.payload_json || '{}'),
            }));
          return sendJson(res, 200, { submissions: rows });
        }

        if (req.method === 'PATCH' && pathname.startsWith('/api/admin/submissions/')) {
          const id = pathname.replace('/api/admin/submissions/', '');
          const body = await readBody(req);
          db.prepare('UPDATE submissions SET status = ? WHERE id = ?').run(
            String(body.status || 'reviewed'),
            id
          );
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'GET' && pathname === '/api/admin/orders') {
          const orders = db
            .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200')
            .all()
            .map((o) => ({
              ...o,
              shippingAddress: JSON.parse(o.shipping_address_json || '{}'),
              items: JSON.parse(o.items_json || '[]'),
            }));
          return sendJson(res, 200, { orders });
        }

        if (req.method === 'GET' && pathname === '/api/admin/analytics/summary') {
          const summary = db
            .prepare(
              'SELECT event_name AS eventName, COUNT(*) AS count FROM analytics_events GROUP BY event_name ORDER BY count DESC'
            )
            .all();
          return sendJson(res, 200, { summary });
        }

        // Dealers management
        if (req.method === 'GET' && pathname === '/api/admin/dealers') {
          const dealers = db
            .prepare(
              'SELECT id, dealership_name AS dealershipName, contact_name AS contactName, email, phone, discount_percent AS discountPercent, payment_terms AS paymentTerms, status, created_at AS createdAt FROM dealers ORDER BY created_at DESC'
            )
            .all();
          return sendJson(res, 200, { dealers });
        }

        if (req.method === 'POST' && pathname === '/api/admin/dealers') {
          const body = await readBody(req);
          const dealershipName = String(body.dealershipName || '').trim();
          const contactName = String(body.contactName || '').trim() || dealershipName;
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          if (!dealershipName || !email || password.length < 6) {
            return sendJson(res, 400, {
              error: 'Dealership name, email, and password (6+ chars) are required.',
            });
          }
          const existing = db.prepare('SELECT id FROM dealers WHERE email = ?').get(email);
          if (existing) {
            return sendJson(res, 409, { error: 'A dealer with this email already exists.' });
          }
          const id = `dlr-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
          db.prepare(`
            INSERT INTO dealers (
              id, dealership_name, contact_name, email, phone,
              password_hash, discount_percent, payment_terms, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            id,
            dealershipName,
            contactName,
            email,
            String(body.phone || ''),
            hashPassword(password),
            Number(body.discountPercent ?? 20),
            String(body.paymentTerms || 'NET-30'),
            String(body.status || 'active'),
            new Date().toISOString()
          );
          return sendJson(res, 201, { ok: true, id });
        }

        if (req.method === 'PATCH' && pathname.startsWith('/api/admin/dealers/')) {
          const id = pathname.replace('/api/admin/dealers/', '');
          const existing = db.prepare('SELECT * FROM dealers WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Dealer account not found' });
          const body = await readBody(req);
          const nextHash =
            body.password && String(body.password).length >= 6
              ? hashPassword(body.password)
              : existing.password_hash;

          db.prepare(`
            UPDATE dealers SET
              dealership_name = ?, contact_name = ?, phone = ?,
              discount_percent = ?, payment_terms = ?, status = ?, password_hash = ?
            WHERE id = ?
          `).run(
            body.dealershipName ?? existing.dealership_name,
            body.contactName ?? existing.contact_name,
            body.phone ?? existing.phone,
            body.discountPercent !== undefined
              ? Number(body.discountPercent)
              : existing.discount_percent,
            body.paymentTerms ?? existing.payment_terms,
            body.status ?? existing.status,
            nextHash,
            id
          );
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/dealers/')) {
          const id = pathname.replace('/api/admin/dealers/', '');
          db.prepare('DELETE FROM dealers WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true });
        }

        // Export / Reset
        if (req.method === 'GET' && pathname === '/api/admin/export') {
          return sendJson(res, 200, getStorefrontSnapshot());
        }

        if (req.method === 'POST' && pathname === '/api/admin/reset') {
          seedDatabase({ force: true });
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        return sendJson(res, 404, { error: 'Admin endpoint not found' });
      }

      // --- UPLOADS & PRODUCTION STATIC FILES ---
      if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
        const rel = path.basename(pathname);
        const filePath = path.join(UPLOADS_DIR, rel);
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          return serveStaticFile(res, filePath);
        }
        return sendJson(res, 404, { error: 'Upload not found' });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'API route not found' });
      }

      if (!serveDist || !fs.existsSync(DIST_DIR)) {
        if (!serveDist) {
          return sendJson(res, 404, { error: 'Route not found' });
        }
      } else {
        const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const candidate = path.resolve(DIST_DIR, safeRel);
        if (
          candidate.startsWith(DIST_DIR) &&
          fs.existsSync(candidate) &&
          fs.statSync(candidate).isFile()
        ) {
          return serveStaticFile(res, candidate);
        }
        const indexHtml = path.join(DIST_DIR, 'index.html');
        if (fs.existsSync(indexHtml)) {
          return serveStaticFile(res, indexHtml);
        }
      }

      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Tractorcanopz API Server running. Run "npm run build" to serve frontend from dist/.');
    } catch (err) {
      console.error('Server error:', err);
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  };
}

export function createServer() {
  return http.createServer(createRequestHandler({ serveDist: true }));
}

export function createApiMiddleware() {
  const handler = createRequestHandler({ serveDist: false });
  return (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    if (!pathname.startsWith('/api/') && !pathname.startsWith('/uploads/')) {
      return next();
    }
    return handler(req, res);
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`Tractorcanopz backend listening on http://localhost:${PORT}`);
  });
}
