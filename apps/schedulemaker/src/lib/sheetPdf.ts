// The finished sheet as a PDF file, without the print dialog.
//
// "Skriv ut" can already save a PDF, and that one is the better file: the
// browser writes it, so the text is text and it is sharp at any size. But it
// is three taps deep in a dialog that looks different in every browser, and on
// a phone it is somewhere most people never find. A parent who wants the
// schedule as a file — to send to the other parent, to print at work — should
// get one from one button.
//
// Made here in the browser, like everything else: the schedule still goes
// nowhere. That rules out the way the notes in docs/schedulemaker.md would
// make a press-ready file (a headless browser on a server), and leaves one
// honest way to do it on the page: draw the sheet to a canvas and put that
// picture on a page of the right size. So this PDF is a picture of the sheet,
// and its text cannot be selected. The dialog's own PDF stays where it was,
// and is still the only one that is sharp however far you zoom.
//
// The picture is as fine as a home printer prints: 600 dpi on A4. It was 290
// at first, which is plenty on paper and visibly soft on a screen the moment
// anyone zooms in — and a PDF is looked at on a screen before it is printed.
//
// The picture is taken of a copy, not of the sheet on screen. The one on
// screen is scaled to the window by FitToWidth and has the app's buttons in
// it; the copy is laid out at the paper's width, the way the printer gets it.

const PX_PER_MM = 96 / 25.4;

/**
 * How many pixels the picture may have.
 *
 * 35 million is A4 at 600 dpi (and A3 at about 420). A phone gets 16 million —
 * A4 at about 400 dpi — because Safari on an iPhone refuses a canvas larger
 * than 16.7 million pixels, and refuses it by handing back a blank one with no
 * error. A finger rather than a mouse is the nearest thing to "this might be
 * an iPhone" that can be asked without guessing from the browser's name.
 */
const PIXELS = 35_000_000;
const PIXELS_TOUCH = 16_000_000;

/**
 * JPEG, not PNG, although a timetable is flat colour and sharp text — the
 * case PNG is for. The PDF library unpacks a PNG and packs it again in
 * JavaScript, which at this size took longer than everything else put
 * together; a JPEG goes into the file as it is. At this quality and this many
 * pixels the two could not be told apart side by side, enlarged.
 */
const JPEG_QUALITY = 0.95;

/**
 * Give every drawing that is pinned to a corner a box to be pinned in.
 *
 * The canvas library draws an SVG by lifting it out of the page as an image,
 * with its computed styles written onto it. For the subject symbols that is
 * exactly right. The style's illustration is positioned — top right of the
 * sheet, 9mm down — and that came along too: inside its own image the drawing
 * moved itself 1,070 pixels to the right of a 49-pixel frame, and the PDF had
 * no paper plane, on any style, with nothing reported.
 *
 * So the position goes on a wrapper, and the drawing inside it stays put.
 */
function unpinDrawings(root: HTMLElement) {
  for (const svg of root.querySelectorAll<SVGSVGElement>("svg")) {
    const at = getComputedStyle(svg);
    if (at.position !== "absolute") continue;
    const box = document.createElement("span");
    box.style.cssText = `position:absolute;display:block;top:${at.top};left:${at.left};width:${at.width};height:${at.height}`;
    svg.replaceWith(box);
    box.appendChild(svg);
    svg.style.cssText += ";position:static;display:block;width:100%;height:100%";
  }
}

// Browsers serialize color-mix(in srgb, …) as color(srgb …), which
// html2canvas 1.x rejects. Resolve these colors only in its private clone.
function resolveCaptureColors(doc: Document, root: HTMLElement) {
  const pixel = doc.createElement("canvas");
  pixel.width = pixel.height = 1;
  const ctx = pixel.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const cache = new Map<string, string>();
  const properties = ["color", "background-color", "border-top-color", "border-right-color",
    "border-bottom-color", "border-left-color", "text-decoration-color"];
  for (const element of [root, ...root.querySelectorAll<HTMLElement | SVGElement>("*")]) {
    const style = getComputedStyle(element);
    for (const property of properties) {
      const value = style.getPropertyValue(property);
      if (!value.startsWith("color(")) continue;
      let rgb = cache.get(value);
      if (!rgb) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = value;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        rgb = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
        cache.set(value, rgb);
      }
      element.style.setProperty(property, rgb, "important");
    }
  }
}

export async function sheetCanvas(paper: { wMm: number; hMm: number }, pixelBudget?: number, source?: HTMLElement) {
  const live = source ?? document.querySelector<HTMLElement>(".sheet-theme");
  if (!live) throw new Error("no sheet on the page");

  const holder = document.createElement("div");
  holder.className = "pdf-capture";
  // The style and the ink switch are attributes on this box, so the copy
  // brings them along.
  const copy = live.cloneNode(true) as HTMLElement;
  holder.appendChild(copy);
  document.body.appendChild(holder);

  try {
    copy.querySelectorAll(".no-print").forEach((n) => n.remove());
    const sheet = copy.querySelector<HTMLElement>(".sheet");
    if (!sheet) throw new Error("no sheet in the copy");

    await document.fonts.ready;

    // The same fit the printer gets (see PrintFit): how tall is the sheet at
    // the paper's width, and if that is more than a page, lay it out wider by
    // the same factor. Wider and then shrunk is the paper's shape again, with
    // nothing cut off and nothing squeezed.
    //
    // Reading scrollHeight makes the browser lay the copy out there and then.
    // This waited for the next painted frame instead, which never comes while
    // the tab is in the background: the button sat on "Skapar PDF…" until
    // someone came back to look.
    sheet.style.width = `${paper.wMm}mm`;
    sheet.style.minHeight = "0";
    const natural = sheet.scrollHeight;
    const fit = natural > 0 ? Math.min(1, (paper.hMm * PX_PER_MM) / natural) : 1;
    sheet.style.width = `${paper.wMm / fit}mm`;
    sheet.style.minHeight = `${paper.hMm / fit}mm`;

    unpinDrawings(sheet);

    const box = sheet.getBoundingClientRect();
    const paperColor = getComputedStyle(sheet).backgroundColor;

    const { default: html2canvas } = await import("html2canvas");

    const pixels = window.matchMedia("(pointer: coarse)").matches ? PIXELS_TOUCH : PIXELS;
    const canvas = await html2canvas(sheet, {
      scale: Math.sqrt((pixelBudget ?? pixels) / (box.width * box.height)),
      backgroundColor: paperColor,
      logging: false,
      onclone: resolveCaptureColors,
      useCORS: true,
    });

    return { canvas, paperColor };
  } finally {
    holder.remove();
  }
}

/**
 * Draws the sheet and returns it as a one-page PDF of the given paper size.
 *
 * Needs the finished sheet on the page (step three). Throws if it is not
 * there or the drawing fails; the caller says so in words.
 */
export async function sheetPdf(paper: { wMm: number; hMm: number }): Promise<Blob> {
  const [{ canvas, paperColor }, { default: jsPDF }] = await Promise.all([sheetCanvas(paper), import("jspdf")]);
  const pdf = new jsPDF({
    unit: "mm",
    format: [paper.wMm, paper.hMm],
    orientation: paper.wMm > paper.hMm ? "landscape" : "portrait",
    compress: true,
  });

  // Fitted and centred rather than stretched. The sums above make the
  // picture the paper's shape, but they are sums about a browser's text
  // layout, and a sheet a few pixels taller than expected should come out
  // with a sliver of margin — not with every letter slightly squashed.
  const scale = Math.min(paper.wMm / canvas.width, paper.hMm / canvas.height);
  const w = canvas.width * scale;
  const h = canvas.height * scale;
  pdf.setFillColor(paperColor);
  pdf.rect(0, 0, paper.wMm, paper.hMm, "F");
  pdf.addImage(
    canvas.toDataURL("image/jpeg", JPEG_QUALITY),
    "JPEG",
    (paper.wMm - w) / 2,
    (paper.hMm - h) / 2,
    w,
    h,
    undefined,
    "FAST",
  );

  return pdf.output("blob");
}

/** A file name from what the sheet is called: "Annas schema" → "annas-schema.pdf". */
export function pdfName(heading: string | undefined, title: string): string {
  const base = (heading?.trim() || title.trim() || "schema")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "schema"}.pdf`;
}

/** Hands a file to the browser to save. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Not at once: Safari starts the download after this function returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
