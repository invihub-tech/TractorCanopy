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
  buildAuthCookie,
  clearAuthCookie,
  hashPassword,
  loadEnvIfPresent,
  assertProductionSecrets,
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

const UPLOAD_MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const UPLOAD_SERVE_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const DEFAULT_BODY_MAX_BYTES = 2 * 1024 * 1024;
const PUBLIC_SUBMISSION_MAX_BYTES = 5 * 1024 * 1024;
const ADMIN_MEDIA_MAX_BYTES = 10 * 1024 * 1024;
const MAX_UPLOAD_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_ANALYTICS_PAYLOAD_BYTES = 2048;

const ALLOWED_ANALYTICS_EVENTS = new Set([
  'selector_view',
  'selector_brand_selected',
  'selector_year_selected',
  'selector_model_selected',
  'selector_result_shown',
  'selector_add_to_cart',
  'selector_verify_first',
  'fitment_form_submit',
  'search_query',
  'product_view',
  'add_to_cart',
  'checkout_started',
  'page_view',
  'newsletter_signup',
]);

const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function getAllowedOrigin(req) {
  const origin = String(req?.headers?.origin || '').trim();
  if (!origin) return null;
  const envOrigins = String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (envOrigins.includes(origin)) return origin;
  const host = String(req?.headers?.host || '').trim();
  if (host && (origin === `http://${host}` || origin === `https://${host}`)) {
    return origin;
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return null;
}

function getCorsHeaders(req) {
  const allowed = getAllowedOrigin(req);
  if (!allowed) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    Vary: 'Origin',
  };
}

function sanitizeSafeUrl(raw, { allowRelative = false, httpsOnly = false } = {}) {
  if (raw === undefined || raw === null) return '';
  const text = String(raw).trim();
  if (!text) return '';
  if (text.length > 2048 || /[\s\\<>]/.test(text)) return null;
  if (allowRelative && text.startsWith('/')) {
    if (text.startsWith('//') || text.includes('..')) return null;
    return text;
  }
  try {
    const parsed = new URL(text);
    if (httpsOnly && parsed.protocol !== 'https:') return null;
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveSafeImageValue(raw, fallback = '') {
  if (raw === undefined || raw === null) return fallback;
  const text = String(raw).trim();
  if (!text) return '';
  if (text.startsWith('data:')) {
    const uploaded = saveBase64Upload(text);
    if (!uploaded) {
      const err = new Error('Invalid image upload. Only JPG, PNG, and WebP images up to 4MB are supported.');
      err.statusCode = 400;
      throw err;
    }
    return uploaded;
  }
  const safe = sanitizeSafeUrl(text, { allowRelative: true, httpsOnly: false });
  if (safe === null) {
    const err = new Error('Invalid image URL or path.');
    err.statusCode = 400;
    throw err;
  }
  return safe;
}

const rateLimitBuckets = new Map();

function getClientIp(req) {
  return String(req.socket?.remoteAddress || 'unknown');
}

function checkRateLimit(bucketKey, maxAttempts, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (rateLimitBuckets.size > 5000) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) rateLimitBuckets.delete(key);
      else rateLimitBuckets.set(key, kept);
    }
  }
  const existing = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > cutoff);
  if (existing.length >= maxAttempts) {
    const oldest = existing[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitBuckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSec };
  }
  existing.push(now);
  rateLimitBuckets.set(bucketKey, existing);
  return { allowed: true, retryAfterSec: 0 };
}

function maskStreetAddress(rawAddress) {
  const text = String(rawAddress || '').trim();
  if (!text) return '';
  return '•••• (Street address masked for privacy)';
}

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...BASE_SECURITY_HEADERS,
    ...(res._corsHeaders || {}),
    ...extraHeaders,
  });
  res.end(payload);
  return true;
}

function readBody(req, maxBytes = DEFAULT_BODY_MAX_BYTES) {
  return new Promise((resolve, reject) => {
    const contentLength = Number(req.headers['content-length'] || 0);
    if (contentLength > maxBytes) {
      req.resume();
      reject(new Error('Payload too large'));
      return;
    }
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        chunks.length = 0;
        req.resume();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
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
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function hasValidRasterSignature(mime, buf) {
  if (!buf || buf.length < 12) return false;
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function saveBase64Upload(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) return null;
  const mime = match[1].trim().toLowerCase();
  const ext = UPLOAD_MIME_EXT[mime];
  // Strictly allowlist raster image MIME types; never fall back to client filename extension
  if (!ext) return null;

  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > MAX_UPLOAD_PHOTO_BYTES) {
    return null;
  }
  if (!hasValidRasterSignature(mime, buf)) {
    return null;
  }

  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const target = path.join(UPLOADS_DIR, safeName);
  fs.writeFileSync(target, buf);
  return `/uploads/${safeName}`;
}

function savePhotoList(rawPhotos) {
  const saved = [];
  if (!Array.isArray(rawPhotos)) return saved;
  for (const item of rawPhotos.slice(0, 3)) {
    if (typeof item === 'object' && item?.dataUrl) {
      const savedUrl = saveBase64Upload(item.dataUrl);
      if (savedUrl) {
        const cleanName = path.basename(String(item.name || 'photo.jpg')).slice(0, 80);
        saved.push({ name: cleanName, url: savedUrl });
      }
    } else if (typeof item === 'string' && item.trim()) {
      const safeRef = item.trim();
      const validUploadRef = /^\/uploads\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(safeRef);
      saved.push({ name: path.basename(safeRef).slice(0, 80), url: validUploadRef ? safeRef : null });
    }
  }
  return saved;
}

function serveStaticFile(res, filePath, options = {}) {
  const ext = path.extname(filePath).toLowerCase();
  if (options.uploadsOnly) {
    const uploadMime = UPLOAD_SERVE_MIME[ext];
    if (!uploadMime) {
      return sendJson(res, 403, { error: 'Unsupported upload file type' });
    }
    res.writeHead(200, {
      'Content-Type': uploadMime,
      ...BASE_SECURITY_HEADERS,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'public, max-age=86400',
    });
    fs.createReadStream(filePath).pipe(res);
    return true;
  }

  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    ...BASE_SECURITY_HEADERS,
  });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function matchSingleParam(rawPathname, prefix) {
  if (!rawPathname.startsWith(prefix)) return null;
  const rawParam = rawPathname.slice(prefix.length);
  if (!rawParam || rawParam.includes('/')) return null;
  try {
    const decoded = decodeURIComponent(rawParam);
    return decoded.length > 0 ? decoded : null;
  } catch {
    return undefined;
  }
}

function matchNestedAction(rawPathname, prefix, suffix) {
  if (!rawPathname.startsWith(prefix) || !rawPathname.endsWith(suffix)) return null;
  const rawParam = rawPathname.slice(prefix.length, rawPathname.length - suffix.length);
  if (!rawParam || rawParam.includes('/')) return null;
  try {
    const decoded = decodeURIComponent(rawParam);
    return decoded.length > 0 ? decoded : null;
  } catch {
    return undefined;
  }
}

async function handleApiAndUploads(req, res) {
  res._corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    const allowed = getAllowedOrigin(req);
    if (!allowed && req.headers.origin) {
      res.writeHead(403, { ...BASE_SECURITY_HEADERS, Vary: 'Origin' });
      res.end();
      return true;
    }
    res.writeHead(204, {
      ...BASE_SECURITY_HEADERS,
      ...res._corsHeaders,
    });
    res.end();
    return true;
  }

  let parsedUrl;
  let rawPathname;
  let pathname;
  try {
    parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
    rawPathname = parsedUrl.pathname;
    pathname = decodeURIComponent(rawPathname);
  } catch {
    sendJson(res, 400, { error: 'Malformed URL path' });
    return true;
  }

  if (!rawPathname.startsWith('/api/') && !rawPathname.startsWith('/uploads/')) {
    return false;
  }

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
      sendJson(res, 200, { ok: true, db: 'sqlite', counts });
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/storefront') {
      sendJson(res, 200, getStorefrontSnapshot());
      return true;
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
      sendJson(res, 200, { count: rows.length, rows });
      return true;
    }

    if (req.method === 'GET' && rawPathname.startsWith('/api/series/')) {
      const slug = matchSingleParam(rawPathname, '/api/series/');
      if (slug === undefined || slug === null) {
        sendJson(res, 400, { error: 'Valid series slug is required' });
        return true;
      }
      const sp = db.prepare('SELECT * FROM series_pages WHERE slug = ?').get(slug);
      if (!sp) {
        sendJson(res, 404, { error: 'Series page not found' });
        return true;
      }
      const rows = db
        .prepare('SELECT * FROM fitment_rows WHERE brand = ? AND series = ?')
        .all(sp.brand, sp.series);
      sendJson(res, 200, {
        ...sp,
        seoTitle: sp.seo_title,
        metaDescription: sp.meta_description,
        whyCopy: sp.why_copy,
        doesNotFit: sp.does_not_fit,
        priorityTier: sp.priority_tier,
        faqs: JSON.parse(sp.faqs_json || '[]'),
        models: rows,
      });
      return true;
    }

    if (req.method === 'GET' && rawPathname.startsWith('/api/models/')) {
      const slug = matchSingleParam(rawPathname, '/api/models/');
      if (slug === undefined || slug === null) {
        sendJson(res, 400, { error: 'Valid model slug is required' });
        return true;
      }
      const mp = db.prepare('SELECT * FROM model_pages WHERE slug = ?').get(slug);
      if (!mp) {
        sendJson(res, 404, { error: 'Model page not found' });
        return true;
      }
      sendJson(res, 200, {
        ...mp,
        ropsLabel: mp.rops_label,
        seoTitle: mp.seo_title,
        metaDescription: mp.meta_description,
        heroCopy: mp.hero_copy,
        specs: JSON.parse(mp.specs_json || '[]'),
        boxItems: JSON.parse(mp.box_items_json || '[]'),
        faqs: JSON.parse(mp.faqs_json || '[]'),
      });
      return true;
    }

      if (req.method === 'POST' && pathname === '/api/fitment/verify') {
        const body = await readBody(req, PUBLIC_SUBMISSION_MAX_BYTES);
        if (!body.name || !body.email) {
          return sendJson(res, 400, { error: 'Name and email are required.' });
        }

        const savedPhotos = savePhotoList(body.photos);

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

      if (req.method === 'GET' && pathname === '/api/dealer-locations') {
        const stateFilter = String(parsedUrl.searchParams.get('state') || '').trim().toUpperCase();
        const zipFilter = String(parsedUrl.searchParams.get('zip') || '').trim();
        const brandFilter = String(parsedUrl.searchParams.get('brand') || '').trim().toLowerCase();
        const queryFilter = String(parsedUrl.searchParams.get('q') || '').trim().toLowerCase();

        const rows = db
          .prepare(
            'SELECT id, name, state, city, zip, address, phone, brands_carried AS brandsCarried, active, created_at AS createdAt FROM dealer_locations WHERE active = 1 ORDER BY state ASC, city ASC, name ASC'
          )
          .all()
          .map((loc) => ({ ...loc, active: Boolean(loc.active) }))
          .filter((loc) => {
            if (stateFilter && loc.state.toUpperCase() !== stateFilter) return false;
            if (zipFilter && !loc.zip.startsWith(zipFilter)) return false;
            if (brandFilter && !loc.brandsCarried.toLowerCase().includes(brandFilter)) return false;
            if (queryFilter) {
              const hay = `${loc.name} ${loc.city} ${loc.state} ${loc.zip} ${loc.brandsCarried}`.toLowerCase();
              if (!hay.includes(queryFilter)) return false;
            }
            return true;
          });
        return sendJson(res, 200, { locations: rows });
      }

      if (req.method === 'POST' && pathname === '/api/submissions') {
        const body = await readBody(req, PUBLIC_SUBMISSION_MAX_BYTES);
        const savedPhotos = savePhotoList(body.photos);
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
          String(body.message || body.notes || body.quote || ''),
          JSON.stringify(savedPhotos),
          JSON.stringify({ ...body, photos: savedPhotos }),
          'new',
          createdAt
        );
        return sendJson(res, 201, { ok: true, id, photos: savedPhotos, createdAt });
      }

      if (req.method === 'GET' && pathname === '/api/orders/lookup') {
        const ip = getClientIp(req);
        const rl = checkRateLimit(`orders_lookup:${ip}`, 12, 10 * 60 * 1000);
        if (!rl.allowed) {
          return sendJson(
            res,
            429,
            {
              ok: false,
              error: 'Too many order lookup requests. Please wait before trying again.',
            },
            { 'Retry-After': String(rl.retryAfterSec) }
          );
        }

        const orderIdQuery = String(parsedUrl.searchParams.get('orderId') || '')
          .trim()
          .replace(/^#/, '')
          .toUpperCase();
        const emailQuery = String(parsedUrl.searchParams.get('email') || '')
          .trim()
          .toLowerCase();
        if (!orderIdQuery || !emailQuery) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Order ID and Email address are required.',
          });
        }
        const row = db
          .prepare('SELECT * FROM orders WHERE UPPER(order_id) = ? AND LOWER(email) = ?')
          .get(orderIdQuery, emailQuery);
        if (!row) {
          return sendJson(res, 404, {
            ok: false,
            error: 'No order found matching that Order ID and Email address.',
          });
        }

        const isAdminViewer = requireAdmin(req).ok;
        const dealerAuth = requireDealer(req);
        const isOwningDealer =
          dealerAuth.ok &&
          String(dealerAuth.session.email || '').toLowerCase() ===
            String(row.email || '').toLowerCase();

        const rawAddr = JSON.parse(row.shipping_address_json || '{}');
        const shippingAddress =
          isAdminViewer || isOwningDealer
            ? rawAddr
            : {
                address: maskStreetAddress(rawAddr.address),
                city: rawAddr.city || '',
                state: rawAddr.state || '',
                zip: rawAddr.zip || '',
                masked: true,
              };

        return sendJson(res, 200, {
          ok: true,
          order: {
            orderId: row.order_id,
            customerName: row.customer_name,
            email: row.email,
            status: row.status,
            subtotal: row.subtotal,
            shipping: row.shipping,
            tax: row.tax,
            total: row.total,
            orderNote: row.order_note || '',
            shippingAddress,
            items: JSON.parse(row.items_json || '[]'),
            createdAt: row.created_at,
          },
        });
      }

      if (req.method === 'POST' && pathname === '/api/orders') {
        const body = await readBody(req);
        if (!body.email || !body.firstName || !body.address || !Array.isArray(body.items) || body.items.length === 0) {
          return sendJson(res, 400, { ok: false, error: 'Missing required customer or cart items.' });
        }

        // Verify dealer token server-side if present; never trust client-supplied discounts
        let dealerDiscountPct = 0;
        if (req.headers.authorization) {
          const dealerAuth = requireDealer(req);
          if (!dealerAuth.ok) {
            return sendJson(res, 401, { ok: false, error: dealerAuth.error });
          }
          const dealerRow = db
            .prepare('SELECT id, discount_percent, status FROM dealers WHERE id = ?')
            .get(dealerAuth.session.id);
          if (!dealerRow || dealerRow.status !== 'active') {
            return sendJson(res, 403, { ok: false, error: 'Active dealer account required for dealer pricing.' });
          }
          dealerDiscountPct = Number(dealerRow.discount_percent || 0);
        }

        const findProductStmt = db.prepare(
          'SELECT id, name, sku, sale_price, regular_price FROM products WHERE id = ?'
        );
        const findFitmentStmt = db.prepare(
          'SELECT id, brand, model, kit_sku, kit_price FROM fitment_rows WHERE id = ?'
        );
        const findKitStmt = db.prepare(
          'SELECT sku, title, price FROM kits WHERE UPPER(sku) = UPPER(?)'
        );

        const verifiedItems = [];
        for (const item of body.items) {
          const qty = Number(item?.quantity);
          if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
            return sendJson(res, 400, {
              ok: false,
              error: 'Each item quantity must be a whole number between 1 and 100.',
            });
          }

          let basePrice = null;
          let resolvedName = String(item?.name || '').trim();
          const rawProductId = String(item?.productId || '').trim();
          const rawFitmentId = String(item?.fitmentRowId || '').trim();
          const rawKitSku = String(
            item?.kitSku ||
              (rawProductId.includes('--') ? rawProductId.split('--')[0] : rawProductId) ||
              ''
          ).trim();

          // 1. Direct fitment row price (if provided)
          if (rawFitmentId) {
            const fitRow = findFitmentStmt.get(rawFitmentId);
            if (fitRow) {
              const kitRow = findKitStmt.get(fitRow.kit_sku);
              const candidate =
                Number(fitRow.kit_price) > 0
                  ? Number(fitRow.kit_price)
                  : Number(kitRow?.price || 0);
              if (candidate > 0) {
                basePrice = candidate;
                if (!resolvedName) {
                  resolvedName = kitRow?.title || `${fitRow.brand} ${fitRow.model} Canopy Kit`;
                }
              }
            }
          }

          // 2. Catalog product lookup
          if (basePrice === null && rawProductId) {
            const prod = findProductStmt.get(rawProductId);
            if (prod) {
              const pPrice = prod.sale_price !== null ? prod.sale_price : prod.regular_price;
              if (pPrice === null || Number(pPrice) <= 0) {
                return sendJson(res, 400, {
                  ok: false,
                  error: `"${prod.name}" requires a quote and cannot be checked out directly.`,
                });
              }
              basePrice = Number(pPrice);
              resolvedName = prod.name;
            }
          }

          // 3. Kit SKU lookup fallback (covers ShopPage kit add & Selector compound IDs)
          if (basePrice === null && rawKitSku) {
            const kit = findKitStmt.get(rawKitSku);
            if (kit && Number(kit.price) > 0) {
              basePrice = Number(kit.price);
              if (!resolvedName) resolvedName = kit.title;
            }
          }

          if (basePrice === null || !Number.isFinite(basePrice) || basePrice <= 0) {
            return sendJson(res, 400, {
              ok: false,
              error: `Invalid or unpriced catalog item: "${resolvedName || rawProductId || 'Unknown'}".`,
            });
          }

          const unitPrice =
            dealerDiscountPct > 0
              ? Number((basePrice * (1 - dealerDiscountPct / 100)).toFixed(2))
              : Number(basePrice.toFixed(2));

          verifiedItems.push({
            productId: rawProductId || rawKitSku,
            kitSku: rawKitSku || null,
            name: resolvedName,
            quantity: qty,
            unitPrice,
            fitmentContext: item?.fitmentContext ? String(item.fitmentContext) : null,
          });
        }

        const subtotal = Number(
          verifiedItems
            .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
            .toFixed(2)
        );
        const shipping = 100.0;
        const tax = Number((subtotal * 0.06).toFixed(2));
        const total = Number((subtotal + shipping + tax).toFixed(2));
        const orderId = `TC-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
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
          JSON.stringify(verifiedItems),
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
        const ip = getClientIp(req);
        const rl = checkRateLimit(`analytics:${ip}`, 60, 60 * 1000);
        if (!rl.allowed) {
          return sendJson(
            res,
            429,
            { error: 'Analytics rate limit exceeded.' },
            { 'Retry-After': String(rl.retryAfterSec) }
          );
        }
        const body = await readBody(req);
        const eventName = String(body.eventName || '').trim();
        if (!eventName || !ALLOWED_ANALYTICS_EVENTS.has(eventName)) {
          return sendJson(res, 400, { error: 'Unsupported analytics event' });
        }
        const payloadObj =
          body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
            ? body.payload
            : {};
        const payloadJson = JSON.stringify(payloadObj);
        if (Buffer.byteLength(payloadJson, 'utf8') > MAX_ANALYTICS_PAYLOAD_BYTES) {
          return sendJson(res, 413, { error: 'Analytics payload exceeds size limit' });
        }
        db.prepare(
          'INSERT INTO analytics_events (event_name, payload_json, created_at) VALUES (?, ?, ?)'
        ).run(eventName, payloadJson, new Date().toISOString());
        return sendJson(res, 201, { ok: true });
      }

      // --- AUTH ---
      if (req.method === 'GET' && pathname === '/api/session') {
        const adminAuth = requireAdmin(req);
        const dealerAuth = requireDealer(req);
        let dealerProfile = null;
        if (dealerAuth.ok) {
          const dealerRow = db
            .prepare('SELECT * FROM dealers WHERE id = ?')
            .get(dealerAuth.session.id);
          if (dealerRow && dealerRow.status === 'active') {
            dealerProfile = {
              id: dealerRow.id,
              dealershipName: dealerRow.dealership_name,
              contactName: dealerRow.contact_name,
              email: dealerRow.email,
              phone: dealerRow.phone,
              discountPercent: Number(dealerRow.discount_percent || 20),
              paymentTerms: dealerRow.payment_terms || 'NET-30',
              status: dealerRow.status,
              role: 'dealer',
            };
          }
        }
        return sendJson(res, 200, {
          ok: true,
          admin: adminAuth.ok ? adminAuth.session : null,
          dealer: dealerProfile,
        });
      }

      if (req.method === 'POST' && pathname === '/api/auth/login') {
        const ip = getClientIp(req);
        const ipLimit = checkRateLimit(`admin_login_ip:${ip}`, 10, 15 * 60 * 1000);
        if (!ipLimit.allowed) {
          return sendJson(
            res,
            429,
            { ok: false, error: 'Too many sign-in attempts. Try again later.' },
            { 'Retry-After': String(ipLimit.retryAfterSec) }
          );
        }
        const body = await readBody(req);
        const normalizedEmail = String(body.email || '').trim().toLowerCase();
        const acctLimit = checkRateLimit(
          `admin_login_acct:${ip}:${normalizedEmail}`,
          6,
          15 * 60 * 1000
        );
        if (!acctLimit.allowed) {
          return sendJson(
            res,
            429,
            { ok: false, error: 'Too many failed attempts for this account. Try again later.' },
            { 'Retry-After': String(acctLimit.retryAfterSec) }
          );
        }
        const check = verifyAdminCredentials(body.email, body.password);
        if (!check.ok) {
          return sendJson(res, 401, { ok: false, error: check.error });
        }
        rateLimitBuckets.delete(`admin_login_acct:${ip}:${normalizedEmail}`);
        const token = signToken(check.user);
        return sendJson(
          res,
          200,
          { ok: true, user: check.user },
          { 'Set-Cookie': buildAuthCookie('tc_admin_token', token, req) }
        );
      }

      if (req.method === 'POST' && pathname === '/api/auth/logout') {
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': clearAuthCookie('tc_admin_token', req) }
        );
      }

      if (req.method === 'GET' && pathname === '/api/auth/me') {
        const auth = requireAdmin(req);
        if (!auth.ok) return sendJson(res, 401, { ok: false, error: auth.error });
        return sendJson(res, 200, { ok: true, user: auth.session });
      }

      // --- DEALER AUTH & PORTAL ---
      if (req.method === 'POST' && pathname === '/api/dealer/register') {
        const ip = getClientIp(req);
        const rl = checkRateLimit(`dealer_register:${ip}`, 5, 15 * 60 * 1000);
        if (!rl.allowed) {
          return sendJson(
            res,
            429,
            { ok: false, error: 'Too many registration requests. Please try again later.' },
            { 'Retry-After': String(rl.retryAfterSec) }
          );
        }

        const body = await readBody(req);
        const dealershipName = String(body.dealershipName || '').trim();
        const contactName = String(body.contactName || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '').trim();
        const password = String(body.password || '');

        if (!dealershipName || !contactName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Dealership name, contact name, valid email, and password (10+ characters) are required.',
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
        const ip = getClientIp(req);
        const ipLimit = checkRateLimit(`dealer_login_ip:${ip}`, 12, 15 * 60 * 1000);
        if (!ipLimit.allowed) {
          return sendJson(
            res,
            429,
            { ok: false, error: 'Too many dealer sign-in attempts. Please wait and try again.' },
            { 'Retry-After': String(ipLimit.retryAfterSec) }
          );
        }

        const body = await readBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const acctLimit = checkRateLimit(
          `dealer_login_acct:${ip}:${email}`,
          8,
          15 * 60 * 1000
        );
        if (!acctLimit.allowed) {
          return sendJson(
            res,
            429,
            { ok: false, error: 'Too many failed dealer sign-in attempts. Please try again later.' },
            { 'Retry-After': String(acctLimit.retryAfterSec) }
          );
        }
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
        return sendJson(
          res,
          200,
          { ok: true, dealer: dealerProfile },
          { 'Set-Cookie': buildAuthCookie('tc_dealer_token', token, req) }
        );
      }

      if (req.method === 'POST' && pathname === '/api/dealer/logout') {
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': clearAuthCookie('tc_dealer_token', req) }
        );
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
          const safeLogoUrl = resolveSafeImageValue(b.logoUrl, '');
          const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM brands').get().m;
          db.prepare(`
            INSERT OR REPLACE INTO brands (name, slug, accent_hex, default_color, tagline, logo_url, show_in_nav, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            name,
            slugify(name),
            b.accentHex || '#29512F',
            b.defaultColor || 'Black',
            b.tagline || `${name} Tractor & Equipment Canopies`,
            safeLogoUrl,
            b.showInNav === false ? 0 : 1,
            maxOrder + 1
          );
          return sendJson(res, 201, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PUT' && rawPathname.startsWith('/api/admin/brands/')) {
          const name = matchSingleParam(rawPathname, '/api/admin/brands/');
          if (name === undefined || name === null) {
            return sendJson(res, 400, { error: 'Valid brand name is required' });
          }
          const existing = db.prepare('SELECT * FROM brands WHERE name = ?').get(name);
          if (!existing) return sendJson(res, 404, { error: 'Brand not found' });
          const b = await readBody(req);
          const nextLogoUrl =
            b.logoUrl !== undefined
              ? resolveSafeImageValue(b.logoUrl, existing.logo_url || '')
              : existing.logo_url || '';
          db.prepare(`
            UPDATE brands SET accent_hex = ?, default_color = ?, tagline = ?, logo_url = ?, show_in_nav = ? WHERE name = ?
          `).run(
            b.accentHex ?? existing.accent_hex,
            b.defaultColor ?? existing.default_color,
            b.tagline ?? existing.tagline,
            nextLogoUrl,
            b.showInNav === undefined ? existing.show_in_nav : b.showInNav ? 1 : 0,
            name
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/brands/')) {
          const name = matchSingleParam(rawPathname, '/api/admin/brands/');
          if (name === undefined || name === null) {
            return sendJson(res, 400, { error: 'Valid brand name is required' });
          }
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

        if (req.method === 'PUT' && rawPathname.startsWith('/api/admin/categories/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/categories/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid category ID is required' });
          }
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

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/categories/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/categories/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid category ID is required' });
          }
          db.prepare('DELETE FROM categories WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Products
        if (req.method === 'POST' && pathname === '/api/admin/products') {
          const p = await readBody(req, ADMIN_MEDIA_MAX_BYTES);
          const name = String(p.name || '').trim();
          if (!name) return sendJson(res, 400, { error: 'Product name required' });
          const imagePath = resolveSafeImageValue(p.image, '/assets/images/l-series.jpg') || '/assets/images/l-series.jpg';
          const safeVideoUrl = p.videoUrl ? sanitizeSafeUrl(p.videoUrl, { allowRelative: false, httpsOnly: true }) : '';
          if (p.videoUrl && safeVideoUrl === null) {
            return sendJson(res, 400, { error: 'Invalid video embed URL. Only https:// URLs are allowed.' });
          }
          const id = p.id || `${slugify(name)}-${Date.now().toString(36)}`;
          const rawGallery = Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : [imagePath];
          const gallery = rawGallery.map((g) => resolveSafeImageValue(g, imagePath)).filter(Boolean);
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
            JSON.stringify(gallery.length > 0 ? gallery : [imagePath]),
            p.alt || name,
            safeVideoUrl || '',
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

        if (req.method === 'PUT' && rawPathname.startsWith('/api/admin/products/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/products/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid product ID is required' });
          }
          const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Product not found' });
          const p = await readBody(req, ADMIN_MEDIA_MAX_BYTES);
          const imagePath =
            p.image !== undefined
              ? resolveSafeImageValue(p.image, existing.image) || existing.image
              : existing.image;
          const safeVideoUrl =
            p.videoUrl === undefined
              ? existing.video_url
              : sanitizeSafeUrl(p.videoUrl, { allowRelative: false, httpsOnly: true });
          if (p.videoUrl !== undefined && safeVideoUrl === null) {
            return sendJson(res, 400, { error: 'Invalid video embed URL. Only https:// URLs are allowed.' });
          }
          const existingGallery = JSON.parse(existing.gallery_json || '[]');
          const rawGallery =
            Array.isArray(p.gallery)
              ? p.gallery
              : imagePath !== existing.image
              ? [imagePath, ...existingGallery.slice(1)]
              : existingGallery;
          const nextGallery = rawGallery.map((g) => resolveSafeImageValue(g, imagePath)).filter(Boolean);
          const nextName = p.name ? p.name.trim() : existing.name;

          db.prepare(`
            UPDATE products SET
              slug = ?, name = ?, brand = ?, category = ?, sub_category = ?,
              regular_price = ?, sale_price = ?, is_new = ?, on_sale = ?,
              featured_on_home = ?, rating = ?, image = ?, gallery_json = ?, short_desc = ?,
              description_tab = ?, specs_json = ?, weight = ?, dimensions = ?,
              colors_json = ?, color_hex = ?, video_url = ?, video_title = ?,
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
            p.rating === undefined ? existing.rating : Number(p.rating || 5.0),
            imagePath,
            JSON.stringify(nextGallery),
            p.shortDesc ?? existing.short_desc,
            p.descriptionTab ?? p.shortDesc ?? existing.description_tab,
            p.specs ? JSON.stringify(p.specs) : existing.specs_json,
            p.weight === undefined ? existing.weight : p.weight,
            p.dimensions === undefined ? existing.dimensions : p.dimensions,
            p.colors === undefined ? existing.colors_json : p.colors ? JSON.stringify(p.colors) : null,
            p.colorHex ?? existing.color_hex,
            safeVideoUrl,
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

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/products/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/products/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid product ID is required' });
          }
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

        if (req.method === 'PUT' && rawPathname.startsWith('/api/admin/fitment/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/fitment/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid fitment ID is required' });
          }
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

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/fitment/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/fitment/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid fitment ID is required' });
          }
          db.prepare('DELETE FROM fitment_rows WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Kits (full CRUD)
        if (req.method === 'POST' && pathname === '/api/admin/kits') {
          const k = await readBody(req);
          const sku = String(k.sku || '').trim().toUpperCase();
          const title = String(k.title || '').trim();
          if (!sku || !title) {
            return sendJson(res, 400, { error: 'Kit SKU and title are required.' });
          }
          const dup = db.prepare('SELECT sku FROM kits WHERE sku = ?').get(sku);
          if (dup) {
            return sendJson(res, 409, { error: `Kit SKU "${sku}" already exists.` });
          }
          db.prepare(`
            INSERT INTO kits (
              sku, title, plain_description, top_label, bracket_label,
              image, bracket_image, weight, dimensions, price, lead_time_days, catalog_product_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            sku,
            title,
            String(k.plainDescription || title),
            String(k.topLabel || 'Aluminum Top'),
            String(k.bracketLabel || 'Standard ROPS Bracket'),
            String(resolveSafeImageValue(k.image, '/assets/images/l-series.jpg') || '/assets/images/l-series.jpg'),
            String(resolveSafeImageValue(k.bracketImage, '/assets/images/clamps.jpg') || '/assets/images/clamps.jpg'),
            String(k.weight || '60 lbs'),
            String(k.dimensions || '60 × 45 × 3 in'),
            Number(k.price || 0),
            Number(k.leadTimeDays || 3),
            k.catalogProductId || null
          );
          return sendJson(res, 201, { ok: true, sku, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PUT' && rawPathname.startsWith('/api/admin/kits/')) {
          const sku = matchSingleParam(rawPathname, '/api/admin/kits/');
          if (sku === undefined || sku === null) {
            return sendJson(res, 400, { error: 'Valid kit SKU is required' });
          }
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

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/kits/')) {
          const sku = matchSingleParam(rawPathname, '/api/admin/kits/');
          if (sku === undefined || sku === null) {
            return sendJson(res, 400, { error: 'Valid kit SKU is required' });
          }
          const existing = db.prepare('SELECT sku FROM kits WHERE sku = ?').get(sku);
          if (!existing) return sendJson(res, 404, { error: 'Kit not found' });
          const inUse = db
            .prepare('SELECT COUNT(*) AS c FROM fitment_rows WHERE kit_sku = ?')
            .get(sku).c;
          if (inUse > 0 && parsedUrl.searchParams.get('force') !== '1') {
            return sendJson(res, 409, {
              error: `Kit "${sku}" is assigned to ${inUse} fitment model(s). Reassign them first or confirm deletion.`,
            });
          }
          db.prepare('DELETE FROM kits WHERE sku = ?').run(sku);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Settings & Content
        if (req.method === 'PUT' && pathname === '/api/admin/settings') {
          const body = await readBody(req);
          if (body.companyInfo && typeof body.companyInfo === 'object') {
            const ci = { ...body.companyInfo };
            for (const urlKey of ['youtubeUrl', 'facebookUrl', 'instagramUrl', 'twitterUrl', 'ebayUrl', 'amazonUrl']) {
              if (ci[urlKey] !== undefined) {
                const safe = sanitizeSafeUrl(ci[urlKey], { allowRelative: false, httpsOnly: true });
                if (safe === null) {
                  return sendJson(res, 400, { error: `Invalid ${urlKey}. Only https:// URLs are allowed.` });
                }
                ci[urlKey] = safe;
              }
            }
            for (const imgKey of ['logoSrc', 'aboutCutoutHomeSrc', 'bottomBannerSrc']) {
              if (ci[imgKey] !== undefined) {
                ci[imgKey] = resolveSafeImageValue(ci[imgKey], '');
              }
            }
            body.companyInfo = ci;
          }
          if (Array.isArray(body.heroSlides)) {
            body.heroSlides = body.heroSlides.map((s) => ({
              ...s,
              src: resolveSafeImageValue(s?.src, '/assets/images/l-series.jpg') || '/assets/images/l-series.jpg',
            }));
          }
          if (Array.isArray(body.testimonials)) {
            body.testimonials = body.testimonials.map((t) => ({
              ...t,
              photoUrl: t?.photoUrl ? resolveSafeImageValue(t.photoUrl, '') : '',
            }));
          }
          if (Array.isArray(body.installationGuides)) {
            body.installationGuides = body.installationGuides.map((g) => {
              const safeEmbed = sanitizeSafeUrl(g?.embedUrl, { allowRelative: false, httpsOnly: true });
              if (g?.embedUrl && safeEmbed === null) {
                const err = new Error('Invalid installation video embedUrl. Only https:// URLs are allowed.');
                err.statusCode = 400;
                throw err;
              }
              return { ...g, embedUrl: safeEmbed || '' };
            });
          }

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
          const safePhoto = item?.photoUrl ? resolveSafeImageValue(item.photoUrl, '') : '';
          const current = getSetting('testimonials', STATIC_DEFAULTS.TESTIMONIALS);
          setSetting('testimonials', [{ ...item, photoUrl: safePhoto }, ...current]);
          return sendJson(res, 201, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/testimonials/')) {
          const rawIdx = matchSingleParam(rawPathname, '/api/admin/testimonials/');
          if (!rawIdx || !/^\d+$/.test(rawIdx)) {
            return sendJson(res, 400, { error: 'Valid numeric testimonial index required' });
          }
          const idx = Number(rawIdx);
          const current = getSetting('testimonials', STATIC_DEFAULTS.TESTIMONIALS);
          if (idx < 0 || idx >= current.length) {
            return sendJson(res, 404, { error: 'Testimonial not found' });
          }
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

        if (req.method === 'PATCH' && rawPathname.startsWith('/api/admin/submissions/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/submissions/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid submission ID is required' });
          }
          const body = await readBody(req);
          const info = db
            .prepare('UPDATE submissions SET status = ? WHERE id = ?')
            .run(String(body.status || 'reviewed'), id);
          if (info.changes === 0) {
            return sendJson(res, 404, { error: 'Submission not found' });
          }
          return sendJson(res, 200, { ok: true });
        }

        if (
          req.method === 'POST' &&
          rawPathname.startsWith('/api/admin/submissions/') &&
          rawPathname.endsWith('/verify-fitment')
        ) {
          const id = matchNestedAction(
            rawPathname,
            '/api/admin/submissions/',
            '/verify-fitment'
          );
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid submission ID is required' });
          }
          const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
          if (!sub) return sendJson(res, 404, { error: 'Submission not found' });

          const body = await readBody(req).catch(() => ({}));
          const today = new Date().toISOString().slice(0, 10);
          let updatedCount = 0;
          let createdId = null;

          if (body.fitmentRowId) {
            const info = db
              .prepare(`
                UPDATE fitment_rows
                SET fitment_verified = 'Yes',
                    status = 'Active',
                    verified_date = COALESCE(NULLIF(verified_date, ''), ?)
                WHERE id = ?
              `)
              .run(today, String(body.fitmentRowId));
            updatedCount = Number(info.changes || 0);
          } else if (sub.brand && sub.model) {
            const exact = db
              .prepare(`
                UPDATE fitment_rows
                SET fitment_verified = 'Yes',
                    status = 'Active',
                    verified_date = COALESCE(NULLIF(verified_date, ''), ?)
                WHERE LOWER(TRIM(brand)) = LOWER(TRIM(?))
                  AND LOWER(TRIM(model)) = LOWER(TRIM(?))
              `)
              .run(today, sub.brand, sub.model);
            updatedCount = Number(exact.changes || 0);

            if (updatedCount === 0 && body.createIfMissing !== false) {
              const kits = db.prepare('SELECT sku, price FROM kits LIMIT 1').get();
              const sku = body.kitSku || kits?.sku || 'KIT-TM-LRG-ORG-STD';
              const kitRow = db.prepare('SELECT price FROM kits WHERE sku = ?').get(sku);
              const price = Number(body.kitPrice || kitRow?.price || kits?.price || 459.27);
              createdId = `fit-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
              const parsedYear = Number(sub.year);
              const yearStart =
                Number.isFinite(parsedYear) && parsedYear > 1950 ? parsedYear : 2020;

              db.prepare(`
                INSERT INTO fitment_rows (
                  id, brand, series, series_family, model, year_start, year_end,
                  tractor_type, rops_profile, rops_width, rops_angle, canopy_product,
                  mount_type, top_size, top_color_default, bracket_profile, kit_sku,
                  kit_price, fitment_verified, status, verified_date, notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
                createdId,
                String(sub.brand).trim(),
                String(body.series || 'Verified Customer Model').trim(),
                '',
                String(sub.model).trim(),
                yearStart,
                'present',
                'Compact',
                String(body.ropsProfile || '3x2 Rectangular'),
                '',
                'Standard',
                'Top Mount',
                'Top Mount',
                'Large',
                'Orange',
                String(body.bracketProfile || 'Standard ROPS'),
                sku,
                price,
                'Yes',
                'Active',
                today,
                `Verified from submission ${id}${sub.serial_number ? ` (SN: ${sub.serial_number})` : ''}`
              );
            }
          }

          db.prepare('UPDATE submissions SET status = ? WHERE id = ?').run('resolved', id);
          return sendJson(res, 200, {
            ok: true,
            updatedCount,
            createdId,
            snapshot: getStorefrontSnapshot(),
          });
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
          if (!dealershipName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
            return sendJson(res, 400, {
              error: 'Dealership name, valid email, and password (10+ characters) are required.',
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

        if (req.method === 'PATCH' && rawPathname.startsWith('/api/admin/dealers/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/dealers/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid dealer ID is required' });
          }
          const existing = db.prepare('SELECT * FROM dealers WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Dealer account not found' });
          const body = await readBody(req);
          if (body.password && String(body.password).length < 10) {
            return sendJson(res, 400, {
              error: 'Dealer password must be at least 10 characters.',
            });
          }
          const nextHash =
            body.password && String(body.password).length >= 10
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

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/dealers/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/dealers/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid dealer ID is required' });
          }
          db.prepare('DELETE FROM dealers WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true });
        }

        // Dealer Locator Directory management
        if (req.method === 'GET' && pathname === '/api/admin/dealer-locations') {
          const locations = db
            .prepare(
              'SELECT id, name, state, city, zip, address, phone, brands_carried AS brandsCarried, active, created_at AS createdAt FROM dealer_locations ORDER BY state ASC, city ASC, name ASC'
            )
            .all()
            .map((loc) => ({ ...loc, active: Boolean(loc.active) }));
          return sendJson(res, 200, { locations });
        }

        if (req.method === 'POST' && pathname === '/api/admin/dealer-locations') {
          const body = await readBody(req);
          const name = String(body.name || '').trim();
          const state = String(body.state || '').trim().toUpperCase();
          const city = String(body.city || '').trim();
          const zip = String(body.zip || '').trim();
          if (!name || !state || !city) {
            return sendJson(res, 400, {
              error: 'Dealership name, city, and state are required.',
            });
          }
          const id = `loc-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
          db.prepare(`
            INSERT INTO dealer_locations (
              id, name, state, city, zip, address, phone, brands_carried, active, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            id,
            name,
            state,
            city,
            zip,
            String(body.address || '').trim(),
            String(body.phone || '').trim(),
            String(body.brandsCarried || '').trim(),
            body.active === false ? 0 : 1,
            new Date().toISOString()
          );
          return sendJson(res, 201, { ok: true, id, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'PATCH' && rawPathname.startsWith('/api/admin/dealer-locations/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/dealer-locations/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid dealer location ID is required' });
          }
          const existing = db.prepare('SELECT * FROM dealer_locations WHERE id = ?').get(id);
          if (!existing) return sendJson(res, 404, { error: 'Dealer location not found' });
          const body = await readBody(req);
          db.prepare(`
            UPDATE dealer_locations SET
              name = ?, state = ?, city = ?, zip = ?, address = ?, phone = ?, brands_carried = ?, active = ?
            WHERE id = ?
          `).run(
            body.name !== undefined ? String(body.name).trim() : existing.name,
            body.state !== undefined ? String(body.state).trim().toUpperCase() : existing.state,
            body.city !== undefined ? String(body.city).trim() : existing.city,
            body.zip !== undefined ? String(body.zip).trim() : existing.zip,
            body.address !== undefined ? String(body.address).trim() : existing.address,
            body.phone !== undefined ? String(body.phone).trim() : existing.phone,
            body.brandsCarried !== undefined
              ? String(body.brandsCarried).trim()
              : existing.brands_carried,
            body.active !== undefined ? (body.active ? 1 : 0) : existing.active,
            id
          );
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        if (req.method === 'DELETE' && rawPathname.startsWith('/api/admin/dealer-locations/')) {
          const id = matchSingleParam(rawPathname, '/api/admin/dealer-locations/');
          if (id === undefined || id === null) {
            return sendJson(res, 400, { error: 'Valid dealer location ID is required' });
          }
          db.prepare('DELETE FROM dealer_locations WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        // Export / Reset
        if (req.method === 'GET' && pathname === '/api/admin/export') {
          return sendJson(res, 200, getStorefrontSnapshot());
        }

        if (req.method === 'POST' && pathname === '/api/admin/reset') {
          seedDatabase({ force: true });
          return sendJson(res, 200, { ok: true, snapshot: getStorefrontSnapshot() });
        }

        sendJson(res, 404, { error: 'Admin endpoint not found' });
        return true;
      }

      // --- UPLOADS ---
      if (req.method === 'GET' && rawPathname.startsWith('/uploads/')) {
        const relName = matchSingleParam(rawPathname, '/uploads/');
        if (relName === undefined || relName === null) {
          sendJson(res, 400, { error: 'Invalid upload filename' });
          return true;
        }
        const rel = path.basename(relName);
        const filePath = path.join(UPLOADS_DIR, rel);
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          serveStaticFile(res, filePath, { uploadsOnly: true });
          return true;
        }
        sendJson(res, 404, { error: 'Upload not found' });
        return true;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'API route not found' });
        return true;
      }

      return false;
    } catch (err) {
      console.error('Server error:', err);
      const status =
        err?.statusCode ||
        (err?.message === 'Payload too large'
          ? 413
          : err?.message === 'Invalid JSON body'
          ? 400
          : 500);
      sendJson(res, status, { error: err.message || 'Internal server error' });
      return true;
    }
  }

export function createApiMiddleware() {
  assertProductionSecrets();
  initSchema();
  seedDatabase();

  return async (req, res, next) => {
    const handled = await handleApiAndUploads(req, res);
    if (!handled && typeof next === 'function') {
      next();
    }
  };
}

export function createServer() {
  assertProductionSecrets();
  initSchema();
  seedDatabase();

  return http.createServer(async (req, res) => {
    const handled = await handleApiAndUploads(req, res);
    if (handled) return;

    try {
      const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
      const pathname = decodeURIComponent(parsedUrl.pathname);

      if (fs.existsSync(DIST_DIR)) {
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
    } catch {
      sendJson(res, 400, { error: 'Malformed URL path' });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`Tractorcanopz backend listening on http://localhost:${PORT}`);
  });
}
