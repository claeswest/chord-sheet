import { jsPDF } from "jspdf";

// A5 with 4 mm bleed. Keep 12 mm clear at the binding and 6 mm elsewhere.
export function notebookPdf(jpeg: Uint8Array, pages: number): Buffer {
  const pdf = new jsPDF({ unit: "mm", format: [156, 218], compress: true, putOnlyUsedFonts: true });
  const { width, height } = pdf.getImageProperties(jpeg);
  const scale = Math.min(130 / Math.min(width, height), 198 / Math.max(width, height));
  const w = width * scale;
  const h = height * scale;
  // jsPDF rotates around the bottom left of the original image.
  if (width > height) {
    pdf.addImage(jpeg, "JPEG", 81 + h / 2, 109 + w / 2 - h, w, h, undefined, "NONE", 90);
  } else {
    pdf.addImage(jpeg, "JPEG", 81 - w / 2, 109 - h / 2, w, h);
  }
  for (let page = 2; page <= pages; page++) {
    pdf.addPage();
    if (page === 2 || page > pages - 2) continue;
    const left = page % 2 ? 18 : 12;
    pdf.setDrawColor(185, 190, 200);
    pdf.setLineWidth(0.15);
    for (let y = 22; y <= 198; y += 8) pdf.line(left, y, left + 126, y);
  }
  return Buffer.from(pdf.output("arraybuffer"));
}
