"use client";

import { useState, type ReactNode } from "react";

type Scene = "wall" | "desk";

export default function ProductGallery({ scene, children }: { scene: Scene; children: ReactNode }) {
  const [inScene, setInScene] = useState(false);
  return (
    <div className="product-gallery">
      <div className="gallery-stage" data-scene={inScene ? scene : undefined}>
        {children}
      </div>
      <div className="gallery-switch" role="group" aria-label="Välj produktvy">
        <button type="button" aria-pressed={!inScene} onClick={() => setInScene(false)}>Produktbild</button>
        <button type="button" aria-pressed={inScene} onClick={() => setInScene(true)}>
          {scene === "wall" ? "På väggen" : "På skrivbordet"}
        </button>
      </div>
    </div>
  );
}
