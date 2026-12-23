"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import CtaLink from "./CtaLink";
import SheetLines from "@/components/landing/SheetLines";
import { hexToRgba, type SongStyle } from "@/lib/songStyle";
import type { SongLine } from "@/types/song";

// Before and after, and both are real. The photo is a page from a notepad,
// cropped to the handwriting and brightened: as it came off the phone it had
// a tablecloth round it and grey paper, and next to the finished sheet it
// made the whole section look grubby. The import was run on the original.
// The sheet is what the app made of that photo: /api/ai/ocr read the title,
// the sections, the words and where each chord sits (3.8 seconds when it was
// measured), and one "Style it" chose the type and made the picture. Nothing
// was corrected by hand; only the artist's name was typed.
//
// The sheet lives at /examples/burning-gold (src/data/exampleSources.ts).
// Here it is set from the song itself, like the player at the top of the page,
// so it is sharp and whole at every width. Only the enlarged view is a
// screenshot of that page (720x576, 2x, the viewer's bars hidden). Retake that
// when the viewer's design changes, under a new filename: images are cached by
// address.
const IMAGES = [
  { src: "/burning-gold-page.jpg", label: "BEFORE", alt: "Handwritten chord sheet for Burning Gold on a notepad" },
  { src: "/examples/burning-gold.jpg", label: "AFTER", alt: "Burning Gold as a chord sheet in ChordSheetMaker, gold type over a city street at night" },
];

const ZOOM = (
  <span className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
    <span className="flex items-center gap-1 text-[10px] font-semibold bg-ink/80 text-white px-2 py-1 rounded">
      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M11 8v6M8 11h6"/></svg>
      Zoom
    </span>
  </span>
);

export default function TransformationSection({ song }: {
  song: { title: string; artist: string; lines: SongLine[]; style: SongStyle; picture: string };
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightbox = lightboxIndex !== null ? IMAGES[lightboxIndex] : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setLightboxIndex(null); return; }
      if (lightboxIndex === null) return;
      if (e.key === "ArrowRight") setLightboxIndex((i) => (i! + 1) % IMAGES.length);
      if (e.key === "ArrowLeft")  setLightboxIndex((i) => (i! - 1 + IMAGES.length) % IMAGES.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex]);

  // The page behind must not scroll away under the open image.
  const open = lightboxIndex !== null;
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  return (
    <section id="photo" className="lp-photo scroll-mt-16">
      <div className="lp-wide">
        <div className="lp-head">
          <h2>From notepad to stage in under a minute</h2>
          <p>
            Photograph the page you already play from. The AI reads the words, the chords and where
            each one sits. One more press gives the song its look.
          </p>
        </div>

        {/* The page lies on the corner of the sheet it became. The page is the
            small thing and the sheet the large one: that is the point. */}
        <div className="lp-before-after">
          <figure className="lp-after">
            <button onClick={() => setLightboxIndex(1)} aria-label="Enlarge the finished chord sheet" className="group">
              {ZOOM}
              <Image src={song.picture} alt="" fill sizes="(max-width: 760px) 200vw, 1000px" className="object-cover" style={{ objectPosition: "50% 60%" }} />
              <span aria-hidden className="lp-after-sheet" style={{ background: hexToRgba(song.style.background ?? "#0f141d", 0.52) }}>
                <span className="block pb-6" style={{ textAlign: "center" }}>
                  <span className="block text-[2rem] font-bold leading-tight sm:text-[2.5rem]" style={{ fontFamily: song.style.title.fontFamily, color: song.style.title.color }}>{song.title}</span>
                  <span className="mt-1 block italic" style={{ fontFamily: song.style.artist?.fontFamily, color: song.style.artist?.color }}>{song.artist}</span>
                </span>
                <span className="lp-after-words"><SheetLines lines={song.lines} style={song.style} /></span>
              </span>
            </button>
          </figure>
          <figure className="lp-before">
            <button onClick={() => setLightboxIndex(0)} aria-label="Enlarge the photo of the handwritten sheet" className="group">
              {ZOOM}
              <Image src={IMAGES[0].src} alt={IMAGES[0].alt} width={540} height={716} sizes="(max-width: 760px) 55vw, 320px" />
            </button>
          </figure>
        </div>

        <div className="lp-photo-foot">
          <p>
            <strong>Read in four seconds, styled in one press.</strong> Not a word was corrected by hand.{" "}
            <a href="/examples/burning-gold" target="_blank" rel="noopener">Open this sheet</a>
          </p>
          {/* Straight to the photo tab — the button promises exactly that. */}
          <CtaLink from="home-photo" href="/editor/new?start=photo" className="lp-button">Try it with your own page</CtaLink>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${lightbox.label === "BEFORE" ? "Before" : "After"}: enlarged image`}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 sm:p-16 cursor-zoom-out"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Close */}
          <button
            autoFocus
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Prev */}
          <button
            onClick={(e) => { e.stopPropagation(); setLightboxIndex((i) => (i! - 1 + IMAGES.length) % IMAGES.length); }}
            className="absolute left-3 sm:left-5 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Previous"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Image + label */}
          {/* A click anywhere closes — the image box is wider than the picture in it. */}
          <div className="flex flex-col items-center gap-3 w-full max-h-full">
            <div className="relative w-full max-w-5xl h-[80vh]">
              <Image
                src={lightbox.src}
                alt={lightbox.alt}
                fill
                sizes="(max-width: 1100px) 100vw, 1024px"
                className="object-contain drop-shadow-2xl"
              />
            </div>
            <span className="text-xs font-bold tracking-widest text-white/50 uppercase">{lightbox.label}</span>
          </div>

          {/* Next */}
          <button
            onClick={(e) => { e.stopPropagation(); setLightboxIndex((i) => (i! + 1) % IMAGES.length); }}
            className="absolute right-3 sm:right-5 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Next"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
