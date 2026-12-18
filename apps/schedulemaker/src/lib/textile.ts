// Virtual layout dimensions, not garment measurements. Gelato's "meet"
// scales the whole design uniformly into the available front print area.
const textileLayouts = {
  shirt: { landscape: { wMm: 264, hMm: 228 }, portrait: { wMm: 250, hMm: 320 } },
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

// Only clear blank paper outside the content. Keep a white backing behind
// each horizontal band (heading, timetable, notes, credit) for dark fabrics.
// The browser and the print route both supply uncompressed RGBA pixels.
export function clearTextileBackground(data: Uint8Array | Uint8ClampedArray, width: number, height: number) {
  const pad = Math.max(1, Math.round(Math.min(width, height) / 115));
  const bands: { left: number; right: number; top: number; bottom: number }[] = [];
  for (let y = 0; y < height; y++) {
    let start = width;
    let end = 0;
    for (let x = 0, i = y * width * 4; x < width; x++, i += 4) {
      if (!data[i + 3] || (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255)) continue;
      start = Math.min(start, x);
      end = x + 1;
    }
    if (!end) continue;
    start = Math.max(0, start - pad);
    end = Math.min(width, end + pad);
    const top = Math.max(0, y - pad);
    const bottom = Math.min(height, y + pad + 1);
    const last = bands.at(-1);
    if (last && last.bottom >= top) {
      last.left = Math.min(last.left, start);
      last.right = Math.max(last.right, end);
      last.bottom = bottom;
    } else {
      bands.push({ left: start, right: end, top, bottom });
    }
  }
  if (!bands.length) return;
  let offset = 0;
  for (const band of bands) {
    for (let y = band.top; y < band.bottom; y++) {
      data.fill(0, offset, (y * width + band.left) * 4);
      offset = (y * width + band.right) * 4;
    }
  }
  data.fill(0, offset);
}
