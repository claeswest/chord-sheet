// A timetable that arrives as a PDF, turned into a picture — here, in the
// browser.
//
// The rest of the app reads pictures: a photo is shrunk, shown beside the
// editor as "the original", and sent to be read. A PDF joins that road at its
// start instead of getting one of its own. The page with the timetable is
// drawn to a canvas and from there on it is a picture like any other.
//
// What that buys, and why the PDF is not simply sent along to be read:
//
//  - The file never leaves the device. A school's PDF carries more than what
//    is printed on it (who made it, when, in what, sometimes other pages with
//    other classes), and none of that is needed to read one timetable. What is
//    sent is what the privacy page already says is sent: a picture.
//  - There is an original to compare against while editing, as with a photo.
//  - The server has one kind of input, with one size limit.
//
// pdf.js does the drawing. It is not part of the app's own JavaScript: it is
// fetched from /pdfjs/ (see scripts/copy-pdfjs.mjs) the first time someone
// picks a PDF, and never by anyone who does not.

import type * as PdfJs from "pdfjs-dist";

type Lib = typeof PdfJs;

const BASE = "/pdfjs/";

/** Why a PDF could not be used. Each has its own sentence in the app. */
export class PdfError extends Error {
  constructor(public reason: "locked" | "broken" | "offline") {
    super(reason);
    this.name = "PdfError";
  }
}

export type OpenPdf = {
  pages: number;
  /** One page as a JPEG data URL, small enough to send. */
  page(n: number): Promise<string>;
  /** One page as a small JPEG, to choose between pages by. */
  thumb(n: number): Promise<string>;
  close(): void;
};

/** Browsers on some systems hand over a PDF with no type at all. */
export function isPdf(file: File): boolean {
  return file.type === "application/pdf" || (!file.type && /\.pdf$/i.test(file.name));
}

let lib: Promise<Lib> | null = null;

function load(): Promise<Lib> {
  if (!lib) {
    // A variable, and marked to be left alone: this is a file the browser
    // fetches when asked, not a module for the build to find and include.
    const src = `${BASE}pdf.min.mjs`;
    const loading = (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src) as Promise<Lib>).then((m) => {
      m.GlobalWorkerOptions.workerSrc = `${BASE}pdf.worker.min.mjs`;
      return m;
    });
    // A failed fetch must not be remembered, or the next try fails unasked.
    loading.catch(() => {
      if (lib === loading) lib = null;
    });
    lib = loading;
  }
  return lib;
}

/**
 * The long side of the picture, in pixels.
 *
 * A photo is sent at 1600. A PDF gets more because it can use it: its text is
 * drawn sharp at any size, and a week of a högstadieschema on one landscape
 * page has room numbers set in six-point type. At 2200 they are some fifteen
 * pixels tall. The steps down are for the rare page that is a heavy scan and
 * would not fit in what the server accepts.
 */
const SIZES: [longest: number, quality: number][] = [
  [2200, 0.9],
  [2200, 0.8],
  [1600, 0.8],
  [1200, 0.75],
];
/** The server takes 4,000,000 characters of picture; this stays under it. */
const MAX_CHARS = 3_900_000;
const THUMB = 420;

export async function openPdf(file: File): Promise<OpenPdf> {
  let pdfjs: Lib;
  try {
    pdfjs = await load();
  } catch {
    throw new PdfError("offline");
  }

  const here = new URL(BASE, window.location.href).href;
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: `${here}wasm/`,
    standardFontDataUrl: `${here}standard_fonts/`,
    cMapUrl: `${here}cmaps/`,
    cMapPacked: true,
    iccUrl: `${here}iccs/`,
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  });

  let doc: PdfJs.PDFDocumentProxy;
  try {
    doc = await task.promise;
  } catch (e) {
    void task.destroy();
    // No password is ever asked for: the way round a locked PDF is a
    // screenshot, and saying so is quicker than a dialog.
    throw new PdfError((e as { name?: string } | null)?.name === "PasswordException" ? "locked" : "broken");
  }

  async function draw(n: number, longest: number): Promise<HTMLCanvasElement> {
    const page = await doc.getPage(n);
    const flat = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: longest / Math.max(flat.width, flat.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    // Drawn on white by default, which is what a JPEG needs: it has no
    // transparency, and an unpainted page would come out black.
    await page.render({ canvas, viewport }).promise;
    page.cleanup();
    return canvas;
  }

  return {
    pages: doc.numPages,
    async page(n) {
      try {
        let canvas = await draw(n, SIZES[0][0]);
        let drawnAt = SIZES[0][0];
        for (const [longest, quality] of SIZES) {
          if (drawnAt !== longest) {
            canvas = await draw(n, longest);
            drawnAt = longest;
          }
          const url = canvas.toDataURL("image/jpeg", quality);
          if (url.length <= MAX_CHARS) return url;
        }
      } catch {
        throw new PdfError("broken");
      }
      throw new PdfError("broken");
    },
    async thumb(n) {
      try {
        return (await draw(n, THUMB)).toDataURL("image/jpeg", 0.75);
      } catch {
        throw new PdfError("broken");
      }
    },
    close() {
      void task.destroy();
    },
  };
}
