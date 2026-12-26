export const ALLOWED_IMAGE_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024; // 50 MB client-side guard
export const MAX_IMAGE_DIMENSION = 10000;

const MIME_TO_EXT = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
});

/**
 * Validate uploaded image file metadata before decoding locally.
 */
export function validateImageFileMeta(fileMeta) {
  if (!fileMeta) {
    return { ok: false, error: 'Please select an image file first.' };
  }
  const type = String(fileMeta.type || '').toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.includes(type)) {
    return {
      ok: false,
      error: 'Unsupported file type. Choose a PNG, JPEG, or WebP image.',
    };
  }
  if (!Number.isFinite(fileMeta.size) || fileMeta.size <= 0) {
    return { ok: false, error: 'The selected file is empty.' };
  }
  if (fileMeta.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'File exceeds the 50 MB browser processing limit.' };
  }
  return { ok: true };
}

/**
 * Compute target width/height respecting optional aspect-ratio lock.
 */
export function calculateAspectDimensions(origWidth, origHeight, { width, height, lockAspect = true } = {}) {
  const safeW = Math.max(1, Number(origWidth) || 1);
  const safeH = Math.max(1, Number(origHeight) || 1);
  const ratio = safeW / safeH;

  if (!lockAspect) {
    return {
      width: Math.max(1, Math.round(Number(width) || safeW)),
      height: Math.max(1, Math.round(Number(height) || safeH)),
    };
  }

  if (width !== undefined && width !== null && Number(width) > 0) {
    const nextW = Math.round(Number(width));
    return { width: nextW, height: Math.max(1, Math.round(nextW / ratio)) };
  }

  if (height !== undefined && height !== null && Number(height) > 0) {
    const nextH = Math.round(Number(height));
    return { width: Math.max(1, Math.round(nextH * ratio)), height: nextH };
  }

  return { width: Math.round(safeW), height: Math.round(safeH) };
}

/**
 * Guard canvas dimensions against browser memory exhaustion.
 */
export function validateResizeDimensions(width, height) {
  const w = Number(width);
  const h = Number(height);
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1) {
    return { ok: false, error: 'Width and height must be positive whole numbers.' };
  }
  if (w > MAX_IMAGE_DIMENSION || h > MAX_IMAGE_DIMENSION) {
    return {
      ok: false,
      error: `Maximum supported dimension is ${MAX_IMAGE_DIMENSION.toLocaleString()} px.`,
    };
  }
  return { ok: true };
}

/**
 * Calculate byte savings and percentage reduction (negative means larger).
 */
export function formatSavings(originalBytes, outputBytes) {
  if (!originalBytes || originalBytes <= 0) {
    return { savedBytes: 0, percent: 0 };
  }
  const savedBytes = originalBytes - outputBytes;
  const percent = Math.round((savedBytes / originalBytes) * 100);
  return { savedBytes, percent };
}

/**
 * Create a clean output filename with target extension.
 */
export function buildOutputFilename(originalName, mimeType, suffix = 'edited') {
  const ext = MIME_TO_EXT[mimeType] || 'png';
  const base = String(originalName || 'image')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'image';
  return `${base}-${suffix}.${ext}`;
}
