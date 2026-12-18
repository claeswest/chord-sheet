import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { PDFDict, PDFDocument, PDFHexString, PDFName, PDFString, degrees, rgb } from "pdf-lib";
import sharp from "sharp";

const pt = 72 / 25.4;
const name = PDFName.of;
const str = PDFString.of;

// GRACoL2006_Coated1v2.icc © X-Rite, provided by IDEAlliance. May be
// embedded and shared unmodified. https://registry.color.org/profile-registry/GRACoL2006_Coated1v2
async function profiles() {
  const cmyk = await readFile(join(process.cwd(), "GRACoL2006_Coated1v2.icc"));
  const pixel = await sharp({ create: { width: 1, height: 1, channels: 3, background: "white" } })
    .withIccProfile("srgb").png().toBuffer();
  const { icc } = await sharp(pixel).metadata();
  if (!icc) throw new Error("Missing sRGB profile");
  return { cmyk: deflateSync(cmyk), icc };
}
let cached: Awaited<ReturnType<typeof profiles>> | undefined;

async function preparePrint(doc: PDFDocument) {
  const { cmyk, icc } = cached ??= await profiles();
  const ctx = doc.context;
  const id = PDFHexString.of(randomBytes(16).toString("hex"));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
  const output = ctx.register(ctx.stream(cmyk, { N: 4, Filter: "FlateDecode" }));
  const intent = ctx.register(ctx.obj({
    Type: "OutputIntent", S: "GTS_PDFX", OutputConditionIdentifier: str("CGATS TR 006"),
    Info: str("GRACoL2006_Coated1v2"), RegistryName: str("http://www.color.org"),
    DestOutputProfile: output,
  }));
  doc.catalog.set(name("OutputIntents"), ctx.obj([intent]));
  const srgb = ctx.register(ctx.obj(["ICCBased", ctx.register(ctx.stream(icc, { N: 3 }))]));
  // Chromium uses DeviceRGB in the sheet and in nested forms.
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : "dict" in obj ? obj.dict : null;
    if (!(dict instanceof PDFDict)) continue;
    const resources = dict.lookupMaybe(name("Resources"), PDFDict);
    if (!resources) continue;
    const spaces = resources.lookupMaybe(name("ColorSpace"), PDFDict) ?? ctx.obj({});
    spaces.set(name("DefaultRGB"), srgb);
    resources.set(name("ColorSpace"), spaces);
  }
  doc.setTitle("Fixa schemat");
  doc.setProducer("Fixa schemat");
  doc.setCreator("Fixa schemat");
  const info = ctx.lookup(ctx.trailerInfo.Info, PDFDict);
  info.set(name("Trapped"), name("False"));
  info.set(name("GTS_PDFXVersion"), str("PDF/X-4"));
  const date = doc.getCreationDate()!.toISOString();
  const xmp = `<x:xmpmeta xmlns:x="adobe:ns:meta/">
    <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
      <rdf:Description rdf:about="" xmlns:pdfxid="http://www.npes.org/pdfx/ns/id/"
        xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmp="http://ns.adobe.com/xap/1.0/"
        xmlns:dc="http://purl.org/dc/elements/1.1/" pdfxid:GTS_PDFXVersion="PDF/X-4"
        pdf:Trapped="False" pdf:Producer="Fixa schemat" xmp:CreatorTool="Fixa schemat"
        xmp:CreateDate="${date}" xmp:ModifyDate="${date}">
        <dc:title><rdf:Alt><rdf:li xml:lang="x-default">Fixa schemat</rdf:li></rdf:Alt></dc:title>
      </rdf:Description>
    </rdf:RDF></x:xmpmeta>`;
  doc.catalog.set(name("Metadata"), ctx.register(ctx.stream(Buffer.from(xmp), { Type: "Metadata", Subtype: "XML" })));
}

type Layout = {
  width: number; height: number; bleed: number; bookPages?: number;
  // Fractional coordinates measured from the top left of a textile.
  bounds?: { left: number; top: number; right: number; bottom: number };
};

export async function printPdf(source: Uint8Array, layout: Layout): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const { width, height, bleed, bookPages, bounds } = layout;
  const input = await PDFDocument.load(source);
  if (input.getPageCount() !== 1) throw new Error("Expected one schedule page");
  const sheet = input.getPage(0);
  const { width: w, height: h } = sheet.getSize();
  if (Math.abs(w / pt - width) > 1 || Math.abs(h / pt - height) > 1) {
    throw new Error("Schedule page does not match the print dimensions");
  }
  // Clip only the outside white margin. An identity transform keeps the
  // original placement and the white backing behind the entire schedule.
  const art = await doc.embedPage(sheet, bounds ? {
    left: bounds.left * w, right: bounds.right * w,
    bottom: (1 - bounds.bottom) * h, top: (1 - bounds.top) * h,
  } : undefined, [1, 0, 0, 1, 0, 0]);
  function addPage() {
    const page = doc.addPage([(bookPages ? 156 : width) * pt, (bookPages ? 218 : height) * pt]);
    const inset = bleed * pt;
    page.setTrimBox(inset, inset, page.getWidth() - 2 * inset, page.getHeight() - 2 * inset);
    page.setBleedBox(0, 0, page.getWidth(), page.getHeight());
    return page;
  }
  const cover = addPage();
  if (!bookPages) {
    cover.drawPage(art, { xScale: width * pt / w, yScale: height * pt / h });
  } else {
    // A5 with 4 mm bleed, 12 mm clear at the binding and 6 mm elsewhere.
    const scale = Math.min(130 * pt / Math.min(w, h), 198 * pt / Math.max(w, h));
    const turn = w > h;
    cover.drawPage(art, {
      x: 81 * pt + (turn ? h : -w) * scale / 2, y: 109 * pt - Math.max(w, h) * scale / 2,
      rotate: degrees(turn ? 90 : 0), xScale: scale, yScale: scale,
    });
    for (let n = 2; n <= bookPages; n++) {
      const page = addPage();
      if (n === 2 || n > bookPages - 2) continue;
      const left = n % 2 ? 18 : 12;
      for (let y = 22; y <= 198; y += 8) {
        page.drawLine({ start: { x: left * pt, y: (218 - y) * pt },
          end: { x: (left + 126) * pt, y: (218 - y) * pt },
          thickness: 0.15 * pt, color: rgb(185 / 255, 190 / 255, 200 / 255) });
      }
    }
  }
  await doc.flush();
  await preparePrint(doc);
  const bytes = Buffer.from(await doc.save());
  // pdf-lib writes a fixed 1.7 header. PDF/X-4 uses PDF 1.6. This document
  // uses only standard page content, forms, ICC profiles and embedded fonts.
  bytes.write("%PDF-1.6", 0, "ascii");
  return bytes;
}
