/**
 * Defense-in-depth URL and image path validation helpers for UI rendering.
 * Prevents javascript:, vbscript:, data:text/html, or protocol-relative // URLs.
 */

export function sanitizeHref(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const text = raw.trim();
  if (!text || text.startsWith('//') || text.includes('..')) return '';
  if (text.startsWith('/')) return text;
  try {
    const u = new URL(text);
    if (u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:' || u.protocol === 'tel:') {
      return u.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeEmbedUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const text = raw.trim();
  if (!text) return '';
  try {
    const u = new URL(text);
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

export function sanitizeMediaSrc(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const text = raw.trim();
  if (!text || text.startsWith('//') || text.includes('..')) return '';
  if (text.startsWith('/')) return text;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(text)) return text;
  try {
    const u = new URL(text);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}
