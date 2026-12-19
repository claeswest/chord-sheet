// Virtual layout dimensions, not garment measurements. Gelato's "meet"
// scales the whole design uniformly into the available front print area.
const crewneck = { landscape: { wMm: 264, hMm: 228 }, portrait: { wMm: 250, hMm: 320 } };
const textileLayouts = {
  shirt: crewneck,
  sweatshirt: crewneck,
  hoodie: { landscape: { wMm: 264, hMm: 220 }, portrait: { wMm: 250, hMm: 288 } },
  bag: { landscape: { wMm: 270, hMm: 236 }, portrait: { wMm: 250, hMm: 294 } },
} as const;

export type Textile = keyof typeof textileLayouts;
export function textileLayout(kind: Textile, paper: string) {
  return textileLayouts[kind][paper.endsWith("portrait") ? "portrait" : "landscape"];
}

export function isTextile(kind: string): kind is Textile {
  return Object.hasOwn(textileLayouts, kind);
}

// Keep one continuous white rectangle behind the entire design. Clearing
// individual rows leaves notches beside the title and between sections.
export function textileBounds(data: Uint8Array | Uint8ClampedArray, width: number, height: number) {
  const pad = Math.max(1, Math.round(Math.min(width, height) / 115));
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0, i = y * width * 4; x < width; x++, i += 4) {
      if (!data[i + 3] || (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = y + 1;
    }
  }
  if (!bottom) return;
  left = Math.max(0, left - pad);
  right = Math.min(width, right + pad);
  top = Math.max(0, top - pad);
  bottom = Math.min(height, bottom + pad);
  return { left, right, top, bottom };
}

export function clearTextileBackground(data: Uint8Array | Uint8ClampedArray, width: number, height: number) {
  const bounds = textileBounds(data, width, height);
  if (!bounds) return;
  const { left, right, top, bottom } = bounds;
  let offset = 0;
  for (let y = top; y < bottom; y++) {
    data.fill(0, offset, (y * width + left) * 4);
    offset = (y * width + right) * 4;
  }
  data.fill(0, offset);
}
