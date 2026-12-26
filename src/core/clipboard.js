import { showToast } from './toast.js';

/**
 * Copy text to clipboard with execCommand fallback for older or restricted contexts.
 *
 * @param {string} text
 * @param {string} [label]
 * @returns {Promise<boolean>}
 */
export async function copyText(text, label = 'Output') {
  if (!text) {
    showToast('Nothing to copy yet.', 'error');
    return false;
  }

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
    } else {
      fallbackCopy(text);
    }
    showToast(`${label} copied to clipboard.`);
    return true;
  } catch {
    try {
      fallbackCopy(text);
      showToast(`${label} copied to clipboard.`);
      return true;
    } catch {
      showToast('Copy failed. Please select and copy manually.', 'error');
      return false;
    }
  }
}

function fallbackCopy(text) {
  const temp = document.createElement('textarea');
  temp.value = text;
  temp.setAttribute('readonly', '');
  temp.style.position = 'fixed';
  temp.style.opacity = '0';
  document.body.appendChild(temp);
  temp.select();
  const ok = document.execCommand('copy');
  temp.remove();
  if (!ok) throw new Error('execCommand copy failed');
}

/**
 * Sanitize a user-facing filename before triggering download.
 *
 * @param {string} filename
 * @returns {string}
 */
export function sanitizeFilename(filename) {
  const cleaned = String(filename || 'output.txt')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'output.txt';
}

/**
 * Trigger a browser download from a Blob and revoke the object URL safely.
 *
 * @param {Blob} blob
 * @param {string} filename
 */
export function downloadBlob(blob, filename) {
  const safeName = sanitizeFilename(filename);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Defer revocation so Safari/Firefox finish initiating the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Downloaded ${safeName}`);
}

/**
 * Trigger a browser download from plain text.
 *
 * @param {string} content
 * @param {string} filename
 * @param {string} [mimeType]
 * @returns {boolean}
 */
export function downloadText(content, filename, mimeType = 'text/plain;charset=utf-8') {
  if (!content) {
    showToast('Nothing to download yet.', 'error');
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, filename);
  return true;
}
