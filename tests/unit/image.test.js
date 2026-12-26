import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAspectDimensions,
  validateImageFileMeta,
  formatSavings,
  buildOutputFilename,
  validateResizeDimensions,
} from '../../lib/image.js';

describe('image helpers', () => {
  it('computes locked aspect ratio dimensions accurately', () => {
    assert.deepEqual(
      calculateAspectDimensions(1600, 900, { width: 800, lockAspect: true }),
      { width: 800, height: 450 },
    );
    assert.deepEqual(
      calculateAspectDimensions(1600, 900, { height: 225, lockAspect: true }),
      { width: 400, height: 225 },
    );
    assert.deepEqual(
      calculateAspectDimensions(1600, 900, { width: 500, height: 500, lockAspect: false }),
      { width: 500, height: 500 },
    );
  });

  it('validates image file metadata and resize bounds', () => {
    assert.equal(validateImageFileMeta({ type: 'image/png', size: 1024 }).ok, true);
    assert.equal(validateImageFileMeta({ type: 'application/pdf', size: 1024 }).ok, false);
    assert.equal(validateImageFileMeta({ type: 'image/jpeg', size: 60 * 1024 * 1024 }).ok, false);

    assert.equal(validateResizeDimensions(800, 600).ok, true);
    assert.equal(validateResizeDimensions(0, 600).ok, false);
    assert.equal(validateResizeDimensions(12000, 600).ok, false);
  });

  it('formats compression savings and output filenames safely', () => {
    assert.equal(formatSavings(1000, 250).percent, 75);
    assert.equal(formatSavings(1000, 1200).percent, -20);
    assert.equal(formatSavings(0, 0).percent, 0);
    assert.equal(buildOutputFilename('my photo.PNG', 'image/webp', 'compressed'), 'my-photo-compressed.webp');
    assert.equal(buildOutputFilename('banner', 'image/jpeg', 'resized'), 'banner-resized.jpg');
  });
});
