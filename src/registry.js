export const CATEGORIES = Object.freeze([
  Object.freeze({ id: 'text', label: 'Text', description: 'Counting, transforming, and cleaning plain text.' }),
  Object.freeze({ id: 'developer', label: 'Developer', description: 'JSON, encoding, identifiers, hashing, and time.' }),
  Object.freeze({ id: 'security', label: 'Security', description: 'Cryptographically random credential generation.' }),
  Object.freeze({ id: 'image', label: 'Image', description: 'Client-side compression and resizing via Canvas.' }),
  Object.freeze({ id: 'everyday', label: 'Everyday', description: 'QR codes, units, dates, and color math.' }),
]);

/**
 * Single registry for all utility modules.
 * To add a tool: create src/tools/<category>/<id>.js exporting mount(container, ctx),
 * then append a single entry below.
 */
export const TOOLS = Object.freeze([
  // Text
  Object.freeze({
    id: 'word-counter',
    name: 'Word Counter',
    category: 'text',
    icon: 'fileText',
    description: 'Count words, characters, sentences, paragraphs, reading time, and top terms.',
    keywords: ['words', 'characters', 'letters', 'reading time', 'sentences', 'paragraphs', 'frequency'],
    load: () => import('./tools/text/word-counter.js'),
  }),
  Object.freeze({
    id: 'case-converter',
    name: 'Case Converter',
    category: 'text',
    icon: 'type',
    description: 'Convert text between UPPER, lower, Title, Sentence, camelCase, snake_case, and more.',
    keywords: ['uppercase', 'lowercase', 'title case', 'camelcase', 'snake_case', 'kebab-case', 'pascalcase'],
    load: () => import('./tools/text/case-converter.js'),
  }),

  // Developer
  Object.freeze({
    id: 'json-formatter',
    name: 'JSON Formatter & Validator',
    category: 'developer',
    icon: 'braces',
    description: 'Format, minify, sort keys, and validate JSON with line and column error positions.',
    keywords: ['json', 'prettify', 'beautify', 'minify', 'validate', 'parse', 'lint'],
    load: () => import('./tools/developer/json-formatter.js'),
  }),
  Object.freeze({
    id: 'base64',
    name: 'Base64 Encode / Decode',
    category: 'developer',
    icon: 'binary',
    description: 'Encode and decode UTF-8 text safely with standard or URL-safe Base64.',
    keywords: ['base64', 'encode', 'decode', 'utf8', 'url-safe', 'btoa', 'atob'],
    load: () => import('./tools/developer/base64.js'),
  }),
  Object.freeze({
    id: 'url-codec',
    name: 'URL Encode / Decode',
    category: 'developer',
    icon: 'link',
    description: 'Encode or decode URL components and inspect query string parameters.',
    keywords: ['url', 'uri', 'percent', 'encode', 'decode', 'query string', 'parameters'],
    load: () => import('./tools/developer/url-codec.js'),
  }),
  Object.freeze({
    id: 'uuid-generator',
    name: 'UUID Generator',
    category: 'developer',
    icon: 'fingerprint',
    description: 'Generate cryptographically random UUID v4 values in bulk with format options.',
    keywords: ['uuid', 'guid', 'v4', 'random', 'identifier', 'bulk'],
    load: () => import('./tools/developer/uuid-generator.js'),
  }),
  Object.freeze({
    id: 'sha256-hash',
    name: 'SHA-256 Hash',
    category: 'developer',
    icon: 'hash',
    description: 'Compute SHA-256 digests for text or local files using the Web Crypto API.',
    keywords: ['sha256', 'sha-256', 'hash', 'digest', 'checksum', 'verify', 'crypto'],
    load: () => import('./tools/developer/sha256-hash.js'),
  }),
  Object.freeze({
    id: 'timestamp-converter',
    name: 'Timestamp Converter',
    category: 'developer',
    icon: 'clock',
    description: 'Convert Unix timestamps (seconds or milliseconds) to ISO, UTC, local, and relative time.',
    keywords: ['unix', 'epoch', 'timestamp', 'date', 'iso', 'utc', 'milliseconds'],
    load: () => import('./tools/developer/timestamp-converter.js'),
  }),

  // Security
  Object.freeze({
    id: 'password-generator',
    name: 'Password Generator',
    category: 'security',
    icon: 'key',
    description: 'Create strong passwords locally with crypto.getRandomValues and zero modulo bias.',
    keywords: ['password', 'passphrase', 'random', 'csprng', 'entropy', 'security', 'crypto'],
    load: () => import('./tools/security/password-generator.js'),
  }),

  // Image
  Object.freeze({
    id: 'image-compressor',
    name: 'Image Compressor',
    category: 'image',
    icon: 'imageDown',
    description: 'Compress PNG, JPEG, and WebP images right in your browser with instant size savings.',
    keywords: ['image', 'compress', 'optimize', 'jpeg', 'webp', 'png', 'reduce size'],
    load: () => import('./tools/image/image-compressor.js'),
  }),
  Object.freeze({
    id: 'image-resizer',
    name: 'Image Resizer',
    category: 'image',
    icon: 'maximize',
    description: 'Resize images by exact dimensions, percentages, or presets with aspect-ratio lock.',
    keywords: ['image', 'resize', 'scale', 'dimensions', 'width', 'height', 'aspect ratio'],
    load: () => import('./tools/image/image-resizer.js'),
  }),

  // Everyday
  Object.freeze({
    id: 'qr-code-generator',
    name: 'QR Code Generator',
    category: 'everyday',
    icon: 'qrCode',
    description: 'Generate sharp SVG and PNG QR codes for URLs, text, Wi-Fi, or email offline.',
    keywords: ['qr', 'qrcode', 'barcode', 'svg', 'png', 'wifi', 'url'],
    load: () => import('./tools/everyday/qr-code-generator.js'),
  }),
  Object.freeze({
    id: 'unit-converter',
    name: 'Unit Converter',
    category: 'everyday',
    icon: 'ruler',
    description: 'Convert length, mass, temperature, data storage, area, volume, speed, and time.',
    keywords: ['unit', 'convert', 'metric', 'imperial', 'celsius', 'fahrenheit', 'bytes', 'length'],
    load: () => import('./tools/everyday/unit-converter.js'),
  }),
  Object.freeze({
    id: 'age-calculator',
    name: 'Age Calculator',
    category: 'everyday',
    icon: 'calendar',
    description: 'Calculate exact age in years, months, days, total elapsed time, and next birthday.',
    keywords: ['age', 'birthday', 'date', 'years', 'months', 'days', 'leap year'],
    load: () => import('./tools/everyday/age-calculator.js'),
  }),
  Object.freeze({
    id: 'color-converter',
    name: 'Color Converter',
    category: 'everyday',
    icon: 'palette',
    description: 'Convert HEX, RGB, HSL, HSV, and CMYK colors and check WCAG contrast ratios.',
    keywords: ['color', 'hex', 'rgb', 'hsl', 'cmyk', 'hsv', 'contrast', 'wcag'],
    load: () => import('./tools/everyday/color-converter.js'),
  }),
]);

export function getCategoryById(categoryId) {
  return CATEGORIES.find((c) => c.id === categoryId) || null;
}

export function getToolById(toolId) {
  return TOOLS.find((t) => t.id === toolId) || null;
}

export function isValidCategoryFilter(category) {
  return category === 'all' || category === 'favorites' || CATEGORIES.some((c) => c.id === category);
}

/**
 * Filter tools immutably by category, favourites list, and search query.
 *
 * @param {readonly object[]} tools
 * @param {{ category?: string, query?: string, favorites?: string[] }} options
 * @returns {object[]}
 */
export function filterTools(tools, { category = 'all', query = '', favorites = [] } = {}) {
  const favSet = new Set(favorites);
  const terms = String(query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return tools.filter((tool) => {
    if (category === 'favorites' && !favSet.has(tool.id)) return false;
    if (category !== 'all' && category !== 'favorites' && tool.category !== category) return false;
    if (terms.length === 0) return true;
    const haystack = [
      tool.name,
      tool.description,
      tool.category,
      ...(tool.keywords || []),
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
