import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function loadEnvIfPresent(rootDir = process.cwd()) {
  const envPath = path.join(rootDir, '.env');
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
    } catch {
      // Ignore if already loaded
    }
  }
}

loadEnvIfPresent();

const FALLBACK_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const INSECURE_SECRETS = new Set([
  '',
  'change-me-random-secret',
  'tractorcanopz-local-dev-secret-change-in-prod-2026',
]);
const INSECURE_PASSWORDS = new Set([
  '',
  'change-me-strong-password',
]);

export function assertProductionSecrets() {
  if (process.env.NODE_ENV !== 'production') return;
  const secret = String(process.env.JWT_SECRET || '').trim();
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim();
  const adminPassword = String(process.env.ADMIN_PASSWORD || '');
  if (!secret || INSECURE_SECRETS.has(secret) || secret.length < 32) {
    throw new Error(
      'FATAL: In production, JWT_SECRET must be configured with a strong random secret (32+ chars).'
    );
  }
  if (!adminEmail || !adminPassword || INSECURE_PASSWORDS.has(adminPassword) || adminPassword.length < 10) {
    throw new Error(
      'FATAL: In production, ADMIN_EMAIL and a strong ADMIN_PASSWORD (10+ chars) must be configured.'
    );
  }
}

function getSecret() {
  const configured = String(process.env.JWT_SECRET || '').trim();
  if (process.env.NODE_ENV === 'production') {
    if (!configured || INSECURE_SECRETS.has(configured)) {
      throw new Error('JWT_SECRET is missing or insecure in production.');
    }
    return configured;
  }
  return configured || FALLBACK_EPHEMERAL_SECRET;
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

function timingSafeStrEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(emailInput, passwordInput) {
  const envEmail = String(process.env.ADMIN_EMAIL || '').trim();
  const envPassword = String(process.env.ADMIN_PASSWORD || '');
  const envName = String(process.env.ADMIN_NAME || 'Tractorcanopz Admin').trim();

  if (!envEmail || !envPassword) {
    return {
      ok: false,
      error: 'Administrator credentials are not configured on the server.',
    };
  }

  const normalizedInputEmail = String(emailInput || '').trim().toLowerCase();
  const normalizedEnvEmail = envEmail.toLowerCase();

  if (
    timingSafeStrEqual(normalizedInputEmail, normalizedEnvEmail) &&
    timingSafeStrEqual(String(passwordInput || ''), envPassword)
  ) {
    return {
      ok: true,
      user: {
        email: envEmail,
        name: envName,
        role: 'admin',
      },
    };
  }
  return { ok: false, error: 'Invalid admin email or password.' };
}

export function signToken(payload, ttlSeconds = 60 * 60 * 24) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
    })
  );
  const signature = crypto
    .createHmac('sha256', getSecret())
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${header}.${body}.${signature}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSecret())
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  if (!timingSafeStrEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(body));
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = String(req?.headers?.cookie || '');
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

export function buildAuthCookie(name, token, req, maxAgeSeconds = 60 * 60 * 24) {
  const isHttps = Boolean(
    req?.socket?.encrypted ||
      String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase() === 'https'
  );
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

export function clearAuthCookie(name, req) {
  return buildAuthCookie(name, '', req, 0);
}

function extractToken(req, cookieName) {
  const authHeader = req?.headers?.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req);
  return cookies[cookieName] || '';
}

export function requireAdmin(req) {
  const token = extractToken(req, 'tc_admin_token');
  if (!token) {
    return { ok: false, error: 'Missing admin authentication token.' };
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    return { ok: false, error: 'Invalid or expired admin token.' };
  }
  return { ok: true, session: payload };
}

export function requireDealer(req) {
  const token = extractToken(req, 'tc_dealer_token');
  if (!token) {
    return { ok: false, error: 'Missing dealer authentication token.' };
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'dealer') {
    return { ok: false, error: 'Invalid or expired dealer token.' };
  }
  return { ok: true, session: payload };
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const iterations = 100000;
  const derived = crypto
    .pbkdf2Sync(String(password), Buffer.from(salt, 'hex'), iterations, 32, 'sha256')
    .toString('hex');
  return `pbkdf2_sha256$${iterations}$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (storedHash.startsWith('pbkdf2_sha256$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    const saltHex = parts[2];
    const keyHex = parts[3];
    if (!Number.isInteger(iterations) || iterations < 10000 || !saltHex || !keyHex) {
      return false;
    }
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.pbkdf2Sync(
      String(password),
      Buffer.from(saltHex, 'hex'),
      iterations,
      keyBuf.length,
      'sha256'
    );
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  }
  if (!storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}
