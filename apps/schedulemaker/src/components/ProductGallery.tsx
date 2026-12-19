"use client";

import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import type { ShopItem } from "@/lib/storefront";

const labels = {
  product: "Produktbild", wall: "På väggen", desk: "På skrivbordet",
  rail: "På galge", hall: "I hallen", fridge: "På kylskåpet",
};
type View = keyof typeof labels;
const views: Record<ShopItem["id"], View[]> = {
  poster: ["wall", "fridge"],
  frame: ["wall"],
  canvas: ["wall"],
  hanger: ["wall"],
  shirt: ["rail", "desk"],
  hoodie: ["rail", "desk"],
  sweatshirt: ["rail", "desk"],
  notebook: ["desk"],
  bag: ["hall", "desk"],
};

type Props = {
  item: Pick<ShopItem, "id" | "image" | "alt" | "name">;
  children: ReactNode;
};

export default function ProductGallery({ item, children }: Props) {
  const [view, setView] = useState<View>("product");
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const viewer = useRef<HTMLDialogElement>(null);
  const title = useId();
  const scene = view === "product" ? undefined : view;
  const options: View[] = ["product", ...views[item.id]];

  return (
    <div className="product-gallery">
      <button type="button" className="gallery-stage gallery-open" data-scene={scene}
        aria-haspopup="dialog" aria-label={"Förstora bild – " + item.name + ", " + labels[view]}
        onClick={() => { setOpen(true); viewer.current?.showModal(); }}>
        {children}
        <span className="gallery-lens" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="10" cy="10" r="7" />
            <path d="M15 15l6 6M7 10h6M10 7v6" />
          </svg>
        </span>
      </button>
      <div className="gallery-switch" role="group" aria-label="Välj produktvy">
        {options.map(option => (
          <button key={option} type="button" aria-pressed={view === option} onClick={() => setView(option)}>
            {labels[option]}
          </button>
        ))}
      </div>
      <dialog className="proof-viewer gallery-viewer" ref={viewer} aria-labelledby={title}
        onClose={() => { setOpen(false); setZoomed(false); }}
        onClick={event => { if (event.target === event.currentTarget) viewer.current?.close(); }}>
        <div className="proof-content">
          <div className="proof-toolbar">
            <strong id={title}>{item.name} · {labels[view]}</strong>
            <button type="button" onClick={() => setZoomed(!zoomed)}>{zoomed ? "Zooma ut" : "Zooma in"}</button>
            <button type="button" onClick={() => viewer.current?.close()}>Stäng</button>
          </div>
          {open && (
            <div className="gallery-scroll" tabIndex={0} ref={node => {
              if (node) {
                node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
                node.scrollTop = (node.scrollHeight - node.clientHeight) / 2;
              }
            }}>
              <div className="gallery-stage" data-scene={scene} data-zoomed={zoomed}>
                <span className={"shop-photo shop-" + item.id}>
                  <Image src={item.image} alt={item.alt} fill unoptimized loading="eager" />
                </span>
              </div>
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
