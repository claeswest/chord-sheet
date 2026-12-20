import sharp from "sharp";
import { galleryViews, sceneFile, storefront } from "@/lib/storefront";

export const dynamic = "force-static";
export const dynamicParams = false;

const scenes = storefront.flatMap(({ id, image }) => galleryViews[id].map(view => ({
  id, image, view, file: sceneFile(id, view),
})));

export function generateStaticParams() {
  return scenes.map(({ file }) => ({ file }));
}

// Match the square gallery stage in storefront.css. Coordinates are percentages.
const layouts = {
  wall: ["studieplats", 61, 20, 10, 0],
  desk: ["skrivbord", 77, 11, 12, -6],
  fridge: ["kylskap", 62, 19, 16, 0],
  hall: ["hall", 81, 9.5, 9.5, 0],
  rail: ["galge", 84, 8, 12, 0],
} as const;
const overrides: Record<string, [number, number, number, number]> = {
  "frame-wall": [44, 28, 18, 0],
  "notebook-desk": [60, 20, 20, 9],
  "hoodie-rail": [82, 9, 11, 0],
  "sweatshirt-rail": [88, 6, 7, 0],
};
const xmp = `<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
 Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/compositeSynthetic"/>
</rdf:RDF></x:xmpmeta>`;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const scene = scenes.find(s => s.file === file);
  if (!scene) return new Response(null, { status: 404 });

  const [background, ...defaults] = layouts[scene.view];
  const key = scene.id + "-" + scene.view;
  const [width, left, top, angle] = overrides[key] ?? defaults;
  const side = 1254;
  const px = (percent: number) => Math.round(side * percent / 100);
  const transparent = "#00000000";
  const product = await sharp("public" + scene.image)
    .resize(px(width), px(width), { fit: "contain", background: transparent })
    .png().toBuffer();
  const layer = await sharp(product).rotate(angle, { background: transparent })
    .toBuffer({ resolveWithObject: true });
  const position = {
    left: Math.round(px(left + width / 2) - layer.info.width / 2),
    top: Math.round(px(top + width / 2) - layer.info.height / 2),
  };
  const backdrop = sharp("public/produkter/" + background + ".webp");
  if (key === "hoodie-rail") {
    backdrop.resize(side, px(166), { fit: "fill" }).extract({ left: 0, top: 0, width: side, height: side });
  }
  const jpg = await backdrop.composite([{ input: layer.data, ...position }])
    .withXmp(xmp).jpeg({ quality: 92 }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg" } });
}
