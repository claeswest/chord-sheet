// Puts pdf.js where a browser can fetch it: public/pdfjs/.
//
// A timetable that arrives as a PDF is drawn to a picture in the visitor's own
// browser (src/lib/pdfPage.ts), and pdf.js does the drawing. It is fetched as
// plain files rather than built into the app, for two reasons. It is a megabyte
// that only the few who pick a PDF should ever download. And it comes with
// things it fetches by name while it works — its worker, the decoders for
// scanned pages, the fonts a PDF may refer to without carrying — which a
// bundler would rename.
//
// Copied from the installed package on every `npm run dev` and `npm run build`,
// so what is served is always the version in package-lock.json, and the library
// and its worker can never be two different versions. The folder is not in git.
// If this cannot find the package the build fails, which is the point: the
// alternative is a site that deploys and cannot open a PDF.

import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const from = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
const to = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "pdfjs");

rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });

// The "legacy" build is the same library made for browsers a few years old.
// The standard one assumes this year's, and the phone a schedule is uploaded
// from is whichever one the family has.
cpSync(join(from, "legacy", "build", "pdf.min.mjs"), join(to, "pdf.min.mjs"));
cpSync(join(from, "legacy", "build", "pdf.worker.min.mjs"), join(to, "pdf.worker.min.mjs"));
cpSync(join(from, "LICENSE"), join(to, "LICENSE"));

// wasm: decoders for scanned pages (JBIG2, JPEG 2000) and colour profiles.
// standard_fonts: Helvetica, Times and the others a PDF may name without
// including. cmaps and iccs: character tables and a colour profile, rarely
// needed and small.
for (const dir of ["wasm", "standard_fonts", "cmaps", "iccs"]) {
  cpSync(join(from, dir), join(to, dir), { recursive: true });
}
