/**
 * Parse a location hash string into a typed route descriptor.
 * Supports:
 *  - "" / "#" / "#/" -> { name: 'home', category: 'all' }
 *  - "#/category/:id" -> { name: 'home', category: id }
 *  - "#/tool/:id" -> { name: 'tool', toolId: id }
 *  - anything else -> { name: 'not-found', path }
 *
 * @param {string} hash
 * @returns {{ name: 'home', category: string } | { name: 'tool', toolId: string } | { name: 'not-found', path: string }}
 */
export function parseRoute(hash) {
  const raw = String(hash || '').replace(/^#/, '').trim();
  const normalized = raw === '' ? '/' : raw.startsWith('/') ? raw : `/${raw}`;
  const path = normalized.split('?')[0].replace(/\/+$/, '') || '/';

  if (path === '/') {
    return { name: 'home', category: 'all' };
  }

  const categoryMatch = path.match(/^\/category\/([a-z0-9-]+)$/);
  if (categoryMatch) {
    return { name: 'home', category: categoryMatch[1] };
  }

  const toolMatch = path.match(/^\/tool\/([a-z0-9-]+)$/);
  if (toolMatch) {
    return { name: 'tool', toolId: toolMatch[1] };
  }

  return { name: 'not-found', path };
}

/**
 * Format bytes into human-readable units (B, KB, MB, GB).
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}
