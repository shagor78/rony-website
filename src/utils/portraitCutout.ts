export interface RgbaPixelBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/**
 * Removes contiguous studio-white exterior background from a portrait pixel buffer
 * starting from top and upper-side borders, preserving enclosed white clothing
 * (such as a dress shirt inside a dark suit jacket).
 */
export function removeWhiteBackdropFromPixels(buffer: RgbaPixelBuffer): boolean {
  const { width, height, data } = buffer;
  if (width < 4 || height < 4) return false;

  const isNeutralWhite = (idx: number, minLum: number, maxChroma: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min >= minLum && max - min <= maxChroma;
  };

  // Only process images with a genuine white studio backdrop at top corners
  const topLeftIdx = 0;
  const topRightIdx = (width - 1) * 4;
  if (!isNeutralWhite(topLeftIdx, 232, 20) || !isNeutralWhite(topRightIdx, 232, 20)) {
    return false;
  }

  const total = width * height;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const pos = y * width + x;
    if (bgMask[pos]) return;
    const idx = pos * 4;
    if (isNeutralWhite(idx, 224, 28)) {
      bgMask[pos] = 1;
      queue[tail++] = pos;
    }
  };

  // Seed strictly from top row and upper 72% of left/right edges so enclosed
  // bottom-center white shirt areas are never entered.
  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
  }
  const sideLimit = Math.floor(height * 0.72);
  for (let y = 0; y < sideLimit; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % width;
    const y = (pos - x) / width;

    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < width) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < height) tryPush(x, y + 1);
  }

  // Clear background pixels and softly feather 1-2px neutral edge pixels
  for (let pos = 0; pos < total; pos++) {
    const idx = pos * 4;
    if (bgMask[pos]) {
      data[idx + 3] = 0;
      continue;
    }

    const x = pos % width;
    const y = (pos - x) / width;
    const nearBg =
      (x > 0 && bgMask[pos - 1]) ||
      (x + 1 < width && bgMask[pos + 1]) ||
      (y > 0 && bgMask[pos - width]) ||
      (y + 1 < height && bgMask[pos + width]);

    if (nearBg) {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const avg = (r + g + b) / 3;
      if (max - min <= 32 && avg > 175) {
        const factor = Math.max(0, Math.min(1, (240 - avg) / 65));
        data[idx + 3] = Math.round(data[idx + 3] * factor);
      }
    }
  }

  return true;
}

export async function createCutoutDataUrl(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const modified = removeWhiteBackdropFromPixels({
          width: canvas.width,
          height: canvas.height,
          data: imageData.data,
        });
        if (!modified) {
          resolve(null);
          return;
        }
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
