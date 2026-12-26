/**
 * Safe DOM element builder. Uses textContent for strings to prevent XSS.
 *
 * @param {string} tag
 * @param {Record<string, unknown>} [attrs]
 * @param {...unknown} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  if (attrs && typeof attrs === 'object') {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;

      if (key === 'className' || key === 'class') {
        node.className = String(value);
      } else if (key === 'htmlFor') {
        node.setAttribute('for', String(value));
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dKey, dVal] of Object.entries(value)) {
          if (dVal !== null && dVal !== undefined) {
            node.dataset[dKey] = String(dVal);
          }
        }
      } else if (key === 'style' && typeof value === 'object') {
        for (const [sKey, sVal] of Object.entries(value)) {
          node.style[sKey] = String(sVal);
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key === 'textContent') {
        node.textContent = String(value);
      } else if (key === 'value') {
        node.value = String(value);
      } else if (key === 'checked' || key === 'disabled' || key === 'readOnly' || key === 'selected' || key === 'hidden' || key === 'required') {
        node[key] = Boolean(value);
      } else if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }

  appendChildren(node, children);
  return node;
}

/**
 * Append nested arrays, DOM nodes, or text primitives safely.
 *
 * @param {Node} parent
 * @param {unknown[]} children
 */
export function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

/**
 * Replace all children of a container safely.
 *
 * @param {Element} container
 * @param {...unknown} children
 */
export function clearAndAppend(container, ...children) {
  const fragment = document.createDocumentFragment();
  appendChildren(fragment, children);
  container.replaceChildren(fragment);
}

/**
 * Build a reusable inline alert box element with controller helpers.
 *
 * @param {string} [id]
 * @returns {{ element: HTMLElement, show: (message: string, variant?: 'error' | 'ok' | 'warn') => void, clear: () => void }}
 */
export function createAlertBox(id) {
  const element = el('div', {
    id,
    className: 'alert alert-error',
    role: 'alert',
    'aria-live': 'polite',
    hidden: true,
  });

  return {
    element,
    show(message, variant = 'error') {
      element.className = `alert alert-${variant}`;
      element.setAttribute('role', variant === 'error' ? 'alert' : 'status');
      element.textContent = message;
      element.hidden = false;
    },
    clear() {
      element.textContent = '';
      element.hidden = true;
    },
  };
}
