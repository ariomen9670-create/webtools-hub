import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCharset,
  calculateEntropy,
  getStrengthInfo,
  generatePassword,
  generatePasswords,
} from '../../lib/security.js';

describe('password generator', () => {
  it('builds charset excluding ambiguous characters when requested', () => {
    const charset = buildCharset({
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: false,
      excludeAmbiguous: true,
    });
    assert.doesNotMatch(charset, /[0O1lI]/);
    assert.ok(charset.length > 40);
  });

  it('rejects invalid length or empty character sets', () => {
    assert.throws(
      () => generatePassword({ length: 12, uppercase: false, lowercase: false, numbers: false, symbols: false }),
      /character type/i,
    );
    assert.throws(() => generatePassword({ length: 3 }), /between 6 and 128/i);
    assert.throws(() => generatePassword({ length: 200 }), /between 6 and 128/i);
  });

  it('generates passwords meeting requested length and including every enabled class', () => {
    const pwd = generatePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: false,
    });
    assert.equal(pwd.length, 20);
    assert.match(pwd, /[A-Z]/);
    assert.match(pwd, /[a-z]/);
    assert.match(pwd, /[0-9]/);
    assert.match(pwd, /[^A-Za-z0-9]/);
  });

  it('generates batches and scores entropy consistently', () => {
    const batch = generatePasswords({ length: 16, count: 5 });
    assert.equal(batch.length, 5);
    assert.equal(new Set(batch).size, 5);

    const weakEntropy = calculateEntropy(6, 26);
    const strongEntropy = calculateEntropy(24, 94);
    assert.ok(strongEntropy > weakEntropy);
    assert.equal(getStrengthInfo(weakEntropy).level, 'weak');
    assert.equal(getStrengthInfo(strongEntropy).level, 'strong');
  });
});
