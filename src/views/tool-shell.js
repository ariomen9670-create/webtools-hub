import { el, clearAndAppend } from '../core/dom.js';
import { createIcon } from '../core/icons.js';
import { TOOLS, getCategoryById } from '../registry.js';
import { renderToolCard } from './home.js';

/**
 * Render the shared chrome around every tool module and lazy-load the tool UI.
 */
export async function renderToolShell(container, tool, { favorites, onToggleFavorite, isCurrentRoute }) {
  const category = getCategoryById(tool.category);
  const favSet = new Set(favorites);
  const isFavorite = favSet.has(tool.id);

  const favBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-sm',
      id: 'tool-favorite-btn',
      'aria-pressed': String(isFavorite),
      onClick: () => {
        const updated = onToggleFavorite(tool.id);
        favBtn.setAttribute('aria-pressed', String(updated));
        favLabel.textContent = updated ? 'Favourited' : 'Favourite';
      },
    },
    createIcon('star', 15),
    (favLabelEl()),
  );

  let favLabel;
  function favLabelEl() {
    favLabel = el('span', {}, isFavorite ? 'Favourited' : 'Favourite');
    return favLabel;
  }

  const breadcrumb = el(
    'nav',
    { className: 'breadcrumb', 'aria-label': 'Breadcrumb' },
    el('a', { href: '#/' }, 'All tools'),
    createIcon('chevronRight', 14),
    el('a', { href: `#/category/${tool.category}` }, category ? category.label : tool.category),
    createIcon('chevronRight', 14),
    el('span', { 'aria-current': 'page' }, tool.name),
  );

  const header = el(
    'header',
    { className: 'tool-header' },
    el(
      'div',
      { className: 'tool-header-main' },
      el(
        'div',
        { className: 'tool-title-row' },
        el('div', { className: 'tool-icon-box' }, createIcon(tool.icon, 20)),
        el('h1', { className: 'tool-title' }, tool.name),
      ),
      el('p', { className: 'tool-description' }, tool.description),
      el(
        'p',
        { className: 'tool-privacy-line' },
        createIcon('shield', 14),
        'Runs locally in your browser. Inputs and files never leave your device.',
      ),
    ),
    el(
      'div',
      { className: 'tool-header-actions' },
      favBtn,
      el('a', { href: '#/', className: 'btn btn-sm' }, createIcon('arrowLeft', 15), 'All tools'),
    ),
  );

  const workspace = el('div', { id: 'tool-workspace' }, el('p', { className: 'loading-state' }, 'Loading tool…'));

  const related = TOOLS.filter((t) => t.id !== tool.id && t.category === tool.category).slice(0, 3);
  const fallbackRelated =
    related.length < 3
      ? [...related, ...TOOLS.filter((t) => t.id !== tool.id && !related.includes(t)).slice(0, 3 - related.length)]
      : related;

  const relatedSection = el(
    'section',
    { className: 'related-section', 'aria-labelledby': 'related-heading' },
    el(
      'div',
      { className: 'section-heading-row' },
      el('h2', { id: 'related-heading', className: 'section-heading' }, 'More tools'),
    ),
    el(
      'div',
      { className: 'tool-grid' },
      fallbackRelated.map((item) =>
        renderToolCard(item, { isFavorite: favSet.has(item.id), onToggleFavorite }),
      ),
    ),
  );

  clearAndAppend(container, breadcrumb, header, workspace, relatedSection);

  try {
    const mod = await tool.load();
    if (!isCurrentRoute()) return null;
    workspace.replaceChildren();
    const cleanup = mod.mount(workspace, { tool });
    return typeof cleanup === 'function' ? cleanup : null;
  } catch (error) {
    if (!isCurrentRoute()) return null;
    console.error(`Failed to load tool "${tool.id}":`, error);
    clearAndAppend(
      workspace,
      el(
        'div',
        { className: 'alert alert-error', role: 'alert' },
        `Unable to load ${tool.name}. Please reload the page and try again.`,
      ),
    );
    return null;
  }
}
