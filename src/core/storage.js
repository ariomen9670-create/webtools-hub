const FAVORITES_KEY = 'webtools-hub:favorites';
const THEME_KEY = 'webtools-hub:theme';

/**
 * Safely read from a Storage-compatible object (handles disabled storage).
 *
 * @param {Storage | null | undefined} storage
 * @param {string} key
 * @returns {string | null}
 */
export function safeGetItem(storage, key) {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safely write to a Storage-compatible object.
 *
 * @param {Storage | null | undefined} storage
 * @param {string} key
 * @param {string} value
 * @returns {boolean}
 */
export function safeSetItem(storage, key, value) {
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function defaultStorage() {
  return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
}

/**
 * Load validated favourite tool IDs from localStorage.
 *
 * @param {Storage | null} [storage]
 * @returns {string[]}
 */
export function loadFavorites(storage = defaultStorage()) {
  const raw = safeGetItem(storage, FAVORITES_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set();
    for (const item of parsed) {
      if (typeof item === 'string' && /^[a-z0-9-]+$/.test(item)) {
        unique.add(item);
      }
    }
    return [...unique];
  } catch {
    return [];
  }
}

/**
 * Return a new favourites array with toolId toggled, and persist it.
 *
 * @param {string} toolId
 * @param {Storage | null} [storage]
 * @returns {{ favorites: string[], isFavorite: boolean }}
 */
export function toggleFavorite(toolId, storage = defaultStorage()) {
  const current = loadFavorites(storage);
  const exists = current.includes(toolId);
  const next = exists ? current.filter((id) => id !== toolId) : [...current, toolId];
  safeSetItem(storage, FAVORITES_KEY, JSON.stringify(next));
  return { favorites: next, isFavorite: !exists };
}

/**
 * Load stored theme preference ('light' | 'dark' | null).
 *
 * @param {Storage | null} [storage]
 * @returns {'light' | 'dark' | null}
 */
export function loadTheme(storage = defaultStorage()) {
  const raw = safeGetItem(storage, THEME_KEY);
  return raw === 'light' || raw === 'dark' ? raw : null;
}

/**
 * Save theme preference ('light' | 'dark').
 *
 * @param {'light' | 'dark'} theme
 * @param {Storage | null} [storage]
 * @returns {boolean}
 */
export function saveTheme(theme, storage = defaultStorage()) {
  if (theme !== 'light' && theme !== 'dark') return false;
  return safeSetItem(storage, THEME_KEY, theme);
}
