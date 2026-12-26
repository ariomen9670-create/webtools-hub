import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatJson,
  minifyJson,
  validateJson,
  encodeBase64,
  decodeBase64,
  encodeUrl,
  decodeUrl,
  parseQueryParams,
  generateUuids,
  computeSha256,
  parseTimestamp,
  formatDateOutputs,
} from '../../lib/developer.js';

describe('JSON helpers', () => {
  it('formats, sorts keys, and minifies valid JSON', () => {
    const raw = '{"b":1,"a":[3,2]}';
    const formatted = formatJson(raw, { indent: 2, sortKeys: true });
    assert.equal(formatted.ok, true);
    assert.equal(formatted.output, '{\n  "a": [\n    3,\n    2\n  ],\n  "b": 1\n}');
    assert.equal(formatted.stats.keys, 2);
    assert.equal(formatted.stats.depth, 2);

    const minified = minifyJson(formatted.output);
    assert.equal(minified.ok, true);
    assert.equal(minified.output, '{"a":[3,2],"b":1}');
  });

  it('reports empty and invalid JSON clearly', () => {
    assert.equal(validateJson('').ok, false);
    const bad = validateJson('{\n  "a": 1,\n}');
    assert.equal(bad.ok, false);
    assert.match(bad.error, /JSON|line|position|Expected/i);
  });
});

describe('Base64 helpers', () => {
  it('round-trips ASCII, Unicode, and emoji cleanly', () => {
    const sample = 'Hello, 世界 🌍 — test+data/here=';
    const encoded = encodeBase64(sample);
    assert.equal(encoded.ok, true);
    const decoded = decodeBase64(encoded.output);
    assert.equal(decoded.ok, true);
    assert.equal(decoded.output, sample);
  });

  it('supports URL-safe Base64 without padding', () => {
    const encoded = encodeBase64('subjects?_d=1>>>', { urlSafe: true });
    assert.equal(encoded.ok, true);
    assert.doesNotMatch(encoded.output, /[+/=]/);
    const decoded = decodeBase64(encoded.output, { urlSafe: true });
    assert.equal(decoded.ok, true);
    assert.equal(decoded.output, 'subjects?_d=1>>>');
  });

  it('rejects empty and malformed Base64 input', () => {
    assert.equal(encodeBase64('').ok, false);
    assert.equal(decodeBase64('').ok, false);
    assert.equal(decodeBase64('***not-base64***').ok, false);
  });
});

describe('URL codec helpers', () => {
  it('encodes and decodes components and full URLs', () => {
    assert.equal(encodeUrl('a b&c=1').output, 'a%20b%26c%3D1');
    assert.equal(decodeUrl('a%20b%26c%3D1').output, 'a b&c=1');
    assert.equal(decodeUrl('hello+world', { plusAsSpace: true }).output, 'hello world');
    assert.equal(encodeUrl('https://example.com/a b?x=1', { mode: 'uri' }).output, 'https://example.com/a%20b?x=1');
  });

  it('handles invalid percent sequences and parses query strings', () => {
    assert.equal(decodeUrl('%E0%A4%A').ok, false);
    assert.equal(encodeUrl('').ok, false);
    const params = parseQueryParams('https://example.com/search?q=web+tools&tag=js&tag=css');
    assert.deepEqual(params, [
      { key: 'q', value: 'web tools' },
      { key: 'tag', value: 'js' },
      { key: 'tag', value: 'css' },
    ]);
    assert.deepEqual(parseQueryParams(''), []);
  });
});

describe('UUID generator', () => {
  it('generates valid unique UUID v4 values with format options', () => {
    const list = generateUuids({ count: 5 });
    assert.equal(list.length, 5);
    assert.equal(new Set(list).size, 5);
    for (const id of list) {
      assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
    const formatted = generateUuids({ count: 1, uppercase: true, hyphens: false, format: 'urn' });
    assert.match(formatted[0], /^urn:uuid:[0-9A-F]{32}$/);
  });

  it('clamps invalid counts safely', () => {
    assert.throws(() => generateUuids({ count: 0 }), /between 1 and 100/i);
    assert.throws(() => generateUuids({ count: 101 }), /between 1 and 100/i);
  });
});

describe('SHA-256 hash', () => {
  it('matches known FIPS 180-4 test vector for "abc" and empty input', async () => {
    const abc = await computeSha256('abc');
    assert.equal(abc.hex, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const empty = await computeSha256('');
    assert.equal(empty.hex, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    assert.equal(abc.hexUpper, abc.hex.toUpperCase());
    assert.equal(typeof abc.base64, 'string');
  });
});

describe('timestamp converter', () => {
  it('auto-detects seconds and milliseconds', () => {
    const sec = parseTimestamp('1700000000', 'auto');
    assert.equal(sec.ok, true);
    assert.equal(sec.date.toISOString(), '2023-11-14T22:13:20.000Z');
    assert.equal(sec.detectedUnit, 'seconds');

    const ms = parseTimestamp('1700000000000', 'auto');
    assert.equal(ms.ok, true);
    assert.equal(ms.detectedUnit, 'milliseconds');
    assert.equal(ms.date.toISOString(), '2023-11-14T22:13:20.000Z');

    const formatted = formatDateOutputs(sec.date, new Date('2023-11-14T22:14:20.000Z'));
    assert.equal(formatted.unixSeconds, 1700000000);
    assert.equal(formatted.relative, '1 minute ago');
  });

  it('rejects empty, non-numeric, and out-of-range timestamps', () => {
    assert.equal(parseTimestamp('').ok, false);
    assert.equal(parseTimestamp('not-a-timestamp').ok, false);
    assert.equal(parseTimestamp('99999999999999999999').ok, false);
  });
});
