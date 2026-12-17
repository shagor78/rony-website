import test from 'node:test';
import assert from 'node:assert/strict';
import { removeWhiteBackdropFromPixels } from './portraitCutout.ts';

test('removeWhiteBackdropFromPixels clears exterior white while keeping enclosed white shirt', () => {
  // 7x7 grid:
  // Outer border & upper background = white (255,255,255)
  // Dark suit box in rows 2..6, cols 1..5 enclosing white shirt pixel at (3,5)
  const w = 7;
  const h = 7;
  const data = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const inSuit = y >= 2 && x >= 1 && x <= 5;
      const isEnclosedShirt = y >= 4 && x === 3;
      if (inSuit && !isEnclosedShirt) {
        data[idx] = 20;
        data[idx + 1] = 20;
        data[idx + 2] = 25;
      } else {
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
      }
      data[idx + 3] = 255;
    }
  }

  const changed = removeWhiteBackdropFromPixels({ width: w, height: h, data });
  assert.equal(changed, true);

  // Top-left corner (0,0) should be transparent
  assert.equal(data[3], 0);
  // Suit edge (1,2) should stay opaque
  assert.equal(data[(2 * w + 1) * 4 + 3], 255);
  // Enclosed white shirt at (3,5) should stay opaque
  assert.equal(data[(5 * w + 3) * 4 + 3], 255);
});

test('removeWhiteBackdropFromPixels skips images without white studio corners', () => {
  const w = 5;
  const h = 5;
  const data = new Uint8ClampedArray(w * h * 4).fill(40);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;

  const changed = removeWhiteBackdropFromPixels({ width: w, height: h, data });
  assert.equal(changed, false);
  assert.equal(data[3], 255);
});
