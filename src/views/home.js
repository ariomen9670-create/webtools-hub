import { el, clearAndAppend } from '../core/dom.js';
import { createIcon } from '../core/icons.js';
import { CATEGORIES, TOOLS, filterTools, getCategoryById } from '../registry.js';

/**
 * Render an individual tool card with favourite toggle.
 */
export function renderToolCard(tool, { isFavorite, onToggleFavorite }) {
  const category = getCategoryById(tool.category);
  const favBtn = el(
    'button',
    {
      type: 'button',
      className: 'fav-btn',
      'aria-pressed': String(isFavorite),
      'aria-label': isFavorite ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`,
      title: isFavorite ? 'Remove from favourites' : 'Add to favourites',
      onClick: (event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggleFavorite(tool.id);
      },
    },
    createIcon('star', 16),
  );

  return el(
    'article',
    { className: 'tool-card', dataset: { toolId: tool.id, category: tool.category } },
    el(
      'div',
      { className: 'tool-card-top' },
      el('div', { className: 'tool-icon-box' }, createIcon(tool.icon, 20)),
      favBtn,
    ),
    el(
      'h3',
      { className: 'tool-card-title' },
      el(
        'a',
        { href: `#/tool/${tool.id}`, className: 'tool-card-link' },
        tool.name,
      ),
    ),
    el('p', { className: 'tool-card-desc' }, tool.description),
    el(
      'div',
      { className: 'tool-card-footer' },
      el('span', { className: 'category-tag' }, category ? category.label : tool.category),
      el(
        'span',
        { className: 'inline-group', 'aria-hidden': 'true' },
        'Open',
        createIcon('arrowRight', 14),
      ),
    ),
  );
}

/**
 * Render the home view with hero search, category filters, favourites strip, and tool grid.
 */
export function renderHomeView(container, state) {
  const { category, query, favorites, onSearchChange, onToggleFavorite } = state;
  const favSet = new Set(favorites);
  const filtered = filterTools(TOOLS, { category, query, favorites });
  const favoriteTools = TOOLS.filter((t) => favSet.has(t.id));

  const searchInput = el('input', {
    id: 'home-search-input',
    className: 'search-input',
    type: 'search',
    value: query,
    placeholder: 'Search tools (e.g. JSON, base64, password, QR)…',
    autocomplete: 'off',
    spellcheck: 'false',
    onInput: (event) => {
      onSearchChange(event.target.value, 'home');
    },
  });

  const clearBtn = el(
    'button',
    {
      type: 'button',
      className: 'search-clear',
      'aria-label': 'Clear search',
      hidden: !query,
      onClick: () => {
        onSearchChange('', 'home');
        searchInput.focus();
      },
    },
    createIcon('x', 15),
  );

  const hero = el(
    'section',
    { className: 'home-hero', 'aria-labelledby': 'hero-heading' },
    el(
      'div',
      {},
      el('p', { className: 'hero-eyebrow' }, 'Local-first utility workbench'),
      el('h1', { id: 'hero-heading', className: 'hero-title' }, 'WebTools Hub'),
      el(
        'p',
        { className: 'hero-subtitle' },
        'Fifteen fast, dependable tools for text, developers, security, images, and everyday math. Everything runs inside your browser with zero uploads and no account required.',
      ),
    ),
    el(
      'div',
      { className: 'hero-controls' },
      el(
        'form',
        {
          className: 'search-box',
          role: 'search',
          onSubmit: (event) => event.preventDefault(),
        },
        el('label', { htmlFor: 'home-search-input', className: 'sr-only' }, 'Search all utility tools'),
        el('span', { className: 'search-box-icon', 'aria-hidden': 'true' }, createIcon('search', 17)),
        searchInput,
        clearBtn,
      ),
      el(
        'div',
        { className: 'hero-meta' },
        el('span', { className: 'hero-meta-item' }, createIcon('shield', 15), 'Zero uploads'),
        el('span', { className: 'hero-meta-item' }, createIcon('lock', 15), 'Web Crypto security'),
        el('span', { className: 'hero-meta-item tabular' }, `${TOOLS.length} tools · ${CATEGORIES.length} categories`),
      ),
    ),
  );

  // Filter chips
  const chips = [
    { id: 'all', label: 'All tools', count: TOOLS.length },
    { id: 'favorites', label: 'Favourites', count: favorites.length },
    ...CATEGORIES.map((cat) => ({
      id: cat.id,
      label: cat.label,
      count: TOOLS.filter((t) => t.category === cat.id).length,
    })),
  ];

  const filterBar = el(
    'nav',
    { className: 'filter-bar', 'aria-label': 'Filter tools by category' },
    chips.map((chip) => {
      const href = chip.id === 'all' ? '#/' : `#/category/${chip.id}`;
      return el(
        'a',
        {
          href,
          className: 'filter-chip',
          role: 'button',
          'aria-pressed': String(category === chip.id),
          dataset: { filterCategory: chip.id },
        },
        el('span', {}, chip.label),
        el('span', { className: 'chip-count' }, String(chip.count)),
      );
    }),
  );

  const sections = [hero, filterBar];

  // Show Favourites quick section on "All" when not searching and user has saved favourites.
  if (category === 'all' && !query && favoriteTools.length > 0) {
    sections.push(
      el(
        'section',
        { className: 'favorites-section', 'aria-labelledby': 'favorites-heading' },
        el(
          'div',
          { className: 'section-heading-row' },
          el('h2', { id: 'favorites-heading', className: 'section-heading' }, 'Favourites'),
          el('span', { className: 'section-count tabular' }, `${favoriteTools.length} pinned`),
        ),
        el(
          'div',
          { className: 'tool-grid' },
          favoriteTools.map((tool) =>
            renderToolCard(tool, { isFavorite: true, onToggleFavorite }),
          ),
        ),
      ),
    );
  }

  const activeCategoryObj = getCategoryById(category);
  const gridTitle = query
    ? `Search results for “${query.trim()}”`
    : category === 'favorites'
      ? 'Favourites'
      : activeCategoryObj
        ? `${activeCategoryObj.label} tools`
        : 'All tools';

  const resultsContent =
    filtered.length > 0
      ? el(
          'div',
          { className: 'tool-grid', id: 'tool-grid' },
          filtered.map((tool) =>
            renderToolCard(tool, { isFavorite: favSet.has(tool.id), onToggleFavorite }),
          ),
        )
      : renderEmptyFilteredState({ category, query, onSearchChange });

  sections.push(
    el(
      'section',
      { 'aria-labelledby': 'catalog-heading' },
      el(
        'div',
        { className: 'section-heading-row' },
        el('h2', { id: 'catalog-heading', className: 'section-heading' }, gridTitle),
        el(
          'span',
          { className: 'section-count tabular', 'aria-live': 'polite' },
          `${filtered.length} ${filtered.length === 1 ? 'tool' : 'tools'}`,
        ),
      ),
      resultsContent,
    ),
  );

  clearAndAppend(container, ...sections);
}

function renderEmptyFilteredState({ category, query, onSearchChange }) {
  if (category === 'favorites' && !query) {
    return el(
      'div',
      { className: 'empty-state' },
      createIcon('star', 28),
      el('h3', {}, 'No favourites yet'),
      el('p', { className: 'tool-description' }, 'Star any tool to pin it here for quick access. Favourites are stored locally in your browser.'),
      el('a', { href: '#/', className: 'btn btn-primary' }, 'Browse all tools'),
    );
  }

  return el(
    'div',
    { className: 'empty-state' },
    createIcon('search', 28),
    el('h3', {}, 'No matching tools'),
    el('p', { className: 'tool-description' }, 'Try a shorter keyword or clear your active filter to view all tools.'),
    el(
      'div',
      { className: 'btn-row' },
      query
        ? el(
            'button',
            {
              type: 'button',
              className: 'btn btn-primary',
              onClick: () => onSearchChange('', 'home'),
            },
            'Clear search',
          )
        : null,
      el('a', { href: '#/', className: 'btn' }, 'Show all tools'),
    ),
  );
}
