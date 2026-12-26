import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, formatBytes } from '../../src/core/router.js';
import { loadFavorites, toggleFavorite, loadTheme, saveTheme } from '../../src/core/storage.js';
import { TOOLS, filterTools } from '../../src/registry.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
  };
}

describe('router', () => {
  it('parses home routes correctly', () => {
    assert.deepEqual(parseRoute(''), { name: 'home', category: 'all' });
    assert.deepEqual(parseRoute('#'), { name: 'home', category: 'all' });
    assert.deepEqual(parseRoute('#/'), { name: 'home', category: 'all' });
  });

  it('parses category and tool routes', () => {
    assert.deepEqual(parseRoute('#/category/developer'), { name: 'home', category: 'developer' });
    assert.deepEqual(parseRoute('#/category/favorites'), { name: 'home', category: 'favorites' });
    assert.deepEqual(parseRoute('#/tool/json-formatter'), { name: 'tool', toolId: 'json-formatter' });
  });

  it('returns not-found for unknown paths', () => {
    assert.deepEqual(parseRoute('#/does-not-exist'), { name: 'not-found', path: '/does-not-exist' });
    assert.deepEqual(parseRoute('#/tool/bad/extra'), { name: 'not-found', path: '/tool/bad/extra' });
  });

  it('formats bytes cleanly', () => {
    assert.equal(formatBytes(0), '0 B');
    assert.equal(formatBytes(512), '512 B');
    assert.equal(formatBytes(1536), '1.50 KB');
    assert.equal(formatBytes(1024 * 1024 * 2.5), '2.50 MB');
    assert.equal(formatBytes(-5), '0 B');
  });
});

describe('storage', () => {
  it('toggles and persists favourites immutably', () => {
    const store = createMemoryStorage();
    assert.deepEqual(loadFavorites(store), []);
    const added = toggleFavorite('json-formatter', store);
    assert.equal(added.isFavorite, true);
    assert.deepEqual(added.favorites, ['json-formatter']);
    const removed = toggleFavorite('json-formatter', store);
    assert.equal(removed.isFavorite, false);
    assert.deepEqual(removed.favorites, []);
  });

  it('handles corrupt favourites JSON and disabled storage', () => {
    const corrupt = createMemoryStorage({ 'webtools-hub:favorites': '{broken' });
    assert.deepEqual(loadFavorites(corrupt), []);
    const throwing = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    };
    assert.deepEqual(loadFavorites(throwing), []);
    assert.equal(saveTheme('dark', throwing), false);
  });

  it('validates theme preference values', () => {
    const store = createMemoryStorage();
    assert.equal(loadTheme(store), null);
    assert.equal(saveTheme('dark', store), true);
    assert.equal(loadTheme(store), 'dark');
    assert.equal(saveTheme('sepia', store), false);
    assert.equal(loadTheme(store), 'dark');
  });
});

describe('registry filterTools', () => {
  it('contains all 15 required tools', () => {
    assert.equal(TOOLS.length, 15);
    const ids = TOOLS.map((t) => t.id);
    assert.equal(new Set(ids).size, 15);
  });

  it('filters by category, favourites, and multi-word query', () => {
    assert.equal(filterTools(TOOLS, { category: 'developer' }).length, 6);
    assert.equal(filterTools(TOOLS, { category: 'text' }).length, 2);
    assert.equal(filterTools(TOOLS, { category: 'security' }).length, 1);
    assert.equal(filterTools(TOOLS, { category: 'image' }).length, 2);
    assert.equal(filterTools(TOOLS, { category: 'everyday' }).length, 4);
    assert.equal(filterTools(TOOLS, { category: 'favorites', favorites: ['base64', 'qr-code-generator'] }).length, 2);
    assert.equal(filterTools(TOOLS, { query: 'sha 256' }).length, 1);
    assert.equal(filterTools(TOOLS, { query: 'zzzznonexistent' }).length, 0);
  });
});
