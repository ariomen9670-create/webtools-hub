function computeJsonStats(value, depth = 0) {
  if (value === null || typeof value !== 'object') {
    return { keys: 0, arrays: 0, depth };
  }
  if (Array.isArray(value)) {
    return value.reduce(
      (acc, item) => {
        const child = computeJsonStats(item, depth + 1);
        return {
          keys: acc.keys + child.keys,
          arrays: acc.arrays + child.arrays,
          depth: Math.max(acc.depth, child.depth),
        };
      },
      { keys: 0, arrays: 1, depth: depth + 1 },
    );
  }
  const entries = Object.values(value);
  return entries.reduce(
    (acc, item) => {
      const child = computeJsonStats(item, depth + 1);
      return {
        keys: acc.keys + child.keys,
        arrays: acc.arrays + child.arrays,
        depth: Math.max(acc.depth, child.depth),
      };
    },
    { keys: entries.length, arrays: 0, depth: depth + 1 },
  );
}

function sortJsonKeys(value) {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (value && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(value[key]);
    }
    return sorted;
  }
  return value;
}

function describeJsonError(raw, message) {
  const posMatch = String(message).match(/position\s+(\d+)/i);
  if (!posMatch) return `Invalid JSON: ${message}`;
  const pos = Number(posMatch[1]);
  const upToPos = raw.slice(0, pos);
  const line = upToPos.split('\n').length;
  const col = pos - upToPos.lastIndexOf('\n');
  return `Invalid JSON at line ${line}, column ${col}: ${message}`;
}

/**
 * Validate a JSON string and compute structural metrics.
 */
export function validateJson(raw) {
  const text = String(raw ?? '');
  if (!text.trim()) {
    return { ok: false, error: 'Enter JSON text to validate or format.' };
  }
  try {
    const parsed = JSON.parse(text);
    const stats = computeJsonStats(parsed);
    return {
      ok: true,
      parsed,
      stats: {
        ...stats,
        bytes: new TextEncoder().encode(text).length,
        rootType: Array.isArray(parsed) ? 'array' : parsed === null ? 'null' : typeof parsed,
      },
    };
  } catch (error) {
    return { ok: false, error: describeJsonError(text, error.message) };
  }
}

/**
 * Format valid JSON with chosen indentation and optional recursive key sorting.
 */
export function formatJson(raw, { indent = 2, sortKeys = false } = {}) {
  const check = validateJson(raw);
  if (!check.ok) return check;
  const normalized = sortKeys ? sortJsonKeys(check.parsed) : check.parsed;
  const spacer = indent === 'tab' ? '\t' : Number(indent) || 2;
  const output = JSON.stringify(normalized, null, spacer);
  return {
    ok: true,
    output,
    stats: {
      ...check.stats,
      outputBytes: new TextEncoder().encode(output).length,
    },
  };
}

/**
 * Minify valid JSON into a compact single-line string.
 */
export function minifyJson(raw, { sortKeys = false } = {}) {
  const check = validateJson(raw);
  if (!check.ok) return check;
  const normalized = sortKeys ? sortJsonKeys(check.parsed) : check.parsed;
  const output = JSON.stringify(normalized);
  return {
    ok: true,
    output,
    stats: {
      ...check.stats,
      outputBytes: new TextEncoder().encode(output).length,
    },
  };
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * UTF-8 safe Base64 encoder with optional URL-safe output (no padding).
 */
export function encodeBase64(raw, { urlSafe = false } = {}) {
  const text = String(raw ?? '');
  if (!text) return { ok: false, error: 'Enter text to encode as Base64.' };
  try {
    const bytes = new TextEncoder().encode(text);
    const standard = bytesToBase64(bytes);
    const output = urlSafe
      ? standard.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
      : standard;
    return { ok: true, output, inputBytes: bytes.length, outputLength: output.length };
  } catch {
    return { ok: false, error: 'Could not encode this input as Base64.' };
  }
}

/**
 * UTF-8 safe Base64 decoder supporting standard and URL-safe variants.
 */
export function decodeBase64(raw, { urlSafe = false } = {}) {
  const compact = String(raw ?? '').replace(/\s+/g, '');
  if (!compact) return { ok: false, error: 'Enter a Base64 string to decode.' };

  let normalized = urlSafe ? compact.replace(/-/g, '+').replace(/_/g, '/') : compact;
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    return { ok: false, error: 'Invalid Base64 characters detected.' };
  }
  const remainder = normalized.length % 4;
  if (remainder === 1) {
    return { ok: false, error: 'Invalid Base64 length. Check for missing characters.' };
  }
  if (remainder > 0) {
    normalized += '='.repeat(4 - remainder);
  }

  try {
    const bytes = base64ToBytes(normalized);
    const output = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return { ok: true, output, outputBytes: bytes.length };
  } catch {
    return { ok: false, error: 'Could not decode Base64. Verify the input string is valid.' };
  }
}

/**
 * URL encode a full URI or URI component.
 */
export function encodeUrl(raw, { mode = 'component' } = {}) {
  const text = String(raw ?? '');
  if (!text) return { ok: false, error: 'Enter text or a URL to encode.' };
  try {
    const output = mode === 'uri' ? encodeURI(text) : encodeURIComponent(text);
    return { ok: true, output };
  } catch {
    return { ok: false, error: 'Could not URL-encode this input.' };
  }
}

/**
 * URL decode a full URI or URI component with optional '+' -> space conversion.
 */
export function decodeUrl(raw, { mode = 'component', plusAsSpace = false } = {}) {
  const text = String(raw ?? '');
  if (!text) return { ok: false, error: 'Enter an encoded URL or text to decode.' };
  const prepared = plusAsSpace ? text.replace(/\+/g, ' ') : text;
  try {
    const output = mode === 'uri' ? decodeURI(prepared) : decodeURIComponent(prepared);
    return { ok: true, output };
  } catch {
    return { ok: false, error: 'Malformed percent-encoding sequence found (for example, "%E0%A4%A").' };
  }
}

/**
 * Extract key/value query parameters from a URL or raw query string.
 */
export function parseQueryParams(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return [];
  let query = text;
  if (text.includes('?')) {
    query = text.slice(text.indexOf('?') + 1).split('#')[0];
  } else if (text.includes('://')) {
    return [];
  } else if (query.startsWith('?')) {
    query = query.slice(1);
  }
  if (!query.includes('=')) return [];
  const params = new URLSearchParams(query);
  return [...params.entries()].map(([key, value]) => ({ key, value }));
}

function generateSingleUuidV4() {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj) {
    throw new Error('Secure Web Crypto API is not available in this environment.');
  }
  if (typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  const bytes = new Uint8Array(16);
  cryptoObj.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Generate cryptographically random UUID v4 strings.
 */
export function generateUuids({ count = 1, uppercase = false, hyphens = true, format = 'plain' } = {}) {
  const parsedCount = Number(count);
  if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 100) {
    throw new Error('Count must be a whole number between 1 and 100.');
  }
  const results = [];
  for (let i = 0; i < parsedCount; i += 1) {
    let value = generateSingleUuidV4();
    if (!hyphens) value = value.replace(/-/g, '');
    if (uppercase) value = value.toUpperCase();
    if (format === 'braces') value = `{${value}}`;
    else if (format === 'urn') value = `urn:uuid:${value}`;
    results.push(value);
  }
  return results;
}

/**
 * Compute SHA-256 digest of text or raw bytes using SubtleCrypto.
 */
export async function computeSha256(input) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || !cryptoObj.subtle) {
    throw new Error('Web Crypto SubtleCrypto API requires HTTPS or localhost.');
  }
  const bytes =
    input instanceof Uint8Array
      ? input
      : input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : new TextEncoder().encode(String(input ?? ''));
  const digestBuffer = await cryptoObj.subtle.digest('SHA-256', bytes);
  const digestBytes = new Uint8Array(digestBuffer);
  const hex = [...digestBytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return {
    hex,
    hexUpper: hex.toUpperCase(),
    base64: bytesToBase64(digestBytes),
    byteLength: bytes.byteLength,
  };
}

/**
 * Parse a Unix timestamp (seconds/ms auto-detect or explicit) into a Date.
 */
export function parseTimestamp(raw, unit = 'auto') {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, error: 'Enter a Unix timestamp (for example, 1700000000).' };
  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    return { ok: false, error: 'Enter digits only (optional leading minus for pre-1970 dates).' };
  }
  const numeric = Number(text);
  if (!Number.isFinite(numeric)) {
    return { ok: false, error: 'Timestamp number is out of range.' };
  }

  let detectedUnit = unit;
  if (unit === 'auto') {
    detectedUnit = Math.abs(numeric) >= 1e11 ? 'milliseconds' : 'seconds';
  }
  const ms = detectedUnit === 'milliseconds' ? numeric : numeric * 1000;
  // ECMAScript Date valid range is ±8.64e15 ms
  if (Math.abs(ms) > 8.64e15) {
    return { ok: false, error: 'Timestamp exceeds valid calendar range (±275,000 years).' };
  }
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: 'Could not convert timestamp into a valid date.' };
  }
  return { ok: true, date, detectedUnit, milliseconds: date.getTime() };
}

/**
 * Format a relative time label against a reference instant.
 */
export function formatRelativeTime(targetDate, nowDate = new Date()) {
  const diffSeconds = Math.round((targetDate.getTime() - nowDate.getTime()) / 1000);
  const abs = Math.abs(diffSeconds);
  const suffix = diffSeconds >= 0 ? 'from now' : 'ago';

  if (abs < 5) return 'just now';
  if (abs < 60) return `${abs} ${abs === 1 ? 'second' : 'seconds'} ${suffix}`;
  const mins = Math.floor(abs / 60);
  if (mins < 60) return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ${suffix}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ${suffix}`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ${suffix}`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'} ${suffix}`;
  const years = Math.floor(days / 365);
  return `${years} ${years === 1 ? 'year' : 'years'} ${suffix}`;
}

/**
 * Build structured timestamp output formats for a Date.
 */
export function formatDateOutputs(date, nowDate = new Date()) {
  return {
    unixSeconds: Math.floor(date.getTime() / 1000),
    unixMilliseconds: date.getTime(),
    iso8601: date.toISOString(),
    utcString: date.toUTCString(),
    localString: date.toLocaleString(undefined, {
      dateStyle: 'full',
      timeStyle: 'long',
    }),
    relative: formatRelativeTime(date, nowDate),
  };
}
