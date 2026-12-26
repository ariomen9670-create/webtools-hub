const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'from',
  'was', 'were', 'have', 'has', 'had', 'not', 'but', 'can', 'will', 'all',
  'one', 'out', 'use', 'any', 'into', 'our', 'about', 'more', 'when', 'who',
  'also', 'just', 'then', 'than', 'its', 'they', 'them', 'their', 'there',
]);

const WORDS_PER_MINUTE_READING = 220;
const WORDS_PER_MINUTE_SPEAKING = 135;

/**
 * Analyze plain text and return counts, reading/speaking estimates, and top terms.
 *
 * @param {string} rawText
 */
export function analyzeText(rawText) {
  const text = String(rawText ?? '');
  const trimmed = text.trim();
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s+/g, '').length;
  const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;

  if (!trimmed) {
    return {
      words: 0,
      characters,
      charactersNoSpaces,
      sentences: 0,
      paragraphs: 0,
      lines: 0,
      readingSeconds: 0,
      speakingSeconds: 0,
      topKeywords: [],
    };
  }

  const wordTokens = trimmed.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
  const words = wordTokens.length;
  const sentences = (trimmed.match(/[^.!?]+(?:[.!?]+|$)/g) || [])
    .map((segment) => segment.trim())
    .filter(Boolean).length;
  const paragraphs = trimmed
    .split(/\r?\n\s*\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean).length;

  const readingSeconds = Math.ceil((words / WORDS_PER_MINUTE_READING) * 60);
  const speakingSeconds = Math.ceil((words / WORDS_PER_MINUTE_SPEAKING) * 60);

  const counts = new Map();
  for (const token of wordTokens) {
    const normalized = token.toLowerCase();
    if (normalized.length < 3 || STOPWORDS.has(normalized)) continue;
    counts.set(normalized, (counts.get(normalized) || 0) + 1);
  }

  const topKeywords = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingSeconds,
    speakingSeconds,
    topKeywords,
  };
}

/**
 * Format seconds into a compact human label (e.g. "12 sec" or "2 min 15 sec").
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatDuration(totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return '0 sec';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} sec`;
}

function splitWords(text) {
  return String(text || '')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function capitalizeWord(word) {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export const CASE_FORMATS = Object.freeze([
  Object.freeze({ id: 'upper', label: 'UPPERCASE' }),
  Object.freeze({ id: 'lower', label: 'lowercase' }),
  Object.freeze({ id: 'title', label: 'Title Case' }),
  Object.freeze({ id: 'sentence', label: 'Sentence case' }),
  Object.freeze({ id: 'camel', label: 'camelCase' }),
  Object.freeze({ id: 'pascal', label: 'PascalCase' }),
  Object.freeze({ id: 'snake', label: 'snake_case' }),
  Object.freeze({ id: 'kebab', label: 'kebab-case' }),
  Object.freeze({ id: 'constant', label: 'CONSTANT_CASE' }),
  Object.freeze({ id: 'dot', label: 'dot.case' }),
  Object.freeze({ id: 'alternating', label: 'aLtErNaTiNg' }),
  Object.freeze({ id: 'inverse', label: 'iNVERSE cASE' }),
]);

/**
 * Convert text into the requested case format.
 *
 * @param {string} rawText
 * @param {string} format
 * @returns {string}
 */
export function convertCase(rawText, format) {
  const text = String(rawText ?? '');
  if (!text) return '';

  switch (format) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (match) => match.toUpperCase());
    case 'camel': {
      const words = splitWords(text);
      return words
        .map((w, i) => (i === 0 ? w.toLowerCase() : capitalizeWord(w)))
        .join('');
    }
    case 'pascal':
      return splitWords(text).map(capitalizeWord).join('');
    case 'snake':
      return splitWords(text).map((w) => w.toLowerCase()).join('_');
    case 'kebab':
      return splitWords(text).map((w) => w.toLowerCase()).join('-');
    case 'constant':
      return splitWords(text).map((w) => w.toUpperCase()).join('_');
    case 'dot':
      return splitWords(text).map((w) => w.toLowerCase()).join('.');
    case 'alternating': {
      let idx = 0;
      return [...text]
        .map((ch) => {
          if (!/[a-zA-Z]/.test(ch)) return ch;
          const out = idx % 2 === 0 ? ch.toLowerCase() : ch.toUpperCase();
          idx += 1;
          return out;
        })
        .join('');
    }
    case 'inverse':
      return [...text]
        .map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
        .join('');
    default:
      return text;
  }
}

/**
 * Return converted values for all supported case styles.
 *
 * @param {string} rawText
 */
export function getAllCases(rawText) {
  return CASE_FORMATS.map((fmt) => ({
    ...fmt,
    value: convertCase(rawText, fmt.id),
  }));
}
