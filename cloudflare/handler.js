import {
  SEED_CATEGORIES,
  STATIC_DEFAULTS,
  buildProductTags,
  buildSeedModelPages,
  buildSeedSeriesPages,
} from '../server/seedData.js';
import { rowMatchesYear, slugify } from '../src/data/fitmentDatabase.js';

const STORAGE_BUCKET = 'tractorcanopz-media';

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

const INSECURE_SECRETS = new Set([
  '',
  'change-me-random-secret',
  'tractorcanopz-local-dev-secret-change-in-prod-2026',
]);

const INSECURE_PASSWORDS = new Set(['', 'change-me-strong-password']);

const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// Best-effort per-isolate rate limiter (use Cloudflare WAF Rate Limiting rules in dashboard for global edge enforcement)
const rateLimitBuckets = new Map();

function checkRateLimit(bucketKey, maxAttempts, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (rateLimitBuckets.size > 3000) {
    for (const [k, list] of rateLimitBuckets.entries()) {
      const kept = list.filter((t) => t > cutoff);
      if (kept.length === 0) rateLimitBuckets.delete(k);
      else rateLimitBuckets.set(k, kept);
    }
  }
  const existing = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > cutoff);
  if (existing.length >= maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((existing[0] + windowMs - now) / 1000));
    rateLimitBuckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSec };
  }
  existing.push(now);
  rateLimitBuckets.set(bucketKey, existing);
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(request) {
  return String(
    request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0] ||
      'unknown'
  ).trim();
}

function getAllowedOrigin(request, env) {
  const origin = String(request.headers.get('origin') || '').trim();
  if (!origin) return null;
  const envOrigins = String(env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (envOrigins.includes(origin)) return origin;
  try {
    const reqOrigin = new URL(request.url).origin;
    if (origin === reqOrigin) return origin;
  } catch {
    // ignore
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return null;
}

function getCorsHeaders(request, env) {
  const allowed = getAllowedOrigin(request, env);
  if (!allowed) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    Vary: 'Origin',
  };
}

function jsonResponse(request, env, status, data, extraHeaders = {}) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    ...BASE_SECURITY_HEADERS,
    ...getCorsHeaders(request, env),
  });
  for (const [k, v] of Object.entries(extraHeaders)) {
    if (v !== undefined && v !== null) headers.set(k, String(v));
  }
  return new Response(JSON.stringify(data), { status, headers });
}

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function validateEnv(env) {
  const supabaseUrl = String(env.SUPABASE_URL || '')
    .trim()
    .replace(/\/(rest|storage)\/v1\/?.*$/i, '')
    .replace(/\/+$/, '');
  const serviceRoleKey = String(
    env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || ''
  ).trim();
  const jwtSecret = String(env.JWT_SECRET || '').trim();
  if (!supabaseUrl || !serviceRoleKey) {
    throw new HttpError(500, 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.');
  }
  if (!jwtSecret || INSECURE_SECRETS.has(jwtSecret) || jwtSecret.length < 32) {
    throw new HttpError(500, 'JWT_SECRET must be configured with at least 32 characters.');
  }
  return { supabaseUrl, serviceRoleKey, jwtSecret };
}

function buildSupabaseAuthHeaders(serviceRoleKey, extra = {}) {
  const headers = {
    apikey: serviceRoleKey,
    ...extra,
  };
  // Legacy JWT service_role keys require Authorization Bearer; new sb_secret_ keys must use apikey only.
  if (!serviceRoleKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

function randomHex(byteCount) {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function base64UrlEncodeBytes(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlEncodeStr(str) {
  return base64UrlEncodeBytes(textEncoder.encode(str));
}

function base64UrlDecodeToStr(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return textDecoder.decode(bytes);
}

async function timingSafeStrEqual(a, b) {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', textEncoder.encode(String(a))),
    crypto.subtle.digest('SHA-256', textEncoder.encode(String(b))),
  ]);
  const arrA = new Uint8Array(hashA);
  const arrB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < arrA.length; i += 1) {
    diff |= arrA[i] ^ arrB[i];
  }
  return diff === 0;
}

async function signJwt(payload, secret, ttlSeconds = 60 * 60 * 24) {
  const header = base64UrlEncodeStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncodeStr(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
    })
  );
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, textEncoder.encode(`${header}.${body}`));
  return `${header}.${body}.${base64UrlEncodeBytes(new Uint8Array(sigBuf))}`;
}

async function verifyJwt(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedBuf = await crypto.subtle.sign(
    'HMAC',
    key,
    textEncoder.encode(`${header}.${body}`)
  );
  const expectedSig = base64UrlEncodeBytes(new Uint8Array(expectedBuf));
  if (!(await timingSafeStrEqual(sig, expectedSig))) return null;
  try {
    const parsed = JSON.parse(base64UrlDecodeToStr(body));
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function hashPasswordWeb(password) {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const iterations = 100000;
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${iterations}$${bytesToHex(saltBytes)}$${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyPasswordWeb(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.startsWith('pbkdf2_sha256$')) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 4) return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const keyHex = parts[3];
  if (!Number.isInteger(iterations) || iterations < 10000 || !saltHex || !keyHex) {
    return false;
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    (keyHex.length / 2) * 8
  );
  const derivedHex = bytesToHex(new Uint8Array(derived));
  return timingSafeStrEqual(derivedHex, keyHex);
}

function parseCookies(request) {
  const header = String(request.headers.get('cookie') || '');
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function buildAuthCookie(name, token, request, maxAgeSeconds = 60 * 60 * 24) {
  const isHttps =
    request.url.startsWith('https://') ||
    String(request.headers.get('x-forwarded-proto') || '').toLowerCase() === 'https';
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function clearAuthCookie(name, request) {
  return buildAuthCookie(name, '', request, 0);
}

function extractToken(request, cookieName) {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(request);
  return cookies[cookieName] || '';
}

async function requireAdmin(request, env) {
  const { jwtSecret } = validateEnv(env);
  const token = extractToken(request, 'tc_admin_token');
  if (!token) return { ok: false, error: 'Missing admin authentication token.' };
  const payload = await verifyJwt(token, jwtSecret);
  if (!payload || payload.role !== 'admin') {
    return { ok: false, error: 'Invalid or expired admin token.' };
  }
  return { ok: true, session: payload };
}

async function requireDealer(request, env) {
  const { jwtSecret } = validateEnv(env);
  const token = extractToken(request, 'tc_dealer_token');
  if (!token) return { ok: false, error: 'Missing dealer authentication token.' };
  const payload = await verifyJwt(token, jwtSecret);
  if (!payload || payload.role !== 'dealer') {
    return { ok: false, error: 'Invalid or expired dealer token.' };
  }
  return { ok: true, session: payload };
}

async function verifyAdminCredentials(env, emailInput, passwordInput) {
  const envEmail = String(env.ADMIN_EMAIL || '').trim();
  const envPassword = String(env.ADMIN_PASSWORD || '');
  const envName = String(env.ADMIN_NAME || 'Tractorcanopz Admin').trim();
  if (!envEmail || !envPassword || INSECURE_PASSWORDS.has(envPassword) || envPassword.length < 10) {
    return {
      ok: false,
      error: 'Administrator credentials are not securely configured on the server.',
    };
  }
  const okEmail = await timingSafeStrEqual(
    String(emailInput || '').trim().toLowerCase(),
    envEmail.toLowerCase()
  );
  const okPass = await timingSafeStrEqual(String(passwordInput || ''), envPassword);
  if (okEmail && okPass) {
    return {
      ok: true,
      user: { email: envEmail, name: envName, role: 'admin' },
    };
  }
  return { ok: false, error: 'Invalid admin email or password.' };
}

async function readJsonBody(request, maxBytes = DEFAULT_BODY_MAX_BYTES) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > maxBytes) {
    throw new HttpError(413, 'Payload too large');
  }
  const buf = await request.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    throw new HttpError(413, 'Payload too large');
  }
  if (buf.byteLength === 0) return {};
  try {
    return JSON.parse(textDecoder.decode(buf));
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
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

function hasValidRasterSignature(mime, bytes) {
  if (!bytes || bytes.length < 12) return false;
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === 'image/png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mime === 'image/webp') {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    return riff === 'RIFF' && webp === 'WEBP';
  }
  return false;
}

async function uploadBase64ToSupabaseStorage(env, dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) return null;
  const mime = match[1].trim().toLowerCase();
  const ext = UPLOAD_MIME_EXT[mime];
  if (!ext) return null;

  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  if (bytes.length === 0 || bytes.length > MAX_UPLOAD_PHOTO_BYTES) return null;
  if (!hasValidRasterSignature(mime, bytes)) return null;

  const { supabaseUrl, serviceRoleKey } = validateEnv(env);
  const safeName = `${Date.now()}-${randomHex(6)}${ext}`;
  const res = await fetch(`${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${safeName}`, {
    method: 'POST',
    headers: buildSupabaseAuthHeaders(serviceRoleKey, {
      'Content-Type': mime === 'image/jpg' ? 'image/jpeg' : mime,
      'x-upsert': 'false',
    }),
    body: bytes,
  });
  if (!res.ok) {
    throw new HttpError(502, 'Failed to store uploaded photo in Supabase Storage.');
  }
  return `/uploads/${safeName}`;
}

async function resolveSafeImageValue(env, raw, fallback = '') {
  if (raw === undefined || raw === null) return fallback;
  const text = String(raw).trim();
  if (!text) return '';
  if (text.startsWith('data:')) {
    const uploaded = await uploadBase64ToSupabaseStorage(env, text);
    if (!uploaded) {
      throw new HttpError(
        400,
        'Invalid image upload. Only JPG, PNG, and WebP images up to 4MB are supported.'
      );
    }
    return uploaded;
  }
  const safe = sanitizeSafeUrl(text, { allowRelative: true, httpsOnly: false });
  if (safe === null) {
    throw new HttpError(400, 'Invalid image URL or path.');
  }
  return safe;
}

async function savePhotoList(env, rawPhotos) {
  const saved = [];
  if (!Array.isArray(rawPhotos)) return saved;
  for (const item of rawPhotos.slice(0, 3)) {
    if (typeof item === 'object' && item?.dataUrl) {
      const savedUrl = await uploadBase64ToSupabaseStorage(env, item.dataUrl);
      if (savedUrl) {
        const cleanName = String(item.name || 'photo.jpg').split(/[\\/]/).pop().slice(0, 80);
        saved.push({ name: cleanName, url: savedUrl });
      }
    } else if (typeof item === 'string' && item.trim()) {
      const safeRef = item.trim();
      const validUploadRef = /^\/uploads\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(safeRef);
      const base = safeRef.split(/[\\/]/).pop().slice(0, 80);
      saved.push({ name: base, url: validUploadRef ? safeRef : null });
    }
  }
  return saved;
}

async function sbRequest(env, pathAndQuery, options = {}) {
  const { supabaseUrl, serviceRoleKey } = validateEnv(env);
  const headers = new Headers(
    buildSupabaseAuthHeaders(serviceRoleKey, {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    })
  );
  const res = await fetch(`${supabaseUrl}/rest/v1/${pathAndQuery}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new HttpError(502, `Supabase query error (${res.status}): ${errText || res.statusText}`);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function sbCount(env, table) {
  const { supabaseUrl, serviceRoleKey } = validateEnv(env);
  const res = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*`, {
    method: 'HEAD',
    headers: buildSupabaseAuthHeaders(serviceRoleKey, {
      Prefer: 'count=exact',
    }),
  });
  if (!res.ok) return 0;
  const range = res.headers.get('content-range') || '';
  const totalStr = range.split('/')[1];
  const n = Number(totalStr);
  return Number.isFinite(n) ? n : 0;
}

function parseJsonSafe(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function mapProductRow(p) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    subCategory: p.sub_category || '',
    regularPrice: p.regular_price !== null ? Number(p.regular_price) : null,
    salePrice: p.sale_price !== null ? Number(p.sale_price) : null,
    isNew: Boolean(p.is_new),
    onSale: Boolean(p.on_sale),
    featuredOnHome: Boolean(p.featured_on_home),
    rating: Number(p.rating ?? 5.0),
    image: p.image,
    gallery: parseJsonSafe(p.gallery_json, [p.image]),
    alt: p.alt || '',
    videoUrl: p.video_url || '',
    videoTitle: p.video_title || '',
    shortDesc: p.short_desc || '',
    descriptionTab: p.description_tab || '',
    specs: parseJsonSafe(p.specs_json, []),
    weight: p.weight,
    dimensions: p.dimensions,
    colors: p.colors_json ? parseJsonSafe(p.colors_json, undefined) : undefined,
    colorHex: p.color_hex || '#DF5A16',
    accentHex: p.accent_hex || '#292929',
    tags: parseJsonSafe(p.tags_json, []),
    sku: p.sku || String(p.id).toUpperCase(),
    stockStatus: p.stock_status || 'In Stock',
    leadTimeDays: Number(p.lead_time_days || 3),
    fitmentNotes: p.fitment_notes || '',
    includedItems: parseJsonSafe(p.included_items_json, []),
    installNotes: p.install_notes || '',
    warrantyText: p.warranty_text || '',
    shippingText: p.shipping_text || '',
  };
}

async function getStorefrontSnapshot(env) {
  const [
    brandRows,
    categoryRows,
    productRows,
    kitRows,
    componentRows,
    fitmentRows,
    seriesRows,
    modelRows,
    settingRows,
    locationRows,
  ] = await Promise.all([
    sbRequest(env, 'brands?select=*&order=sort_order.asc,name.asc'),
    sbRequest(env, 'categories?select=*&order=sort_order.asc,name.asc'),
    sbRequest(env, 'products?select=*&order=sort_order.asc,name.asc'),
    sbRequest(env, 'kits?select=*&order=sku.asc'),
    sbRequest(env, 'components?select=*&order=component_type.desc,component_id.asc'),
    sbRequest(env, 'fitment_rows?select=*&order=created_at.asc,id.asc'),
    sbRequest(env, 'series_pages?select=*&order=priority_tier.asc,brand.asc,series.asc'),
    sbRequest(env, 'model_pages?select=*&order=brand.asc,model.asc'),
    sbRequest(env, 'site_settings?select=*'),
    sbRequest(env, 'dealer_locations?select=*&active=eq.true&order=state.asc,city.asc,name.asc'),
  ]);

  const settingsMap = new Map((settingRows || []).map((s) => [s.key, s.value_json]));

  const brands = {};
  const brandOrder = [];
  for (const b of brandRows || []) {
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
  }

  const categories = (categoryRows || []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    group: c.group_name,
    tagPattern: c.tag_pattern,
    showInNav: Boolean(c.show_in_nav),
  }));

  const products = (productRows || []).map(mapProductRow);

  const kitMetadata = {};
  for (const k of kitRows || []) {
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
      price: Number(k.price || 0),
      leadTimeDays: Number(k.lead_time_days || 3),
      catalogProductId: k.catalog_product_id,
    };
  }

  const components = (componentRows || []).map((c) => ({
    ...c,
    weight_lbs: Number(c.weight_lbs || 0),
    price: Number(c.price || 0),
    wholesale_price: Number(c.wholesale_price || 0),
    in_stock: Boolean(c.in_stock),
  }));

  const fitment = (fitmentRows || []).map((r) => ({
    ...r,
    kit_price: Number(r.kit_price || 0),
  }));

  const seriesPages = (seriesRows || []).map((sp) => ({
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

  const modelPages = (modelRows || []).map((mp) => ({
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

  const dealerLocations = (locationRows || []).map((loc) => ({
    id: loc.id,
    name: loc.name,
    state: loc.state,
    city: loc.city,
    zip: loc.zip,
    address: loc.address,
    phone: loc.phone,
    brandsCarried: loc.brands_carried || '',
    active: Boolean(loc.active),
    createdAt: loc.created_at,
  }));

  return {
    companyInfo: {
      ...STATIC_DEFAULTS.COMPANY_INFO,
      ...(parseJsonSafe(settingsMap.get('companyInfo'), {}) || {}),
    },
    heroSlides: parseJsonSafe(settingsMap.get('heroSlides'), STATIC_DEFAULTS.HERO_SLIDES),
    aboutParagraphs: parseJsonSafe(
      settingsMap.get('aboutParagraphs'),
      STATIC_DEFAULTS.ABOUT_PARAGRAPHS
    ),
    testimonials: parseJsonSafe(settingsMap.get('testimonials'), STATIC_DEFAULTS.TESTIMONIALS),
    faqGroups: parseJsonSafe(settingsMap.get('faqGroups'), STATIC_DEFAULTS.FAQ_GROUPS),
    installationGuides: parseJsonSafe(
      settingsMap.get('installationGuides'),
      STATIC_DEFAULTS.INSTALLATION_GUIDES
    ),
    termsSections: parseJsonSafe(settingsMap.get('termsSections'), STATIC_DEFAULTS.TERMS_SECTIONS),
    brands,
    brandOrder,
    categories,
    products,
    fitmentRows: fitment,
    kitMetadata,
    components,
    seriesPages,
    modelPages,
    dealerLocations,
  };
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

function maskStreetAddress(rawAddress) {
  const text = String(rawAddress || '').trim();
  if (!text) return '';
  return '•••• (Street address masked for privacy)';
}

async function resetSupabaseCatalog(env) {
  const brandRows = STATIC_DEFAULTS.BRAND_ORDER.map((name, idx) => {
    const b = STATIC_DEFAULTS.BRAND_CONFIG[name];
    return b
      ? {
          name: b.name,
          slug: b.slug,
          accent_hex: b.accentHex,
          default_color: b.defaultColor,
          tagline: b.tagline,
          logo_url: b.logoUrl || '',
          show_in_nav: b.showInNav !== false,
          sort_order: idx,
        }
      : null;
  }).filter(Boolean);

  const categoryRows = SEED_CATEGORIES.map((c, idx) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    group_name: c.group,
    tag_pattern: c.tagPattern || '',
    show_in_nav: c.showInNav !== false,
    sort_order: idx,
  }));

  const componentRows = STATIC_DEFAULTS.COMPONENTS_CATALOG.map((comp) => ({
    component_id: comp.component_id,
    component_type: comp.component_type,
    size: comp.size || '',
    color: comp.color || '',
    color_hex: comp.color_hex || '',
    profile: comp.profile || '',
    description: comp.description || '',
    dimensions: comp.dimensions || '',
    weight_lbs: Number(comp.weight_lbs || 0),
    price: Number(comp.price || 0),
    wholesale_price: Number(comp.wholesale_price || 0),
    in_stock: Boolean(comp.in_stock),
    lead_time_days: Number(comp.lead_time_days || 3),
    notes: comp.notes || '',
  }));

  const kitRows = Object.values(STATIC_DEFAULTS.KIT_METADATA).map((k) => ({
    sku: k.sku,
    title: k.title,
    plain_description: k.plainDescription,
    top_label: k.topLabel,
    bracket_label: k.bracketLabel,
    image: k.image,
    bracket_image: k.bracketImage,
    weight: k.weight || '60 lbs',
    dimensions: k.dimensions || '60 × 45 × 3 in',
    price: Number(k.price || 0),
    lead_time_days: Number(k.leadTimeDays || 3),
    catalog_product_id: k.catalogProductId || null,
  }));

  const fitmentRows = STATIC_DEFAULTS.FITMENT_ROWS.map((r) => ({
    id: r.id,
    brand: r.brand,
    series: r.series,
    series_family: r.series_family || '',
    model: r.model,
    year_start: Number(r.year_start),
    year_end: String(r.year_end),
    tractor_type: r.tractor_type || 'Compact',
    rops_profile: r.rops_profile || '[VERIFY]',
    rops_width: r.rops_width || '[VERIFY]',
    rops_angle: r.rops_angle || 'Standard',
    canopy_product: r.canopy_product || '',
    mount_type: r.mount_type || 'Side Mount',
    top_size: r.top_size || 'Large',
    top_color_default: r.top_color_default || 'Orange',
    bracket_profile: r.bracket_profile || 'Standard ROPS',
    kit_sku: r.kit_sku || '',
    kit_price: Number(r.kit_price || 0),
    fitment_verified: r.fitment_verified || 'No',
    status: r.status || 'Active',
    verified_date: r.verified_date || '',
    notes: r.notes || '',
  }));

  const seriesRows = buildSeedSeriesPages().map((sp) => ({
    slug: sp.slug,
    brand: sp.brand,
    series: sp.series,
    seo_title: sp.seoTitle,
    meta_description: sp.metaDescription,
    why_copy: sp.whyCopy,
    does_not_fit: sp.doesNotFit,
    faqs_json: sp.faqs,
    priority_tier: sp.priorityTier,
  }));

  const modelRows = buildSeedModelPages().map((mp) => ({
    slug: mp.slug,
    brand: mp.brand,
    model: mp.model,
    hp: mp.hp,
    rops_label: mp.ropsLabel,
    seo_title: mp.seoTitle,
    meta_description: mp.metaDescription,
    hero_copy: mp.heroCopy,
    specs_json: mp.specs,
    box_items_json: mp.boxItems,
    faqs_json: mp.faqs,
  }));

  const productRows = STATIC_DEFAULTS.PRODUCTS.map((p, idx) => ({
    id: p.id,
    slug: p.slug || slugify(p.name),
    name: p.name,
    brand: p.brand,
    category: p.category,
    sub_category: p.subCategory || '',
    regular_price: p.regularPrice,
    sale_price: p.salePrice,
    is_new: Boolean(p.isNew),
    on_sale: Boolean(p.onSale),
    featured_on_home: Boolean(p.featuredOnHome),
    rating: Number(p.rating || 5.0),
    image: p.image,
    gallery_json: p.gallery || [p.image],
    alt: p.alt || p.name,
    video_url: p.videoUrl || '',
    video_title: p.videoTitle || '',
    short_desc: p.shortDesc || '',
    description_tab: p.descriptionTab || '',
    specs_json: p.specs || [],
    weight: p.weight || null,
    dimensions: p.dimensions || null,
    colors_json: p.colors || null,
    color_hex: p.colorHex || '#DF5A16',
    accent_hex: p.accentHex || '#292929',
    tags_json: buildProductTags(p),
    sort_order: idx,
    sku: p.sku || p.id.toUpperCase(),
    stock_status: p.stockStatus || 'In Stock',
    lead_time_days: Number(p.leadTimeDays || 3),
    fitment_notes: p.fitmentNotes || '',
    included_items_json: p.includedItems || [],
    install_notes: p.installNotes || '',
    warranty_text: p.warrantyText || '',
    shipping_text: p.shippingText || '',
  }));

  const settingRows = [
    { key: 'companyInfo', value_json: STATIC_DEFAULTS.COMPANY_INFO },
    { key: 'heroSlides', value_json: STATIC_DEFAULTS.HERO_SLIDES },
    { key: 'aboutParagraphs', value_json: STATIC_DEFAULTS.ABOUT_PARAGRAPHS },
    { key: 'testimonials', value_json: STATIC_DEFAULTS.TESTIMONIALS },
    { key: 'faqGroups', value_json: STATIC_DEFAULTS.FAQ_GROUPS },
    { key: 'installationGuides', value_json: STATIC_DEFAULTS.INSTALLATION_GUIDES },
    { key: 'termsSections', value_json: STATIC_DEFAULTS.TERMS_SECTIONS },
  ];

  const locationRows = (STATIC_DEFAULTS.DEALER_LOCATIONS || []).map((loc) => ({
    id: loc.id,
    name: loc.name,
    state: loc.state || '',
    city: loc.city || '',
    zip: loc.zip || '',
    address: loc.address || '',
    phone: loc.phone || '',
    brands_carried: loc.brandsCarried || '',
    active: loc.active !== false,
  }));

  const mergeHeaders = { Prefer: 'resolution=merge-duplicates' };
  await Promise.all([
    sbRequest(env, 'brands', { method: 'POST', headers: mergeHeaders, body: brandRows }),
    sbRequest(env, 'categories', { method: 'POST', headers: mergeHeaders, body: categoryRows }),
    sbRequest(env, 'components', { method: 'POST', headers: mergeHeaders, body: componentRows }),
    sbRequest(env, 'kits', { method: 'POST', headers: mergeHeaders, body: kitRows }),
    sbRequest(env, 'fitment_rows', { method: 'POST', headers: mergeHeaders, body: fitmentRows }),
    sbRequest(env, 'series_pages', { method: 'POST', headers: mergeHeaders, body: seriesRows }),
    sbRequest(env, 'model_pages', { method: 'POST', headers: mergeHeaders, body: modelRows }),
    sbRequest(env, 'products', { method: 'POST', headers: mergeHeaders, body: productRows }),
    sbRequest(env, 'site_settings', { method: 'POST', headers: mergeHeaders, body: settingRows }),
    sbRequest(env, 'dealer_locations', { method: 'POST', headers: mergeHeaders, body: locationRows }),
  ]);
}

export async function handleApiAndUploadsRequest(request, env) {
  if (request.method === 'OPTIONS') {
    const allowed = getAllowedOrigin(request, env);
    if (!allowed && request.headers.get('origin')) {
      return new Response(null, { status: 403, headers: { ...BASE_SECURITY_HEADERS, Vary: 'Origin' } });
    }
    return new Response(null, {
      status: 204,
      headers: { ...BASE_SECURITY_HEADERS, ...getCorsHeaders(request, env) },
    });
  }

  let parsedUrl;
  let rawPathname;
  let pathname;
  try {
    parsedUrl = new URL(request.url);
    rawPathname = parsedUrl.pathname;
    pathname = decodeURIComponent(rawPathname);
  } catch {
    return jsonResponse(request, env, 400, { error: 'Malformed URL path' });
  }

  if (!rawPathname.startsWith('/api/') && !rawPathname.startsWith('/uploads/')) {
    return null;
  }

  try {
    // --- PUBLIC UPLOADS PROXY FROM SUPABASE STORAGE ---
    if (request.method === 'GET' && rawPathname.startsWith('/uploads/')) {
      const relName = matchSingleParam(rawPathname, '/uploads/');
      if (!relName || !/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(relName)) {
        return jsonResponse(request, env, 400, { error: 'Invalid upload filename' });
      }
      const extMatch = relName.toLowerCase().match(/\.(jpg|jpeg|png|webp)$/);
      const mime = UPLOAD_SERVE_MIME[`.${extMatch[1]}`];
      const { supabaseUrl } = validateEnv(env);
      const storageRes = await fetch(
        `${supabaseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/${encodeURIComponent(relName)}`
      );
      if (!storageRes.ok) {
        return jsonResponse(request, env, 404, { error: 'Upload not found' });
      }
      return new Response(storageRes.body, {
        status: 200,
        headers: {
          'Content-Type': mime,
          ...BASE_SECURITY_HEADERS,
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    // --- PUBLIC API ---
    if (request.method === 'GET' && pathname === '/api/health') {
      const [brands, categories, products, fitmentRows, seriesPages, modelPages, orders, submissions] =
        await Promise.all([
          sbCount(env, 'brands'),
          sbCount(env, 'categories'),
          sbCount(env, 'products'),
          sbCount(env, 'fitment_rows'),
          sbCount(env, 'series_pages'),
          sbCount(env, 'model_pages'),
          sbCount(env, 'orders'),
          sbCount(env, 'submissions'),
        ]);
      return jsonResponse(request, env, 200, {
        ok: true,
        db: 'supabase',
        counts: {
          brands,
          categories,
          products,
          fitmentRows,
          seriesPages,
          modelPages,
          orders,
          submissions,
        },
      });
    }

    if (request.method === 'GET' && pathname === '/api/storefront') {
      return jsonResponse(request, env, 200, await getStorefrontSnapshot(env));
    }

    if (request.method === 'GET' && pathname === '/api/fitment') {
      const brand = parsedUrl.searchParams.get('brand');
      const series = parsedUrl.searchParams.get('series');
      const year = parsedUrl.searchParams.get('year');
      const model = parsedUrl.searchParams.get('model');
      const verified = parsedUrl.searchParams.get('verified');

      let rows = await sbRequest(env, 'fitment_rows?select=*&order=created_at.asc,id.asc');
      if (brand) rows = rows.filter((r) => r.brand.toLowerCase() === brand.toLowerCase());
      if (series) rows = rows.filter((r) => r.series.toLowerCase() === series.toLowerCase());
      if (model) rows = rows.filter((r) => r.model.toLowerCase().includes(model.toLowerCase()));
      if (verified) rows = rows.filter((r) => r.fitment_verified === verified);
      if (year) rows = rows.filter((r) => rowMatchesYear(r, year));
      return jsonResponse(request, env, 200, { count: rows.length, rows });
    }

    if (request.method === 'GET' && rawPathname.startsWith('/api/series/')) {
      const slug = matchSingleParam(rawPathname, '/api/series/');
      if (!slug) return jsonResponse(request, env, 400, { error: 'Valid series slug is required' });
      const rows = await sbRequest(
        env,
        `series_pages?slug=eq.${encodeURIComponent(slug)}&select=*&limit=1`
      );
      const sp = rows?.[0];
      if (!sp) return jsonResponse(request, env, 404, { error: 'Series page not found' });
      const fitRows = await sbRequest(
        env,
        `fitment_rows?brand=eq.${encodeURIComponent(sp.brand)}&series=eq.${encodeURIComponent(
          sp.series
        )}&select=*`
      );
      return jsonResponse(request, env, 200, {
        ...sp,
        seoTitle: sp.seo_title,
        metaDescription: sp.meta_description,
        whyCopy: sp.why_copy,
        doesNotFit: sp.does_not_fit,
        priorityTier: sp.priority_tier,
        faqs: parseJsonSafe(sp.faqs_json, []),
        models: fitRows || [],
      });
    }

    if (request.method === 'GET' && rawPathname.startsWith('/api/models/')) {
      const slug = matchSingleParam(rawPathname, '/api/models/');
      if (!slug) return jsonResponse(request, env, 400, { error: 'Valid model slug is required' });
      const rows = await sbRequest(
        env,
        `model_pages?slug=eq.${encodeURIComponent(slug)}&select=*&limit=1`
      );
      const mp = rows?.[0];
      if (!mp) return jsonResponse(request, env, 404, { error: 'Model page not found' });
      return jsonResponse(request, env, 200, {
        ...mp,
        ropsLabel: mp.rops_label,
        seoTitle: mp.seo_title,
        metaDescription: mp.meta_description,
        heroCopy: mp.hero_copy,
        specs: parseJsonSafe(mp.specs_json, []),
        boxItems: parseJsonSafe(mp.box_items_json, []),
        faqs: parseJsonSafe(mp.faqs_json, []),
      });
    }

    if (request.method === 'POST' && pathname === '/api/fitment/verify') {
      const body = await readJsonBody(request, PUBLIC_SUBMISSION_MAX_BYTES);
      if (!body.name || !body.email) {
        return jsonResponse(request, env, 400, { error: 'Name and email are required.' });
      }
      const savedPhotos = await savePhotoList(env, body.photos);
      const id = `sub-${Date.now().toString(36)}-${randomHex(2)}`;
      const createdAt = new Date().toISOString();
      await sbRequest(env, 'submissions', {
        method: 'POST',
        body: {
          id,
          type: 'fitment_verification',
          name: String(body.name),
          email: String(body.email),
          phone: String(body.phone || ''),
          brand: String(body.brand || ''),
          model: String(body.model || ''),
          year: String(body.year || ''),
          serial_number: String(body.serialNumber || ''),
          notes: String(body.notes || ''),
          photos_json: savedPhotos,
          payload_json: { ...body, photos: savedPhotos },
          status: 'new',
          created_at: createdAt,
        },
      });
      return jsonResponse(request, env, 201, { ok: true, id, photos: savedPhotos, createdAt });
    }

    if (request.method === 'GET' && pathname === '/api/dealer-locations') {
      const stateFilter = String(parsedUrl.searchParams.get('state') || '').trim().toUpperCase();
      const zipFilter = String(parsedUrl.searchParams.get('zip') || '').trim();
      const brandFilter = String(parsedUrl.searchParams.get('brand') || '').trim().toLowerCase();
      const queryFilter = String(parsedUrl.searchParams.get('q') || '').trim().toLowerCase();

      const rawLocs = await sbRequest(
        env,
        'dealer_locations?select=*&active=eq.true&order=state.asc,city.asc,name.asc'
      );
      const locations = (rawLocs || [])
        .map((loc) => ({
          id: loc.id,
          name: loc.name,
          state: loc.state,
          city: loc.city,
          zip: loc.zip,
          address: loc.address,
          phone: loc.phone,
          brandsCarried: loc.brands_carried || '',
          active: Boolean(loc.active),
          createdAt: loc.created_at,
        }))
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
      return jsonResponse(request, env, 200, { locations });
    }

    if (request.method === 'POST' && pathname === '/api/submissions') {
      const body = await readJsonBody(request, PUBLIC_SUBMISSION_MAX_BYTES);
      const savedPhotos = await savePhotoList(env, body.photos);
      const id = `sub-${Date.now().toString(36)}-${randomHex(2)}`;
      const createdAt = new Date().toISOString();
      await sbRequest(env, 'submissions', {
        method: 'POST',
        body: {
          id,
          type: String(body.type || 'enquiry'),
          name: String(body.name || body.contactName || body.dealership || ''),
          email: String(body.email || ''),
          phone: String(body.phone || ''),
          brand: String(body.brand || ''),
          model: String(body.model || ''),
          year: String(body.year || ''),
          serial_number: String(body.serialNumber || ''),
          notes: String(body.message || body.notes || body.quote || ''),
          photos_json: savedPhotos,
          payload_json: { ...body, photos: savedPhotos },
          status: 'new',
          created_at: createdAt,
        },
      });
      return jsonResponse(request, env, 201, { ok: true, id, photos: savedPhotos, createdAt });
    }

    if (request.method === 'GET' && pathname === '/api/orders/lookup') {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`orders_lookup:${ip}`, 12, 10 * 60 * 1000);
      if (!rl.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { ok: false, error: 'Too many order lookup requests. Please wait before trying again.' },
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
        return jsonResponse(request, env, 400, {
          ok: false,
          error: 'Order ID and Email address are required.',
        });
      }

      const rows = await sbRequest(
        env,
        `orders?order_id=ilike.${encodeURIComponent(orderIdQuery)}&email=ilike.${encodeURIComponent(
          emailQuery
        )}&select=*&limit=1`
      );
      const row = rows?.[0];
      if (!row) {
        return jsonResponse(request, env, 404, {
          ok: false,
          error: 'No order found matching that Order ID and Email address.',
        });
      }

      const adminAuth = await requireAdmin(request, env);
      const dealerAuth = await requireDealer(request, env);
      const isOwningDealer =
        dealerAuth.ok &&
        String(dealerAuth.session.email || '').toLowerCase() ===
          String(row.email || '').toLowerCase();

      const rawAddr = parseJsonSafe(row.shipping_address_json, {});
      const shippingAddress =
        adminAuth.ok || isOwningDealer
          ? rawAddr
          : {
              address: maskStreetAddress(rawAddr.address),
              city: rawAddr.city || '',
              state: rawAddr.state || '',
              zip: rawAddr.zip || '',
              masked: true,
            };

      return jsonResponse(request, env, 200, {
        ok: true,
        order: {
          orderId: row.order_id,
          customerName: row.customer_name,
          email: row.email,
          status: row.status,
          subtotal: Number(row.subtotal),
          shipping: Number(row.shipping),
          tax: Number(row.tax),
          total: Number(row.total),
          orderNote: row.order_note || '',
          shippingAddress,
          items: parseJsonSafe(row.items_json, []),
          createdAt: row.created_at,
        },
      });
    }

    if (request.method === 'POST' && pathname === '/api/orders') {
      const body = await readJsonBody(request);
      if (
        !body.email ||
        !body.firstName ||
        !body.address ||
        !Array.isArray(body.items) ||
        body.items.length === 0
      ) {
        return jsonResponse(request, env, 400, {
          ok: false,
          error: 'Missing required customer or cart items.',
        });
      }

      let dealerDiscountPct = 0;
      const dealerAuth = await requireDealer(request, env);
      if (request.headers.get('authorization') && !dealerAuth.ok) {
        return jsonResponse(request, env, 401, { ok: false, error: dealerAuth.error });
      }
      if (dealerAuth.ok) {
        const dRows = await sbRequest(
          env,
          `dealers?id=eq.${encodeURIComponent(dealerAuth.session.id)}&select=id,discount_percent,status&limit=1`
        );
        const dealerRow = dRows?.[0];
        if (!dealerRow || dealerRow.status !== 'active') {
          return jsonResponse(request, env, 403, {
            ok: false,
            error: 'Active dealer account required for dealer pricing.',
          });
        }
        dealerDiscountPct = Number(dealerRow.discount_percent || 0);
      }

      const [allProducts, allKits, allFitment] = await Promise.all([
        sbRequest(env, 'products?select=id,name,sku,sale_price,regular_price'),
        sbRequest(env, 'kits?select=sku,title,price'),
        sbRequest(env, 'fitment_rows?select=id,brand,model,kit_sku,kit_price'),
      ]);

      const productMap = new Map((allProducts || []).map((p) => [p.id, p]));
      const kitMap = new Map((allKits || []).map((k) => [String(k.sku).toUpperCase(), k]));
      const fitmentMap = new Map((allFitment || []).map((f) => [f.id, f]));

      const verifiedItems = [];
      for (const item of body.items) {
        const qty = Number(item?.quantity);
        if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
          return jsonResponse(request, env, 400, {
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

        if (rawFitmentId && fitmentMap.has(rawFitmentId)) {
          const fitRow = fitmentMap.get(rawFitmentId);
          const kitRow = kitMap.get(String(fitRow.kit_sku || '').toUpperCase());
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

        if (basePrice === null && rawProductId && productMap.has(rawProductId)) {
          const prod = productMap.get(rawProductId);
          const pPrice = prod.sale_price !== null ? prod.sale_price : prod.regular_price;
          if (pPrice === null || Number(pPrice) <= 0) {
            return jsonResponse(request, env, 400, {
              ok: false,
              error: `"${prod.name}" requires a quote and cannot be checked out directly.`,
            });
          }
          basePrice = Number(pPrice);
          resolvedName = prod.name;
        }

        if (basePrice === null && rawKitSku) {
          const kit = kitMap.get(rawKitSku.toUpperCase());
          if (kit && Number(kit.price) > 0) {
            basePrice = Number(kit.price);
            if (!resolvedName) resolvedName = kit.title;
          }
        }

        if (basePrice === null || !Number.isFinite(basePrice) || basePrice <= 0) {
          return jsonResponse(request, env, 400, {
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
      const orderId = `TC-${randomHex(6).toUpperCase()}`;
      const createdAt = new Date().toISOString();

      await sbRequest(env, 'orders', {
        method: 'POST',
        body: {
          order_id: orderId,
          customer_name: `${body.firstName} ${body.lastName || ''}`.trim(),
          email: String(body.email),
          phone: String(body.phone || ''),
          shipping_address_json: {
            address: body.address,
            city: body.city || '',
            state: body.state || 'Georgia',
            zip: body.zip || '',
          },
          order_note: String(body.orderNote || ''),
          subtotal,
          shipping,
          tax,
          total,
          items_json: verifiedItems,
          status: 'confirmed',
          created_at: createdAt,
        },
      });
      return jsonResponse(request, env, 201, {
        ok: true,
        orderId,
        subtotal,
        shipping,
        tax,
        total,
        createdAt,
      });
    }

    if (request.method === 'POST' && pathname === '/api/analytics') {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`analytics:${ip}`, 60, 60 * 1000);
      if (!rl.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { error: 'Analytics rate limit exceeded.' },
          { 'Retry-After': String(rl.retryAfterSec) }
        );
      }
      const body = await readJsonBody(request);
      const eventName = String(body.eventName || '').trim();
      if (!eventName || !ALLOWED_ANALYTICS_EVENTS.has(eventName)) {
        return jsonResponse(request, env, 400, { error: 'Unsupported analytics event' });
      }
      const payloadObj =
        body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
          ? body.payload
          : {};
      if (textEncoder.encode(JSON.stringify(payloadObj)).byteLength > MAX_ANALYTICS_PAYLOAD_BYTES) {
        return jsonResponse(request, env, 413, { error: 'Analytics payload exceeds size limit' });
      }
      await sbRequest(env, 'analytics_events', {
        method: 'POST',
        body: {
          event_name: eventName,
          payload_json: payloadObj,
          created_at: new Date().toISOString(),
        },
      });
      return jsonResponse(request, env, 201, { ok: true });
    }

    // --- AUTH ---
    if (request.method === 'GET' && pathname === '/api/session') {
      const adminAuth = await requireAdmin(request, env);
      const dealerAuth = await requireDealer(request, env);
      let dealerProfile = null;
      if (dealerAuth.ok) {
        const dRows = await sbRequest(
          env,
          `dealers?id=eq.${encodeURIComponent(dealerAuth.session.id)}&select=*&limit=1`
        );
        const dealerRow = dRows?.[0];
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
      return jsonResponse(request, env, 200, {
        ok: true,
        admin: adminAuth.ok ? adminAuth.session : null,
        dealer: dealerProfile,
      });
    }

    if (request.method === 'POST' && pathname === '/api/auth/login') {
      const ip = getClientIp(request);
      const ipLimit = checkRateLimit(`admin_login_ip:${ip}`, 10, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { ok: false, error: 'Too many sign-in attempts. Try again later.' },
          { 'Retry-After': String(ipLimit.retryAfterSec) }
        );
      }
      const body = await readJsonBody(request);
      const normalizedEmail = String(body.email || '').trim().toLowerCase();
      const acctLimit = checkRateLimit(`admin_login_acct:${ip}:${normalizedEmail}`, 6, 15 * 60 * 1000);
      if (!acctLimit.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { ok: false, error: 'Too many failed attempts for this account. Try again later.' },
          { 'Retry-After': String(acctLimit.retryAfterSec) }
        );
      }
      const check = await verifyAdminCredentials(env, body.email, body.password);
      if (!check.ok) {
        return jsonResponse(request, env, 401, { ok: false, error: check.error });
      }
      rateLimitBuckets.delete(`admin_login_acct:${ip}:${normalizedEmail}`);
      const { jwtSecret } = validateEnv(env);
      const token = await signJwt(check.user, jwtSecret);
      return jsonResponse(
        request,
        env,
        200,
        { ok: true, user: check.user },
        { 'Set-Cookie': buildAuthCookie('tc_admin_token', token, request) }
      );
    }

    if (request.method === 'POST' && pathname === '/api/auth/logout') {
      return jsonResponse(
        request,
        env,
        200,
        { ok: true },
        { 'Set-Cookie': clearAuthCookie('tc_admin_token', request) }
      );
    }

    if (request.method === 'GET' && pathname === '/api/auth/me') {
      const auth = await requireAdmin(request, env);
      if (!auth.ok) return jsonResponse(request, env, 401, { ok: false, error: auth.error });
      return jsonResponse(request, env, 200, { ok: true, user: auth.session });
    }

    // --- DEALER AUTH & PORTAL ---
    if (request.method === 'POST' && pathname === '/api/dealer/register') {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`dealer_register:${ip}`, 5, 15 * 60 * 1000);
      if (!rl.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { ok: false, error: 'Too many registration requests. Please try again later.' },
          { 'Retry-After': String(rl.retryAfterSec) }
        );
      }
      const body = await readJsonBody(request);
      const dealershipName = String(body.dealershipName || '').trim();
      const contactName = String(body.contactName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');

      if (
        !dealershipName ||
        !contactName ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        password.length < 10
      ) {
        return jsonResponse(request, env, 400, {
          ok: false,
          error:
            'Dealership name, contact name, valid email, and password (10+ characters) are required.',
        });
      }

      const existing = await sbRequest(
        env,
        `dealers?email=eq.${encodeURIComponent(email)}&select=id&limit=1`
      );
      if (existing?.length > 0) {
        return jsonResponse(request, env, 409, {
          ok: false,
          error: 'A dealer account with that email already exists.',
        });
      }

      const id = `dlr-${Date.now().toString(36)}-${randomHex(2)}`;
      await sbRequest(env, 'dealers', {
        method: 'POST',
        body: {
          id,
          dealership_name: dealershipName,
          contact_name: contactName,
          email,
          phone,
          password_hash: await hashPasswordWeb(password),
          discount_percent: 20,
          payment_terms: 'NET-30',
          status: 'pending',
          created_at: new Date().toISOString(),
        },
      });
      return jsonResponse(request, env, 201, {
        ok: true,
        status: 'pending',
        message:
          'Dealer account registered! An administrator will activate your wholesale pricing shortly.',
      });
    }

    if (request.method === 'POST' && pathname === '/api/dealer/login') {
      const ip = getClientIp(request);
      const ipLimit = checkRateLimit(`dealer_login_ip:${ip}`, 12, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { ok: false, error: 'Too many dealer sign-in attempts. Please wait and try again.' },
          { 'Retry-After': String(ipLimit.retryAfterSec) }
        );
      }
      const body = await readJsonBody(request);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const acctLimit = checkRateLimit(`dealer_login_acct:${ip}:${email}`, 8, 15 * 60 * 1000);
      if (!acctLimit.allowed) {
        return jsonResponse(
          request,
          env,
          429,
          { ok: false, error: 'Too many failed dealer sign-in attempts. Please try again later.' },
          { 'Retry-After': String(acctLimit.retryAfterSec) }
        );
      }

      const rows = await sbRequest(
        env,
        `dealers?email=eq.${encodeURIComponent(email)}&select=*&limit=1`
      );
      const dealer = rows?.[0];
      if (!dealer || !(await verifyPasswordWeb(password, dealer.password_hash))) {
        return jsonResponse(request, env, 401, {
          ok: false,
          error: 'Invalid dealer email or password.',
        });
      }
      if (dealer.status !== 'active') {
        return jsonResponse(request, env, 403, {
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
      const { jwtSecret } = validateEnv(env);
      const token = await signJwt(dealerProfile, jwtSecret);
      return jsonResponse(
        request,
        env,
        200,
        { ok: true, dealer: dealerProfile },
        { 'Set-Cookie': buildAuthCookie('tc_dealer_token', token, request) }
      );
    }

    if (request.method === 'POST' && pathname === '/api/dealer/logout') {
      return jsonResponse(
        request,
        env,
        200,
        { ok: true },
        { 'Set-Cookie': clearAuthCookie('tc_dealer_token', request) }
      );
    }

    if (request.method === 'GET' && pathname === '/api/dealer/me') {
      const auth = await requireDealer(request, env);
      if (!auth.ok) return jsonResponse(request, env, 401, { ok: false, error: auth.error });
      const rows = await sbRequest(
        env,
        `dealers?id=eq.${encodeURIComponent(auth.session.id)}&select=*&limit=1`
      );
      const dealer = rows?.[0];
      if (!dealer || dealer.status !== 'active') {
        return jsonResponse(request, env, 403, { ok: false, error: 'Dealer account unavailable.' });
      }
      return jsonResponse(request, env, 200, {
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

    if (request.method === 'GET' && pathname === '/api/dealer/orders') {
      const auth = await requireDealer(request, env);
      if (!auth.ok) return jsonResponse(request, env, 401, { ok: false, error: auth.error });
      const rows = await sbRequest(
        env,
        `orders?email=ilike.${encodeURIComponent(auth.session.email)}&select=*&order=created_at.desc&limit=100`
      );
      const orders = (rows || []).map((o) => ({
        ...o,
        shippingAddress: parseJsonSafe(o.shipping_address_json, {}),
        items: parseJsonSafe(o.items_json, []),
      }));
      return jsonResponse(request, env, 200, { orders });
    }

    // --- PROTECTED ADMIN ENDPOINTS ---
    if (pathname.startsWith('/api/admin/')) {
      const auth = await requireAdmin(request, env);
      if (!auth.ok) return jsonResponse(request, env, 401, { ok: false, error: auth.error });

      // Brands
      if (request.method === 'POST' && pathname === '/api/admin/brands') {
        const b = await readJsonBody(request);
        const name = String(b.name || '').trim();
        if (!name) return jsonResponse(request, env, 400, { error: 'Brand name required' });
        const safeLogoUrl = await resolveSafeImageValue(env, b.logoUrl, '');
        const existingBrands = await sbRequest(env, 'brands?select=sort_order&order=sort_order.desc&limit=1');
        const maxOrder = existingBrands?.[0]?.sort_order ?? -1;
        await sbRequest(env, 'brands', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: {
            name,
            slug: slugify(name),
            accent_hex: b.accentHex || '#29512F',
            default_color: b.defaultColor || 'Black',
            tagline: b.tagline || `${name} Tractor & Equipment Canopies`,
            logo_url: safeLogoUrl,
            show_in_nav: b.showInNav !== false,
            sort_order: Number(maxOrder) + 1,
          },
        });
        return jsonResponse(request, env, 201, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'PUT' && rawPathname.startsWith('/api/admin/brands/')) {
        const name = matchSingleParam(rawPathname, '/api/admin/brands/');
        if (!name) return jsonResponse(request, env, 400, { error: 'Valid brand name is required' });
        const rows = await sbRequest(env, `brands?name=eq.${encodeURIComponent(name)}&select=*&limit=1`);
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Brand not found' });
        const b = await readJsonBody(request);
        const nextLogoUrl =
          b.logoUrl !== undefined
            ? await resolveSafeImageValue(env, b.logoUrl, existing.logo_url || '')
            : existing.logo_url || '';
        await sbRequest(env, `brands?name=eq.${encodeURIComponent(name)}`, {
          method: 'PATCH',
          body: {
            accent_hex: b.accentHex ?? existing.accent_hex,
            default_color: b.defaultColor ?? existing.default_color,
            tagline: b.tagline ?? existing.tagline,
            logo_url: nextLogoUrl,
            show_in_nav: b.showInNav === undefined ? existing.show_in_nav : Boolean(b.showInNav),
          },
        });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/brands/')) {
        const name = matchSingleParam(rawPathname, '/api/admin/brands/');
        if (!name) return jsonResponse(request, env, 400, { error: 'Valid brand name is required' });
        await sbRequest(env, `brands?name=eq.${encodeURIComponent(name)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      // Categories
      if (request.method === 'POST' && pathname === '/api/admin/categories') {
        const c = await readJsonBody(request);
        const name = String(c.name || '').trim();
        if (!name) return jsonResponse(request, env, 400, { error: 'Category name required' });
        const id = c.id || `cat-${slugify(name)}-${Date.now().toString(36)}`;
        const maxRows = await sbRequest(env, 'categories?select=sort_order&order=sort_order.desc&limit=1');
        const maxOrder = maxRows?.[0]?.sort_order ?? -1;
        await sbRequest(env, 'categories', {
          method: 'POST',
          body: {
            id,
            name,
            slug: slugify(name),
            group_name: c.group || 'Accessories',
            tag_pattern: c.tagPattern || `accessory-type:${slugify(name)}`,
            show_in_nav: c.showInNav !== false,
            sort_order: Number(maxOrder) + 1,
          },
        });
        return jsonResponse(request, env, 201, { ok: true, id, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'PUT' && rawPathname.startsWith('/api/admin/categories/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/categories/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid category ID is required' });
        const rows = await sbRequest(env, `categories?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Category not found' });
        const c = await readJsonBody(request);
        const newName = c.name ? c.name.trim() : existing.name;
        await sbRequest(env, `categories?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            name: newName,
            slug: slugify(newName),
            group_name: c.group ?? existing.group_name,
            show_in_nav: c.showInNav === undefined ? existing.show_in_nav : Boolean(c.showInNav),
          },
        });
        if (newName !== existing.name) {
          await sbRequest(env, `products?category=eq.${encodeURIComponent(existing.name)}`, {
            method: 'PATCH',
            body: { category: newName },
          });
        }
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/categories/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/categories/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid category ID is required' });
        await sbRequest(env, `categories?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      // Products
      if (request.method === 'POST' && pathname === '/api/admin/products') {
        const p = await readJsonBody(request, ADMIN_MEDIA_MAX_BYTES);
        const name = String(p.name || '').trim();
        if (!name) return jsonResponse(request, env, 400, { error: 'Product name required' });
        const imagePath =
          (await resolveSafeImageValue(env, p.image, '/assets/images/l-series.jpg')) ||
          '/assets/images/l-series.jpg';
        const safeVideoUrl = p.videoUrl
          ? sanitizeSafeUrl(p.videoUrl, { allowRelative: false, httpsOnly: true })
          : '';
        if (p.videoUrl && safeVideoUrl === null) {
          return jsonResponse(request, env, 400, {
            error: 'Invalid video embed URL. Only https:// URLs are allowed.',
          });
        }
        const id = p.id || `${slugify(name)}-${Date.now().toString(36)}`;
        const rawGallery = Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : [imagePath];
        const gallery = [];
        for (const g of rawGallery) {
          const safeImg = await resolveSafeImageValue(env, g, imagePath);
          if (safeImg) gallery.push(safeImg);
        }
        const tags = Array.isArray(p.tags) ? p.tags : buildProductTags({ ...p, id });
        const minRows = await sbRequest(env, 'products?select=sort_order&order=sort_order.asc&limit=1');
        const minOrder = minRows?.[0]?.sort_order ?? 0;

        await sbRequest(env, 'products', {
          method: 'POST',
          body: {
            id,
            slug: slugify(name),
            name,
            brand: p.brand || 'Kubota',
            category: p.category || 'Canopies',
            sub_category: p.subCategory || 'COMPACT TRACTORS',
            regular_price:
              p.regularPrice === '' || p.regularPrice === null ? null : Number(p.regularPrice),
            sale_price: p.salePrice === '' || p.salePrice === null ? null : Number(p.salePrice),
            is_new: Boolean(p.isNew),
            on_sale: Boolean(p.onSale),
            featured_on_home: Boolean(p.featuredOnHome),
            rating: Number(p.rating || 5.0),
            image: imagePath,
            gallery_json: gallery.length > 0 ? gallery : [imagePath],
            alt: p.alt || name,
            video_url: safeVideoUrl || '',
            video_title: p.videoTitle || '',
            short_desc: p.shortDesc || '',
            description_tab: p.descriptionTab || p.shortDesc || '',
            specs_json: Array.isArray(p.specs) ? p.specs : [],
            weight: p.weight || null,
            dimensions: p.dimensions || null,
            colors_json: p.colors || null,
            color_hex: p.colorHex || '#DF5A16',
            accent_hex: p.accentHex || '#292929',
            tags_json: tags,
            sort_order: Number(minOrder) - 1,
            sku: p.sku ? String(p.sku).trim() : id.toUpperCase(),
            stock_status: p.stockStatus || 'In Stock',
            lead_time_days: Number(p.leadTimeDays || 3),
            fitment_notes: p.fitmentNotes || '',
            included_items_json: Array.isArray(p.includedItems) ? p.includedItems : [],
            install_notes: p.installNotes || '',
            warranty_text: p.warrantyText || '',
            shipping_text: p.shippingText || '',
          },
        });
        return jsonResponse(request, env, 201, { ok: true, id, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'PUT' && rawPathname.startsWith('/api/admin/products/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/products/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid product ID is required' });
        const rows = await sbRequest(env, `products?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Product not found' });
        const p = await readJsonBody(request, ADMIN_MEDIA_MAX_BYTES);
        const imagePath =
          p.image !== undefined
            ? (await resolveSafeImageValue(env, p.image, existing.image)) || existing.image
            : existing.image;
        const safeVideoUrl =
          p.videoUrl === undefined
            ? existing.video_url
            : sanitizeSafeUrl(p.videoUrl, { allowRelative: false, httpsOnly: true });
        if (p.videoUrl !== undefined && safeVideoUrl === null) {
          return jsonResponse(request, env, 400, {
            error: 'Invalid video embed URL. Only https:// URLs are allowed.',
          });
        }
        const existingGallery = parseJsonSafe(existing.gallery_json, []);
        const rawGallery = Array.isArray(p.gallery)
          ? p.gallery
          : imagePath !== existing.image
          ? [imagePath, ...existingGallery.slice(1)]
          : existingGallery;
        const nextGallery = [];
        for (const g of rawGallery) {
          const safeImg = await resolveSafeImageValue(env, g, imagePath);
          if (safeImg) nextGallery.push(safeImg);
        }
        const nextName = p.name ? p.name.trim() : existing.name;

        await sbRequest(env, `products?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            slug: slugify(nextName),
            name: nextName,
            brand: p.brand ?? existing.brand,
            category: p.category ?? existing.category,
            sub_category: p.subCategory ?? existing.sub_category,
            regular_price:
              p.regularPrice === undefined
                ? existing.regular_price
                : p.regularPrice === '' || p.regularPrice === null
                ? null
                : Number(p.regularPrice),
            sale_price:
              p.salePrice === undefined
                ? existing.sale_price
                : p.salePrice === '' || p.salePrice === null
                ? null
                : Number(p.salePrice),
            is_new: p.isNew === undefined ? existing.is_new : Boolean(p.isNew),
            on_sale: p.onSale === undefined ? existing.on_sale : Boolean(p.onSale),
            featured_on_home:
              p.featuredOnHome === undefined
                ? existing.featured_on_home
                : Boolean(p.featuredOnHome),
            rating: p.rating === undefined ? existing.rating : Number(p.rating || 5.0),
            image: imagePath,
            gallery_json: nextGallery,
            short_desc: p.shortDesc ?? existing.short_desc,
            description_tab: p.descriptionTab ?? p.shortDesc ?? existing.description_tab,
            specs_json: p.specs ?? existing.specs_json,
            weight: p.weight === undefined ? existing.weight : p.weight,
            dimensions: p.dimensions === undefined ? existing.dimensions : p.dimensions,
            colors_json: p.colors === undefined ? existing.colors_json : p.colors || null,
            color_hex: p.colorHex ?? existing.color_hex,
            video_url: safeVideoUrl,
            video_title: p.videoTitle ?? existing.video_title,
            sku: p.sku === undefined ? existing.sku : String(p.sku || '').trim(),
            stock_status: p.stockStatus ?? existing.stock_status,
            lead_time_days:
              p.leadTimeDays === undefined ? existing.lead_time_days : Number(p.leadTimeDays || 3),
            fitment_notes: p.fitmentNotes ?? existing.fitment_notes,
            included_items_json:
              p.includedItems === undefined
                ? existing.included_items_json
                : Array.isArray(p.includedItems)
                ? p.includedItems
                : [],
            install_notes: p.installNotes ?? existing.install_notes,
            warranty_text: p.warrantyText ?? existing.warranty_text,
            shipping_text: p.shippingText ?? existing.shipping_text,
          },
        });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/products/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/products/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid product ID is required' });
        await sbRequest(env, `products?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      // Fitment rows
      if (request.method === 'POST' && pathname === '/api/admin/fitment') {
        const r = await readJsonBody(request);
        if (!r.model) return jsonResponse(request, env, 400, { error: 'Model is required' });
        const id = r.id || `fit-${Date.now().toString(36)}`;
        await sbRequest(env, 'fitment_rows', {
          method: 'POST',
          body: {
            id,
            brand: r.brand || 'Kubota',
            series: r.series || 'Standard Series',
            series_family: r.series_family || '',
            model: String(r.model).trim(),
            year_start: Number(r.year_start || 2020),
            year_end: String(r.year_end || 'present'),
            tractor_type: r.tractor_type || 'Compact',
            rops_profile: r.rops_profile || '3x2 Rectangular',
            rops_width: r.rops_width || '[VERIFY]',
            rops_angle: r.rops_angle || 'Standard',
            canopy_product: r.canopy_product || 'Side Mount - Large',
            mount_type: r.mount_type || 'Side Mount',
            top_size: r.top_size || 'Large',
            top_color_default: r.top_color_default || 'Orange',
            bracket_profile: r.bracket_profile || 'Standard ROPS',
            kit_sku: r.kit_sku || 'KIT-TM-LRG-ORG-STD',
            kit_price: Number(r.kit_price || 0),
            fitment_verified: r.fitment_verified || 'No',
            status: r.status || 'Active',
            verified_date: r.fitment_verified === 'Yes' ? new Date().toISOString().slice(0, 10) : '',
            notes: r.notes || '',
          },
        });
        return jsonResponse(request, env, 201, { ok: true, id, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'PUT' && rawPathname.startsWith('/api/admin/fitment/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/fitment/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid fitment ID is required' });
        const rows = await sbRequest(
          env,
          `fitment_rows?id=eq.${encodeURIComponent(id)}&select=*&limit=1`
        );
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Fitment row not found' });
        const r = await readJsonBody(request);
        const verified = r.fitment_verified ?? existing.fitment_verified;
        await sbRequest(env, `fitment_rows?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            brand: r.brand ?? existing.brand,
            series: r.series ?? existing.series,
            model: r.model ?? existing.model,
            year_start: r.year_start !== undefined ? Number(r.year_start) : existing.year_start,
            year_end: r.year_end !== undefined ? String(r.year_end) : existing.year_end,
            rops_profile: r.rops_profile ?? existing.rops_profile,
            bracket_profile: r.bracket_profile ?? existing.bracket_profile,
            kit_sku: r.kit_sku ?? existing.kit_sku,
            kit_price: r.kit_price !== undefined ? Number(r.kit_price) : existing.kit_price,
            fitment_verified: verified,
            status: r.status ?? existing.status,
            verified_date:
              verified === 'Yes' && !existing.verified_date
                ? new Date().toISOString().slice(0, 10)
                : existing.verified_date,
            notes: r.notes ?? existing.notes,
          },
        });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/fitment/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/fitment/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid fitment ID is required' });
        await sbRequest(env, `fitment_rows?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      // Kits
      if (request.method === 'POST' && pathname === '/api/admin/kits') {
        const k = await readJsonBody(request);
        const sku = String(k.sku || '').trim().toUpperCase();
        const title = String(k.title || '').trim();
        if (!sku || !title) {
          return jsonResponse(request, env, 400, { error: 'Kit SKU and title are required.' });
        }
        const dup = await sbRequest(env, `kits?sku=eq.${encodeURIComponent(sku)}&select=sku&limit=1`);
        if (dup?.length > 0) {
          return jsonResponse(request, env, 409, { error: `Kit SKU "${sku}" already exists.` });
        }
        await sbRequest(env, 'kits', {
          method: 'POST',
          body: {
            sku,
            title,
            plain_description: String(k.plainDescription || title),
            top_label: String(k.topLabel || 'Aluminum Top'),
            bracket_label: String(k.bracketLabel || 'Standard ROPS Bracket'),
            image:
              (await resolveSafeImageValue(env, k.image, '/assets/images/l-series.jpg')) ||
              '/assets/images/l-series.jpg',
            bracket_image:
              (await resolveSafeImageValue(env, k.bracketImage, '/assets/images/clamps.jpg')) ||
              '/assets/images/clamps.jpg',
            weight: String(k.weight || '60 lbs'),
            dimensions: String(k.dimensions || '60 × 45 × 3 in'),
            price: Number(k.price || 0),
            lead_time_days: Number(k.leadTimeDays || 3),
            catalog_product_id: k.catalogProductId || null,
          },
        });
        return jsonResponse(request, env, 201, { ok: true, sku, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'PUT' && rawPathname.startsWith('/api/admin/kits/')) {
        const sku = matchSingleParam(rawPathname, '/api/admin/kits/');
        if (!sku) return jsonResponse(request, env, 400, { error: 'Valid kit SKU is required' });
        const rows = await sbRequest(env, `kits?sku=eq.${encodeURIComponent(sku)}&select=*&limit=1`);
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Kit not found' });
        const k = await readJsonBody(request);
        await sbRequest(env, `kits?sku=eq.${encodeURIComponent(sku)}`, {
          method: 'PATCH',
          body: {
            title: k.title ?? existing.title,
            plain_description: k.plainDescription ?? existing.plain_description,
            price: k.price !== undefined ? Number(k.price) : existing.price,
            lead_time_days:
              k.leadTimeDays !== undefined ? Number(k.leadTimeDays) : existing.lead_time_days,
          },
        });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/kits/')) {
        const sku = matchSingleParam(rawPathname, '/api/admin/kits/');
        if (!sku) return jsonResponse(request, env, 400, { error: 'Valid kit SKU is required' });
        const rows = await sbRequest(env, `kits?sku=eq.${encodeURIComponent(sku)}&select=sku&limit=1`);
        if (!rows?.[0]) return jsonResponse(request, env, 404, { error: 'Kit not found' });
        const inUseRows = await sbRequest(
          env,
          `fitment_rows?kit_sku=eq.${encodeURIComponent(sku)}&select=id`
        );
        const inUse = (inUseRows || []).length;
        if (inUse > 0 && parsedUrl.searchParams.get('force') !== '1') {
          return jsonResponse(request, env, 409, {
            error: `Kit "${sku}" is assigned to ${inUse} fitment model(s). Reassign them first or confirm deletion.`,
          });
        }
        await sbRequest(env, `kits?sku=eq.${encodeURIComponent(sku)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      // Settings & Content
      if (request.method === 'PUT' && pathname === '/api/admin/settings') {
        const body = await readJsonBody(request);
        if (body.companyInfo && typeof body.companyInfo === 'object') {
          const ci = { ...body.companyInfo };
          for (const urlKey of [
            'youtubeUrl',
            'facebookUrl',
            'instagramUrl',
            'twitterUrl',
            'ebayUrl',
            'amazonUrl',
          ]) {
            if (ci[urlKey] !== undefined) {
              const safe = sanitizeSafeUrl(ci[urlKey], { allowRelative: false, httpsOnly: true });
              if (safe === null) {
                return jsonResponse(request, env, 400, {
                  error: `Invalid ${urlKey}. Only https:// URLs are allowed.`,
                });
              }
              ci[urlKey] = safe;
            }
          }
          for (const imgKey of ['logoSrc', 'aboutCutoutHomeSrc', 'bottomBannerSrc']) {
            if (ci[imgKey] !== undefined) {
              ci[imgKey] = await resolveSafeImageValue(env, ci[imgKey], '');
            }
          }
          body.companyInfo = ci;
        }
        if (Array.isArray(body.heroSlides)) {
          const nextSlides = [];
          for (const s of body.heroSlides) {
            nextSlides.push({
              ...s,
              src:
                (await resolveSafeImageValue(env, s?.src, '/assets/images/l-series.jpg')) ||
                '/assets/images/l-series.jpg',
            });
          }
          body.heroSlides = nextSlides;
        }
        if (Array.isArray(body.testimonials)) {
          const nextTests = [];
          for (const t of body.testimonials) {
            nextTests.push({
              ...t,
              photoUrl: t?.photoUrl ? await resolveSafeImageValue(env, t.photoUrl, '') : '',
            });
          }
          body.testimonials = nextTests;
        }
        if (Array.isArray(body.installationGuides)) {
          body.installationGuides = body.installationGuides.map((g) => {
            const safeEmbed = sanitizeSafeUrl(g?.embedUrl, {
              allowRelative: false,
              httpsOnly: true,
            });
            if (g?.embedUrl && safeEmbed === null) {
              throw new HttpError(
                400,
                'Invalid installation video embedUrl. Only https:// URLs are allowed.'
              );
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
        const upserts = [];
        for (const key of allowedKeys) {
          if (body[key] !== undefined) {
            upserts.push({ key, value_json: body[key] });
          }
        }
        if (upserts.length > 0) {
          await sbRequest(env, 'site_settings', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates' },
            body: upserts,
          });
        }
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'POST' && pathname === '/api/admin/testimonials') {
        const item = await readJsonBody(request);
        const safePhoto = item?.photoUrl ? await resolveSafeImageValue(env, item.photoUrl, '') : '';
        const rows = await sbRequest(env, 'site_settings?key=eq.testimonials&select=value_json&limit=1');
        const current = parseJsonSafe(rows?.[0]?.value_json, STATIC_DEFAULTS.TESTIMONIALS);
        await sbRequest(env, 'site_settings', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: { key: 'testimonials', value_json: [{ ...item, photoUrl: safePhoto }, ...current] },
        });
        return jsonResponse(request, env, 201, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/testimonials/')) {
        const rawIdx = matchSingleParam(rawPathname, '/api/admin/testimonials/');
        if (!rawIdx || !/^\d+$/.test(rawIdx)) {
          return jsonResponse(request, env, 400, { error: 'Valid numeric testimonial index required' });
        }
        const idx = Number(rawIdx);
        const rows = await sbRequest(env, 'site_settings?key=eq.testimonials&select=value_json&limit=1');
        const current = parseJsonSafe(rows?.[0]?.value_json, STATIC_DEFAULTS.TESTIMONIALS);
        if (idx < 0 || idx >= current.length) {
          return jsonResponse(request, env, 404, { error: 'Testimonial not found' });
        }
        await sbRequest(env, 'site_settings', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: { key: 'testimonials', value_json: current.filter((_, i) => i !== idx) },
        });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      // Submissions, Orders, Analytics
      if (request.method === 'GET' && pathname === '/api/admin/submissions') {
        const rows = await sbRequest(env, 'submissions?select=*&order=created_at.desc&limit=200');
        const submissions = (rows || []).map((r) => ({
          ...r,
          photos: parseJsonSafe(r.photos_json, []),
          payload: parseJsonSafe(r.payload_json, {}),
        }));
        return jsonResponse(request, env, 200, { submissions });
      }

      if (request.method === 'PATCH' && rawPathname.startsWith('/api/admin/submissions/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/submissions/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid submission ID is required' });
        const body = await readJsonBody(request);
        const updated = await sbRequest(env, `submissions?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: { status: String(body.status || 'reviewed') },
        });
        if (!updated || updated.length === 0) {
          return jsonResponse(request, env, 404, { error: 'Submission not found' });
        }
        return jsonResponse(request, env, 200, { ok: true });
      }

      if (
        request.method === 'POST' &&
        rawPathname.startsWith('/api/admin/submissions/') &&
        rawPathname.endsWith('/verify-fitment')
      ) {
        const id = matchNestedAction(rawPathname, '/api/admin/submissions/', '/verify-fitment');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid submission ID is required' });
        const subRows = await sbRequest(
          env,
          `submissions?id=eq.${encodeURIComponent(id)}&select=*&limit=1`
        );
        const sub = subRows?.[0];
        if (!sub) return jsonResponse(request, env, 404, { error: 'Submission not found' });

        const body = await readJsonBody(request).catch(() => ({}));
        const today = new Date().toISOString().slice(0, 10);
        let updatedCount = 0;
        let createdId = null;

        if (body.fitmentRowId) {
          const existingFit = await sbRequest(
            env,
            `fitment_rows?id=eq.${encodeURIComponent(String(body.fitmentRowId))}&select=verified_date&limit=1`
          );
          if (existingFit?.[0]) {
            await sbRequest(
              env,
              `fitment_rows?id=eq.${encodeURIComponent(String(body.fitmentRowId))}`,
              {
                method: 'PATCH',
                body: {
                  fitment_verified: 'Yes',
                  status: 'Active',
                  verified_date: existingFit[0].verified_date || today,
                },
              }
            );
            updatedCount = 1;
          }
        } else if (sub.brand && sub.model) {
          const matching = await sbRequest(
            env,
            `fitment_rows?brand=ilike.${encodeURIComponent(
              String(sub.brand).trim()
            )}&model=ilike.${encodeURIComponent(String(sub.model).trim())}&select=id,verified_date`
          );
          for (const m of matching || []) {
            await sbRequest(env, `fitment_rows?id=eq.${encodeURIComponent(m.id)}`, {
              method: 'PATCH',
              body: {
                fitment_verified: 'Yes',
                status: 'Active',
                verified_date: m.verified_date || today,
              },
            });
            updatedCount += 1;
          }

          if (updatedCount === 0 && body.createIfMissing !== false) {
            const firstKits = await sbRequest(env, 'kits?select=sku,price&limit=1');
            const sku = body.kitSku || firstKits?.[0]?.sku || 'KIT-TM-LRG-ORG-STD';
            const kitMatch = await sbRequest(
              env,
              `kits?sku=eq.${encodeURIComponent(sku)}&select=price&limit=1`
            );
            const price = Number(body.kitPrice || kitMatch?.[0]?.price || firstKits?.[0]?.price || 459.27);
            createdId = `fit-${Date.now().toString(36)}-${randomHex(2)}`;
            const parsedYear = Number(sub.year);
            const yearStart = Number.isFinite(parsedYear) && parsedYear > 1950 ? parsedYear : 2020;

            await sbRequest(env, 'fitment_rows', {
              method: 'POST',
              body: {
                id: createdId,
                brand: String(sub.brand).trim(),
                series: String(body.series || 'Verified Customer Model').trim(),
                series_family: '',
                model: String(sub.model).trim(),
                year_start: yearStart,
                year_end: 'present',
                tractor_type: 'Compact',
                rops_profile: String(body.ropsProfile || '3x2 Rectangular'),
                rops_width: '',
                rops_angle: 'Standard',
                canopy_product: 'Top Mount',
                mount_type: 'Top Mount',
                top_size: 'Large',
                top_color_default: 'Orange',
                bracket_profile: String(body.bracketProfile || 'Standard ROPS'),
                kit_sku: sku,
                kit_price: price,
                fitment_verified: 'Yes',
                status: 'Active',
                verified_date: today,
                notes: `Verified from submission ${id}${sub.serial_number ? ` (SN: ${sub.serial_number})` : ''}`,
              },
            });
          }
        }

        await sbRequest(env, `submissions?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status: 'resolved' },
        });
        return jsonResponse(request, env, 200, {
          ok: true,
          updatedCount,
          createdId,
          snapshot: await getStorefrontSnapshot(env),
        });
      }

      if (request.method === 'GET' && pathname === '/api/admin/orders') {
        const rows = await sbRequest(env, 'orders?select=*&order=created_at.desc&limit=200');
        const orders = (rows || []).map((o) => ({
          ...o,
          shippingAddress: parseJsonSafe(o.shipping_address_json, {}),
          items: parseJsonSafe(o.items_json, []),
        }));
        return jsonResponse(request, env, 200, { orders });
      }

      if (request.method === 'GET' && pathname === '/api/admin/analytics/summary') {
        const events = await sbRequest(env, 'analytics_events?select=event_name&order=id.desc&limit=5000');
        const counts = new Map();
        for (const ev of events || []) {
          counts.set(ev.event_name, (counts.get(ev.event_name) || 0) + 1);
        }
        const summary = [...counts.entries()]
          .map(([eventName, count]) => ({ eventName, count }))
          .sort((a, b) => b.count - a.count);
        return jsonResponse(request, env, 200, { summary });
      }

      // Dealers management
      if (request.method === 'GET' && pathname === '/api/admin/dealers') {
        const rows = await sbRequest(
          env,
          'dealers?select=id,dealership_name,contact_name,email,phone,discount_percent,payment_terms,status,created_at&order=created_at.desc'
        );
        const dealers = (rows || []).map((d) => ({
          id: d.id,
          dealershipName: d.dealership_name,
          contactName: d.contact_name,
          email: d.email,
          phone: d.phone,
          discountPercent: Number(d.discount_percent || 20),
          paymentTerms: d.payment_terms || 'NET-30',
          status: d.status,
          createdAt: d.created_at,
        }));
        return jsonResponse(request, env, 200, { dealers });
      }

      if (request.method === 'POST' && pathname === '/api/admin/dealers') {
        const body = await readJsonBody(request);
        const dealershipName = String(body.dealershipName || '').trim();
        const contactName = String(body.contactName || '').trim() || dealershipName;
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!dealershipName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
          return jsonResponse(request, env, 400, {
            error: 'Dealership name, valid email, and password (10+ characters) are required.',
          });
        }
        const existing = await sbRequest(
          env,
          `dealers?email=eq.${encodeURIComponent(email)}&select=id&limit=1`
        );
        if (existing?.length > 0) {
          return jsonResponse(request, env, 409, { error: 'A dealer with this email already exists.' });
        }
        const id = `dlr-${Date.now().toString(36)}-${randomHex(2)}`;
        await sbRequest(env, 'dealers', {
          method: 'POST',
          body: {
            id,
            dealership_name: dealershipName,
            contact_name: contactName,
            email,
            phone: String(body.phone || ''),
            password_hash: await hashPasswordWeb(password),
            discount_percent: Number(body.discountPercent ?? 20),
            payment_terms: String(body.paymentTerms || 'NET-30'),
            status: String(body.status || 'active'),
            created_at: new Date().toISOString(),
          },
        });
        return jsonResponse(request, env, 201, { ok: true, id });
      }

      if (request.method === 'PATCH' && rawPathname.startsWith('/api/admin/dealers/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/dealers/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid dealer ID is required' });
        const rows = await sbRequest(env, `dealers?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Dealer account not found' });
        const body = await readJsonBody(request);
        if (body.password && String(body.password).length < 10) {
          return jsonResponse(request, env, 400, {
            error: 'Dealer password must be at least 10 characters.',
          });
        }
        const nextHash =
          body.password && String(body.password).length >= 10
            ? await hashPasswordWeb(body.password)
            : existing.password_hash;

        await sbRequest(env, `dealers?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            dealership_name: body.dealershipName ?? existing.dealership_name,
            contact_name: body.contactName ?? existing.contact_name,
            phone: body.phone ?? existing.phone,
            discount_percent:
              body.discountPercent !== undefined
                ? Number(body.discountPercent)
                : existing.discount_percent,
            payment_terms: body.paymentTerms ?? existing.payment_terms,
            status: body.status ?? existing.status,
            password_hash: nextHash,
          },
        });
        return jsonResponse(request, env, 200, { ok: true });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/dealers/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/dealers/');
        if (!id) return jsonResponse(request, env, 400, { error: 'Valid dealer ID is required' });
        await sbRequest(env, `dealers?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true });
      }

      // Dealer Locator Directory management
      if (request.method === 'GET' && pathname === '/api/admin/dealer-locations') {
        const rows = await sbRequest(env, 'dealer_locations?select=*&order=state.asc,city.asc,name.asc');
        const locations = (rows || []).map((loc) => ({
          id: loc.id,
          name: loc.name,
          state: loc.state,
          city: loc.city,
          zip: loc.zip,
          address: loc.address,
          phone: loc.phone,
          brandsCarried: loc.brands_carried || '',
          active: Boolean(loc.active),
          createdAt: loc.created_at,
        }));
        return jsonResponse(request, env, 200, { locations });
      }

      if (request.method === 'POST' && pathname === '/api/admin/dealer-locations') {
        const body = await readJsonBody(request);
        const name = String(body.name || '').trim();
        const state = String(body.state || '').trim().toUpperCase();
        const city = String(body.city || '').trim();
        const zip = String(body.zip || '').trim();
        if (!name || !state || !city) {
          return jsonResponse(request, env, 400, {
            error: 'Dealership name, city, and state are required.',
          });
        }
        const id = `loc-${Date.now().toString(36)}-${randomHex(2)}`;
        await sbRequest(env, 'dealer_locations', {
          method: 'POST',
          body: {
            id,
            name,
            state,
            city,
            zip,
            address: String(body.address || '').trim(),
            phone: String(body.phone || '').trim(),
            brands_carried: String(body.brandsCarried || '').trim(),
            active: body.active !== false,
            created_at: new Date().toISOString(),
          },
        });
        return jsonResponse(request, env, 201, { ok: true, id, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'PATCH' && rawPathname.startsWith('/api/admin/dealer-locations/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/dealer-locations/');
        if (!id) {
          return jsonResponse(request, env, 400, { error: 'Valid dealer location ID is required' });
        }
        const rows = await sbRequest(
          env,
          `dealer_locations?id=eq.${encodeURIComponent(id)}&select=*&limit=1`
        );
        const existing = rows?.[0];
        if (!existing) return jsonResponse(request, env, 404, { error: 'Dealer location not found' });
        const body = await readJsonBody(request);
        await sbRequest(env, `dealer_locations?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            name: body.name !== undefined ? String(body.name).trim() : existing.name,
            state: body.state !== undefined ? String(body.state).trim().toUpperCase() : existing.state,
            city: body.city !== undefined ? String(body.city).trim() : existing.city,
            zip: body.zip !== undefined ? String(body.zip).trim() : existing.zip,
            address: body.address !== undefined ? String(body.address).trim() : existing.address,
            phone: body.phone !== undefined ? String(body.phone).trim() : existing.phone,
            brands_carried:
              body.brandsCarried !== undefined
                ? String(body.brandsCarried).trim()
                : existing.brands_carried,
            active: body.active !== undefined ? Boolean(body.active) : existing.active,
          },
        });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'DELETE' && rawPathname.startsWith('/api/admin/dealer-locations/')) {
        const id = matchSingleParam(rawPathname, '/api/admin/dealer-locations/');
        if (!id) {
          return jsonResponse(request, env, 400, { error: 'Valid dealer location ID is required' });
        }
        await sbRequest(env, `dealer_locations?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      if (request.method === 'GET' && pathname === '/api/admin/export') {
        return jsonResponse(request, env, 200, await getStorefrontSnapshot(env));
      }

      if (request.method === 'POST' && pathname === '/api/admin/reset') {
        await resetSupabaseCatalog(env);
        return jsonResponse(request, env, 200, { ok: true, snapshot: await getStorefrontSnapshot(env) });
      }

      return jsonResponse(request, env, 404, { error: 'Admin endpoint not found' });
    }

    return jsonResponse(request, env, 404, { error: 'API route not found' });
  } catch (err) {
    const status = err instanceof HttpError ? err.statusCode : 500;
    return jsonResponse(request, env, status, { error: err?.message || 'Internal server error' });
  }
}
