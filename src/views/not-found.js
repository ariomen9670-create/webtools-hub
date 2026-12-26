import { el, clearAndAppend } from '../core/dom.js';

/**
 * Render an in-app 404 view for unknown hash routes.
 */
export function renderNotFoundView(container, path) {
  clearAndAppend(
    container,
    el(
      'section',
      { className: 'empty-state', 'aria-labelledby': 'route-404-heading' },
      el('p', { className: 'empty-state-code', 'aria-hidden': 'true' }, '404'),
      el('h1', { id: 'route-404-heading' }, 'Page or tool not found'),
      el(
        'p',
        { className: 'tool-description' },
        `We could not find a tool or view matching “${path}”.`,
      ),
      el(
        'div',
        { className: 'btn-row' },
        el('a', { href: '#/', className: 'btn btn-primary' }, 'Back to all tools'),
        el('a', { href: '#/category/developer', className: 'btn' }, 'Developer tools'),
        el('a', { href: '#/category/everyday', className: 'btn' }, 'Everyday tools'),
      ),
    ),
  );
}
