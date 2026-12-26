import qrcode from '../vendor/qrcode.mjs';
import { stringToBytes as utf8StringToBytes } from '../vendor/qrcode_UTF8.mjs';

// Enable UTF-8 encoding globally for international characters and emoji.
qrcode.stringToBytes = utf8StringToBytes;

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const VALID_EC_LEVELS = new Set(['L', 'M', 'Q', 'H']);

/**
 * Generate a QR code module matrix using vendored MIT qrcode-generator.
 */
export function generateQrMatrix(text, errorCorrection = 'M') {
  const content = String(text ?? '');
  if (!content.trim()) {
    throw new Error('Enter text, a URL, or Wi-Fi details to generate a QR code.');
  }
  const level = VALID_EC_LEVELS.has(errorCorrection) ? errorCorrection : 'M';
  try {
    const qr = qrcode(0, level);
    qr.addData(content);
    qr.make();
    const count = qr.getModuleCount();
    const modules = [];
    for (let row = 0; row < count; row += 1) {
      const rowValues = [];
      for (let col = 0; col < count; col += 1) {
        rowValues.push(qr.isDark(row, col));
      }
      modules.push(rowValues);
    }
    return { moduleCount: count, modules, errorCorrection: level };
  } catch {
    throw new Error('Content is too long for a QR code at this error-correction level. Shorten the text or pick level L.');
  }
}

/**
 * Render a QR matrix to a crisp standalone SVG string (hex-validated colors).
 */
export function buildQrSvgString(matrix, { size = 256, margin = 4, darkColor = '#111827', lightColor = '#FFFFFF' } = {}) {
  const fg = HEX_COLOR_RE.test(darkColor) ? darkColor : '#111827';
  const bg = HEX_COLOR_RE.test(lightColor) ? lightColor : '#FFFFFF';
  const quiet = Math.max(0, Math.min(12, Math.round(Number(margin) || 0)));
  const pxSize = Math.max(128, Math.min(1024, Math.round(Number(size) || 256)));
  const totalModules = matrix.moduleCount + quiet * 2;
  const rects = [];

  for (let row = 0; row < matrix.moduleCount; row += 1) {
    for (let col = 0; col < matrix.moduleCount; col += 1) {
      if (matrix.modules[row][col]) {
        rects.push(`M${col + quiet} ${row + quiet}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalModules}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges" role="img" aria-label="Generated QR code"><rect width="${totalModules}" height="${totalModules}" fill="${bg}"/><path d="${rects.join('')}" fill="${fg}"/></svg>`;
}

/* Unit Converter */
export const UNIT_CATEGORIES = Object.freeze([
  {
    id: 'length',
    label: 'Length',
    base: 'm',
    units: [
      { id: 'mm', label: 'Millimeter (mm)', factor: 0.001 },
      { id: 'cm', label: 'Centimeter (cm)', factor: 0.01 },
      { id: 'm', label: 'Meter (m)', factor: 1 },
      { id: 'km', label: 'Kilometer (km)', factor: 1000 },
      { id: 'in', label: 'Inch (in)', factor: 0.0254 },
      { id: 'ft', label: 'Foot (ft)', factor: 0.3048 },
      { id: 'yd', label: 'Yard (yd)', factor: 0.9144 },
      { id: 'mi', label: 'Mile (mi)', factor: 1609.344 },
    ],
  },
  {
    id: 'mass',
    label: 'Weight / Mass',
    base: 'kg',
    units: [
      { id: 'mg', label: 'Milligram (mg)', factor: 0.000001 },
      { id: 'g', label: 'Gram (g)', factor: 0.001 },
      { id: 'kg', label: 'Kilogram (kg)', factor: 1 },
      { id: 't', label: 'Metric ton (t)', factor: 1000 },
      { id: 'oz', label: 'Ounce (oz)', factor: 0.028349523125 },
      { id: 'lb', label: 'Pound (lb)', factor: 0.45359237 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    base: 'c',
    units: [
      { id: 'c', label: 'Celsius (°C)' },
      { id: 'f', label: 'Fahrenheit (°F)' },
      { id: 'k', label: 'Kelvin (K)' },
    ],
  },
  {
    id: 'data',
    label: 'Data Storage',
    base: 'B',
    units: [
      { id: 'bit', label: 'Bit (b)', factor: 0.125 },
      { id: 'B', label: 'Byte (B)', factor: 1 },
      { id: 'KB', label: 'Kilobyte (KB · 10³)', factor: 1000 },
      { id: 'MB', label: 'Megabyte (MB · 10⁶)', factor: 1e6 },
      { id: 'GB', label: 'Gigabyte (GB · 10⁹)', factor: 1e9 },
      { id: 'TB', label: 'Terabyte (TB · 10¹²)', factor: 1e12 },
      { id: 'KiB', label: 'Kibibyte (KiB · 1024)', factor: 1024 },
      { id: 'MiB', label: 'Mebibyte (MiB · 1024²)', factor: 1024 ** 2 },
      { id: 'GiB', label: 'Gibibyte (GiB · 1024³)', factor: 1024 ** 3 },
      { id: 'TiB', label: 'Tebibyte (TiB · 1024⁴)', factor: 1024 ** 4 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    base: 'm2',
    units: [
      { id: 'cm2', label: 'Square cm (cm²)', factor: 0.0001 },
      { id: 'm2', label: 'Square meter (m²)', factor: 1 },
      { id: 'km2', label: 'Square km (km²)', factor: 1e6 },
      { id: 'ha', label: 'Hectare (ha)', factor: 10000 },
      { id: 'acre', label: 'Acre', factor: 4046.8564224 },
      { id: 'ft2', label: 'Square foot (ft²)', factor: 0.09290304 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    base: 'l',
    units: [
      { id: 'ml', label: 'Milliliter (mL)', factor: 0.001 },
      { id: 'l', label: 'Liter (L)', factor: 1 },
      { id: 'm3', label: 'Cubic meter (m³)', factor: 1000 },
      { id: 'tsp', label: 'US teaspoon', factor: 0.00492892159375 },
      { id: 'tbsp', label: 'US tablespoon', factor: 0.01478676478125 },
      { id: 'cup', label: 'US cup', factor: 0.2365882365 },
      { id: 'gal', label: 'US gallon', factor: 3.785411784 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    base: 'mps',
    units: [
      { id: 'mps', label: 'Meters / sec (m/s)', factor: 1 },
      { id: 'kmh', label: 'Kilometers / hr (km/h)', factor: 1 / 3.6 },
      { id: 'mph', label: 'Miles / hr (mph)', factor: 0.44704 },
      { id: 'knot', label: 'Knot (kn)', factor: 0.5144444444 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    base: 's',
    units: [
      { id: 'ms', label: 'Millisecond (ms)', factor: 0.001 },
      { id: 's', label: 'Second (s)', factor: 1 },
      { id: 'min', label: 'Minute (min)', factor: 60 },
      { id: 'h', label: 'Hour (h)', factor: 3600 },
      { id: 'day', label: 'Day (d)', factor: 86400 },
      { id: 'week', label: 'Week (wk)', factor: 604800 },
    ],
  },
]);

function toKelvin(value, unit) {
  if (unit === 'c') return value + 273.15;
  if (unit === 'f') return ((value - 32) * 5) / 9 + 273.15;
  return value;
}

function fromKelvin(kelvin, unit) {
  if (unit === 'c') return kelvin - 273.15;
  if (unit === 'f') return ((kelvin - 273.15) * 9) / 5 + 32;
  return kelvin;
}

/**
 * Convert a numeric value between two units in the same category.
 */
export function convertUnit(value, categoryId, fromId, toId) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error('Enter a valid number to convert.');
  }
  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) throw new Error('Unknown unit category.');

  if (categoryId === 'temperature') {
    const kelvin = toKelvin(num, fromId);
    if (kelvin < -1e-9) {
      throw new Error('Temperature cannot be below absolute zero (−273.15 °C / 0 K).');
    }
    return fromKelvin(Math.max(0, kelvin), toId);
  }

  const fromUnit = category.units.find((u) => u.id === fromId);
  const toUnit = category.units.find((u) => u.id === toId);
  if (!fromUnit || !toUnit) throw new Error('Unknown unit selection.');
  return (num * fromUnit.factor) / toUnit.factor;
}

export function formatConvertedNumber(value, precision = 6) {
  if (!Number.isFinite(value)) return '';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-6) {
    return value.toExponential(Math.min(precision, 6));
  }
  return Number(value.toFixed(precision)).toString();
}

/* Age Calculator */
function parseIsoDateParts(isoString) {
  const match = String(isoString || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, utcMs: check.getTime() };
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year, monthOneBased) {
  return new Date(Date.UTC(year, monthOneBased, 0)).getUTCDate();
}

function formatIsoFromParts(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Compute exact age in calendar years/months/days, totals, and next birthday.
 */
export function calculateAge(birthIso, asOfIso) {
  const birth = parseIsoDateParts(birthIso);
  if (!birth) {
    return { ok: false, error: 'Enter a valid birth date in YYYY-MM-DD format.' };
  }
  const asOf = parseIsoDateParts(asOfIso);
  if (!asOf) {
    return { ok: false, error: 'Enter a valid reference date in YYYY-MM-DD format.' };
  }
  if (birth.utcMs > asOf.utcMs) {
    return { ok: false, error: 'Birth date cannot be after the selected reference date.' };
  }

  let years = asOf.year - birth.year;
  let months = asOf.month - birth.month;
  let days = asOf.day - birth.day;

  if (days < 0) {
    months -= 1;
    const prevMonthYear = asOf.month === 1 ? asOf.year - 1 : asOf.year;
    const prevMonth = asOf.month === 1 ? 12 : asOf.month - 1;
    days += daysInMonth(prevMonthYear, prevMonth);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.floor((asOf.utcMs - birth.utcMs) / 86400000);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonths = years * 12 + months;
  const totalHours = totalDays * 24;
  const totalMinutes = totalHours * 60;

  const weekdayBorn = new Date(birth.utcMs).toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  });

  // Next birthday handling Feb 29 -> Feb 28 in non-leap years.
  const bdayDayInYear = (yr) => (birth.month === 2 && birth.day === 29 && !isLeapYear(yr) ? 28 : birth.day);
  let nextYear = asOf.year;
  let nextDay = bdayDayInYear(nextYear);
  let nextMs = Date.UTC(nextYear, birth.month - 1, nextDay);
  if (nextMs < asOf.utcMs) {
    nextYear += 1;
    nextDay = bdayDayInYear(nextYear);
    nextMs = Date.UTC(nextYear, birth.month - 1, nextDay);
  }
  const daysUntil = Math.round((nextMs - asOf.utcMs) / 86400000);

  return {
    ok: true,
    years,
    months,
    days,
    totalMonths,
    totalWeeks,
    totalDays,
    totalHours,
    totalMinutes,
    weekdayBorn,
    nextBirthday: {
      dateIso: formatIsoFromParts(nextYear, birth.month, nextDay),
      weekday: new Date(nextMs).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
      daysUntil,
    },
  };
}

/* Color Converter */
function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  const m = l - c / 2;
  return {
    r: clampByte((r1 + m) * 255),
    g: clampByte((g1 + m) * 255),
    b: clampByte((b1 + m) * 255),
  };
}

/**
 * Parse HEX (#rgb / #rrggbb), rgb(), hsl(), or cmyk() strings to { r, g, b }.
 */
export function parseColor(input) {
  const str = String(input ?? '').trim();
  if (!str) return null;

  const hexMatch = str.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const raw = hexMatch[1];
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }

  const rgbMatch = str.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r > 255 || g > 255 || b > 255) return null;
    return { r, g, b };
  }

  const hslMatch = str.match(/^hsla?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%(?:\s*,\s*[\d.]+)?\s*\)$/i);
  if (hslMatch) {
    const h = Number(hslMatch[1]);
    const s = Number(hslMatch[2]);
    const l = Number(hslMatch[3]);
    if (s > 100 || l > 100) return null;
    return hslToRgb(h, s / 100, l / 100);
  }

  const cmykMatch = str.match(/^cmyk\(\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)$/i);
  if (cmykMatch) {
    const c = Number(cmykMatch[1]) / 100;
    const m = Number(cmykMatch[2]) / 100;
    const y = Number(cmykMatch[3]) / 100;
    const k = Number(cmykMatch[4]) / 100;
    if (c > 1 || m > 1 || y > 1 || k > 1) return null;
    return {
      r: clampByte(255 * (1 - c) * (1 - k)),
      g: clampByte(255 * (1 - m) * (1 - k)),
      b: clampByte(255 * (1 - y) * (1 - k)),
    };
  }

  return null;
}

function rgbToHex({ r, g, b }) {
  return `#${[r, g, b].map((v) => clampByte(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function rgbToHsv({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return {
    h: Math.round(h),
    s: max === 0 ? 0 : Math.round((d / max) * 100),
    v: Math.round(max * 100),
  };
}

function rgbToCmyk({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

function relativeLuminance({ r, g, b }) {
  const channel = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Compute WCAG 2.1 contrast ratio between two valid color strings.
 */
export function getContrastRatio(colorA, colorB) {
  const a = typeof colorA === 'string' ? parseColor(colorA) : colorA;
  const b = typeof colorB === 'string' ? parseColor(colorB) : colorB;
  if (!a || !b) return 1;
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

function rateContrast(ratio) {
  return {
    ratio: Math.round(ratio * 100) / 100,
    aa: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaa: ratio >= 7,
  };
}

/**
 * Convert any supported color string into HEX, RGB, HSL, HSV, CMYK, and WCAG contrast data.
 */
export function convertColor(input) {
  const rgbObj = parseColor(input);
  if (!rgbObj) return null;
  const hex = rgbToHex(rgbObj);
  const hslObj = rgbToHsl(rgbObj);
  const hsvObj = rgbToHsv(rgbObj);
  const cmykObj = rgbToCmyk(rgbObj);

  return {
    rgbObj,
    hex,
    rgb: `rgb(${rgbObj.r}, ${rgbObj.g}, ${rgbObj.b})`,
    hsl: `hsl(${hslObj.h}, ${hslObj.s}%, ${hslObj.l}%)`,
    hsv: `hsv(${hsvObj.h}, ${hsvObj.s}%, ${hsvObj.v}%)`,
    cmyk: `cmyk(${cmykObj.c}%, ${cmykObj.m}%, ${cmykObj.y}%, ${cmykObj.k}%)`,
    contrastWhite: rateContrast(getContrastRatio(rgbObj, { r: 255, g: 255, b: 255 })),
    contrastDark: rateContrast(getContrastRatio(rgbObj, { r: 15, g: 23, b: 42 })),
  };
}
