// Only clear blank paper outside the content. Keep a white backing behind
// each horizontal band (heading, timetable, notes, credit) for dark fabrics.
// The browser and the print route both supply uncompressed RGBA pixels.
export function trimTextile(data: Uint8Array | Uint8ClampedArray, width: number, height: number) {
  const pad = Math.max(1, Math.round(Math.min(width, height) / 115));
  const bands: { left: number; right: number; top: number; bottom: number }[] = [];
  let left = width;
  let right = 0;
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
    left = Math.min(left, start);
    right = Math.max(right, end);
  }
  if (!bands.length) return { left: 0, top: 0, width, height };
  let offset = 0;
  for (const band of bands) {
    for (let y = band.top; y < band.bottom; y++) {
      data.fill(0, offset, (y * width + band.left) * 4);
      offset = (y * width + band.right) * 4;
    }
  }
  data.fill(0, offset);
  return { left, top: bands[0].top, width: right - left, height: bands[bands.length - 1].bottom - bands[0].top };
}
