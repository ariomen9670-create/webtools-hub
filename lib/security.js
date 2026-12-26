const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/';
const AMBIGUOUS = new Set(['0', 'O', '1', 'l', 'I']);

function stripAmbiguous(str) {
  return [...str].filter((ch) => !AMBIGUOUS.has(ch)).join('');
}

/**
 * Return enabled character groups honoring the excludeAmbiguous toggle.
 */
export function getCharsetGroups({
  uppercase = true,
  lowercase = true,
  numbers = true,
  symbols = true,
  excludeAmbiguous = false,
} = {}) {
  const filter = (set) => (excludeAmbiguous ? stripAmbiguous(set) : set);
  const groups = [];
  if (uppercase) groups.push(filter(UPPER));
  if (lowercase) groups.push(filter(LOWER));
  if (numbers) groups.push(filter(DIGITS));
  if (symbols) groups.push(filter(SYMBOLS));
  return groups.filter((g) => g.length > 0);
}

/**
 * Build the combined character pool for password generation.
 */
export function buildCharset(options = {}) {
  return getCharsetGroups(options).join('');
}

/**
 * Draw a uniform random integer in [0, maxExclusive) using crypto.getRandomValues
 * with rejection sampling to eliminate modulo bias.
 */
function secureRandomInt(maxExclusive) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Cryptographically secure random generation is unavailable.');
  }
  const range = 0x100000000;
  const limit = range - (range % maxExclusive);
  const buf = new Uint32Array(1);
  let value;
  do {
    cryptoObj.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % maxExclusive;
}

/**
 * Calculate estimated password entropy in bits.
 */
export function calculateEntropy(length, charsetSize) {
  if (!length || length <= 0 || !charsetSize || charsetSize <= 1) return 0;
  return Math.round(length * Math.log2(charsetSize) * 10) / 10;
}

/**
 * Map entropy bits to a human-readable strength descriptor.
 */
export function getStrengthInfo(entropyBits) {
  if (entropyBits < 40) return { level: 'weak', label: 'Weak', percent: 25 };
  if (entropyBits < 60) return { level: 'fair', label: 'Fair', percent: 50 };
  if (entropyBits < 85) return { level: 'good', label: 'Good', percent: 75 };
  return { level: 'strong', label: 'Strong', percent: 100 };
}

/**
 * Generate a single cryptographically random password containing at least
 * one character from each enabled character group.
 */
export function generatePassword(options = {}) {
  const length = Number(options.length ?? 16);
  if (!Number.isInteger(length) || length < 6 || length > 128) {
    throw new Error('Password length must be a whole number between 6 and 128.');
  }

  const groups = getCharsetGroups(options);
  if (groups.length === 0) {
    throw new Error('Select at least one character type.');
  }
  if (length < groups.length) {
    throw new Error(`Password length must be at least ${groups.length} to include all selected character types.`);
  }

  const pool = groups.join('');
  const chars = groups.map((group) => group[secureRandomInt(group.length)]);

  while (chars.length < length) {
    chars.push(pool[secureRandomInt(pool.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

/**
 * Generate a batch of cryptographically random passwords.
 */
export function generatePasswords(options = {}) {
  const count = Number(options.count ?? 1);
  if (!Number.isInteger(count) || count < 1 || count > 20) {
    throw new Error('Batch count must be a whole number between 1 and 20.');
  }
  const results = [];
  for (let i = 0; i < count; i += 1) {
    results.push(generatePassword(options));
  }
  return results;
}
