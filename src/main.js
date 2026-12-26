import { createIcon } from './core/icons.js';
import { loadFavorites, saveTheme, toggleFavorite } from './core/storage.js';
import { parseRoute } from './core/router.js';
import { getToolById, isValidCategoryFilter } from './registry.js';
import { renderHomeView } from './views/home.js';
import { renderToolShell } from './views/tool-shell.js';
import { renderNotFoundView } from './views/not-found.js';

const viewRoot = document.getElementById('view-root');
const headerSearchInput = document.getElementById('header-search-input');
const headerSearchForm = document.getElementById('header-search-form');
const themeToggleBtn = document.getElementById('theme-toggle');

const state = {
  searchQuery: '',
  favorites: loadFavorites(),
  routeToken: 0,
  cleanup: null,
};

function setupHeaderChrome() {
  const brandMark = document.getElementById('brand-mark');
  if (brandMark) brandMark.replaceChildren(createIcon('grid', 16));

  const searchIcon = document.getElementById('header-search-icon');
  if (searchIcon) searchIcon.replaceChildren(createIcon('search', 16));

  const favIcon = document.getElementById('header-fav-icon');
  if (favIcon) favIcon.replaceChildren(createIcon('star', 15));

  if (themeToggleBtn) {
    themeToggleBtn.replaceChildren(
      createIcon('moon', 16, 'icon-moon'),
      createIcon('sun', 16, 'icon-sun'),
    );
    syncThemeButton();
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      saveTheme(next);
      syncThemeButton();
    });
  }

  if (headerSearchForm && headerSearchInput) {
    headerSearchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (parseRoute(window.location.hash).name !== 'home') {
        window.location.hash = '#/';
      }
    });
    headerSearchInput.addEventListener('input', (event) => {
      handleSearchChange(event.target.value, 'header');
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) {
      return;
    }
    const homeInput = document.getElementById('home-search-input');
    const target = homeInput || headerSearchInput;
    if (target) {
      event.preventDefault();
      target.focus();
      target.select();
    }
  });
}

function syncThemeButton() {
  if (!themeToggleBtn) return;
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  themeToggleBtn.setAttribute('aria-label', label);
  themeToggleBtn.setAttribute('title', label);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0D1117' : '#1D4ED8');
}

function runCleanup() {
  if (typeof state.cleanup === 'function') {
    state.cleanup();
    state.cleanup = null;
  }
}

function handleToggleFavorite(toolId) {
  const result = toggleFavorite(toolId);
  state.favorites = result.favorites;
  const route = parseRoute(window.location.hash);
  if (route.name === 'home' && isValidCategoryFilter(route.category)) {
    renderCurrentHome(route.category, { restoreFocusId: null });
  }
  return result.isFavorite;
}

function handleSearchChange(nextQuery, source) {
  state.searchQuery = nextQuery;
  if (headerSearchInput && source !== 'header' && headerSearchInput.value !== nextQuery) {
    headerSearchInput.value = nextQuery;
  }

  const route = parseRoute(window.location.hash);
  if (route.name !== 'home') {
    window.location.hash = '#/';
    return;
  }
  renderCurrentHome(route.category, {
    restoreFocusId: source === 'home' ? 'home-search-input' : null,
  });
}

function renderCurrentHome(category, { restoreFocusId = null } = {}) {
  const selectionStart = restoreFocusId ? document.getElementById(restoreFocusId)?.selectionStart : null;
  document.title =
    category === 'all'
      ? 'WebTools Hub — Browser-Based Utility Platform'
      : `${category.charAt(0).toUpperCase() + category.slice(1)} Tools — WebTools Hub`;

  renderHomeView(viewRoot, {
    category,
    query: state.searchQuery,
    favorites: state.favorites,
    onSearchChange: handleSearchChange,
    onToggleFavorite: handleToggleFavorite,
  });

  if (restoreFocusId) {
    const input = document.getElementById(restoreFocusId);
    if (input) {
      input.focus();
      if (typeof selectionStart === 'number') {
        input.setSelectionRange(selectionStart, selectionStart);
      }
    }
  }
}

async function renderRoute() {
  runCleanup();
  const token = ++state.routeToken;
  const route = parseRoute(window.location.hash);

  if (route.name === 'home') {
    if (!isValidCategoryFilter(route.category)) {
      document.title = '404 — Page Not Found | WebTools Hub';
      renderNotFoundView(viewRoot, `#/category/${route.category}`);
      return;
    }
    renderCurrentHome(route.category);
    return;
  }

  if (route.name === 'tool') {
    const tool = getToolById(route.toolId);
    if (!tool) {
      document.title = '404 — Tool Not Found | WebTools Hub';
      renderNotFoundView(viewRoot, `#/tool/${route.toolId}`);
      return;
    }
    document.title = `${tool.name} — WebTools Hub`;
    window.scrollTo({ top: 0, behavior: 'auto' });
    const cleanup = await renderToolShell(viewRoot, tool, {
      favorites: state.favorites,
      onToggleFavorite: handleToggleFavorite,
      isCurrentRoute: () => state.routeToken === token,
    });
    if (state.routeToken === token && cleanup) {
      state.cleanup = cleanup;
    } else if (typeof cleanup === 'function') {
      cleanup();
    }
    return;
  }

  document.title = '404 — Page Not Found | WebTools Hub';
  renderNotFoundView(viewRoot, `#${route.path}`);
}

setupHeaderChrome();
window.addEventListener('hashchange', () => {
  renderRoute();
});
renderRoute();
