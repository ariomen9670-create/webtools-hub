import { el } from './dom.js';

const TOAST_DURATION_MS = 2800;

/**
 * Display a brief accessible status toast in the bottom-right live region.
 *
 * @param {string} message
 * @param {'info' | 'error'} [variant]
 */
export function showToast(message, variant = 'info') {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const toast = el('div', {
    className: variant === 'error' ? 'toast toast-error' : 'toast',
    textContent: message,
  });

  region.appendChild(toast);

  // Keep live region concise when users trigger repeated copies.
  while (region.children.length > 3) {
    region.firstElementChild.remove();
  }

  setTimeout(() => {
    toast.remove();
  }, TOAST_DURATION_MS);
}
