import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateQrMatrix,
  buildQrSvgString,
  UNIT_CATEGORIES,
  convertUnit,
  calculateAge,
  parseColor,
  convertColor,
  getContrastRatio,
} from '../../lib/everyday.js';

describe('QR code helpers', () => {
  it('generates SVG markup with UTF-8 content and rejects empty input', () => {
    assert.throws(() => generateQrMatrix(''), /enter text/i);
    const matrix = generateQrMatrix('https://example.com/?q=café', 'M');
    assert.ok(matrix.moduleCount >= 21);
    const svg = buildQrSvgString(matrix, { size: 240, margin: 4, darkColor: '#111827', lightColor: '#FFFFFF' });
    assert.match(svg, /^<svg /);
    assert.match(svg, /<\/svg>$/);
  });
});

describe('unit converter', () => {
  it('converts across linear and temperature categories accurately', () => {
    assert.ok(UNIT_CATEGORIES.length >= 6);
    assert.ok(Math.abs(convertUnit(1, 'length', 'km', 'm') - 1000) < 1e-9);
    assert.ok(Math.abs(convertUnit(0, 'temperature', 'c', 'f') - 32) < 1e-9);
    assert.ok(Math.abs(convertUnit(100, 'temperature', 'c', 'k') - 373.15) < 1e-9);
    assert.ok(Math.abs(convertUnit(1, 'data', 'KiB', 'B') - 1024) < 1e-9);
    assert.ok(Math.abs(convertUnit(1, 'mass', 'kg', 'lb') - 2.2046226218) < 1e-6);
  });

  it('rejects non-numeric and below-absolute-zero temperatures', () => {
    assert.throws(() => convertUnit(Number.NaN, 'length', 'm', 'km'), /valid number/i);
    assert.throws(() => convertUnit(-300, 'temperature', 'c', 'k'), /absolute zero/i);
  });
});

describe('age calculator', () => {
  it('calculates exact age and next birthday including leap-year births', () => {
    const result = calculateAge('2000-05-15', '2026-12-26');
    assert.equal(result.ok, true);
    assert.equal(result.years, 26);
    assert.equal(result.months, 7);
    assert.equal(result.days, 11);
    assert.equal(result.nextBirthday.daysUntil, 140);

    const leap = calculateAge('2004-02-29', '2026-02-28');
    assert.equal(leap.ok, true);
    assert.equal(leap.years, 21);
    assert.equal(leap.nextBirthday.dateIso, '2026-02-28');
  });

  it('rejects empty, malformed, and future birth dates', () => {
    assert.equal(calculateAge('', '2026-12-26').ok, false);
    assert.equal(calculateAge('2026-13-45', '2026-12-26').ok, false);
    assert.equal(calculateAge('2030-01-01', '2026-12-26').ok, false);
  });
});

describe('color converter', () => {
  it('parses HEX, RGB, HSL, and CMYK inputs cleanly', () => {
    assert.deepEqual(parseColor('#1d4ed8'), { r: 29, g: 78, b: 216 });
    assert.deepEqual(parseColor('#000'), { r: 0, g: 0, b: 0 });
    assert.deepEqual(parseColor('rgb(255, 128, 0)'), { r: 255, g: 128, b: 0 });
    assert.deepEqual(parseColor('hsl(0, 100%, 50%)'), { r: 255, g: 0, b: 0 });
    assert.deepEqual(parseColor('cmyk(0%, 100%, 100%, 0%)'), { r: 255, g: 0, b: 0 });
    assert.equal(parseColor('not-a-color'), null);
  });

  it('converts all formats and calculates WCAG contrast ratio', () => {
    const out = convertColor('#1d4ed8');
    assert.equal(out.hex, '#1D4ED8');
    assert.equal(out.rgb, 'rgb(29, 78, 216)');
    assert.match(out.hsl, /^hsl\(\d+, \d+%, \d+%\)$/);
    assert.match(out.cmyk, /^cmyk\(\d+%, \d+%, \d+%, \d+%\)$/);
    assert.equal(Math.round(getContrastRatio('#000000', '#FFFFFF') * 10) / 10, 21);
    assert.ok(out.contrastWhite.ratio >= 6.5);
  });
});
