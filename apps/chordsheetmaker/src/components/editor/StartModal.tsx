"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { LOOKS, STAGE_ORDER } from "@/components/landing/looks";
import "@/components/landing/songSearch.css";
import { TEMPLATES, type SongTemplate } from "@/data/templates";
import { PasteSketch, PhotoSketch, SongMap, TemplateSketch, WriteSketch } from "./StartSketches";

interface Props {
  /** Which song's picture the screen wears, from `pickScene`. */
  scene: string;
  onSearch: (query: string) => void;
  /** With a picture when one was dropped or pasted here. */
  onPhoto: (picture?: File) => void;
  /** With the song when it was pasted here. */
  onPaste: (song?: string) => void;
  onWriteMyself: () => void;
  onTemplate: (template: SongTemplate) => void;
  showDemo?: boolean;
  onDemo?: () => void;
  onClose: () => void;
}

/** A new song, a new picture. */
export const pickScene = () => STAGE_ORDER[Math.floor(Math.random() * STAGE_ORDER.length)];

/** A song rather than its title: more than one line, or a link to one. */
const isSong = (text: string) => /\S\s*\n\s*\S/.test(text) || /^\s*(https?:\/\/|www\.)\S+\s*$/i.test(text);

function Card({ onClick, title, hint, children }: { onClick: () => void; title: string; hint: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-rule bg-white text-left text-ink shadow-[0_14px_30px_-18px_rgb(28_25_23/0.45)] outline-none transition duration-200 hover:border-chord/50 focus-visible:ring-3 focus-visible:ring-chord motion-safe:hover:-translate-y-1"
    >
      <span aria-hidden className="relative block h-28 w-full overflow-hidden border-b border-rule bg-paper-deep sm:h-32">{children}</span>
      <span className="block px-4 pb-4 pt-3">
        <span className="block font-semibold leading-snug">{title}</span>
        <span className="mt-1 block text-[13px] leading-snug text-stone-600">{hint}</span>
      </span>
    </button>
  );
}

export default function StartModal({ scene, onSearch, onPhoto, onPaste, onWriteMyself, onTemplate, showDemo = false, onDemo, onClose }: Props) {
  const [templates, setTemplates] = useState(false);
  const [dropping, setDropping] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const look = LOOKS[scene];

  // Start in the title field, so a song is a title and Enter away. Not on a
  // touch screen, where that would raise the keyboard over the other ways in.
  useEffect(() => {
    if (templates) backRef.current?.focus();
    else if (window.matchMedia("(pointer: fine)").matches) searchRef.current?.focus();
  }, [templates]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (templates) setTemplates(false);
      else onClose();
    };
    // Whoever has the song on the clipboard need not say so first. A plain
    // title goes in the field like any other text.
    const onClipboard = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text/plain") ?? "";
      const picture = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (isSong(text)) { e.preventDefault(); onPaste(text); }
      else if (!text && picture) { e.preventDefault(); onPhoto(picture); }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onClipboard);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onClipboard);
    };
  }, [templates, onClose, onPaste, onPhoto]);

  const carriesFile = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New chord sheet"
      className="fixed inset-0 z-50 overflow-y-auto bg-paper font-sans text-ink"
      onDragOver={(e) => { if (carriesFile(e)) { e.preventDefault(); setDropping(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false); }}
      onDrop={(e) => {
        if (!carriesFile(e)) return;
        e.preventDefault();
        setDropping(false);
        if (e.dataTransfer.files[0]) onPhoto(e.dataTransfer.files[0]);
      }}
    >
      <section
        className="relative isolate"
        style={{ background: look.ground, color: look.ink, ["--s-button" as string]: look.button, ["--s-button-ink" as string]: look.buttonInk, ["--s-accent" as string]: look.accent }}
      >
        <Image src={`/examples/${scene}-bg.jpg`} alt="" fill sizes="100vw" priority className="-z-10 object-cover" style={{ objectPosition: look.focus }} />
        <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(100deg, ${look.ground} 25%, ${look.ground}d9 58%, ${look.ground}00)` }} />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-80"
          style={{ background: `${look.ground}cc` }}
        >
          <svg aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24"><path d="M6 18 18 6M6 6l12 12" /></svg>
        </button>

        <div className="mx-auto max-w-5xl px-5 pb-28 pt-16 sm:px-8 sm:pb-32 sm:pt-[max(4.5rem,13vh)]">
          {templates ? (
            <>
              <button ref={backRef} type="button" onClick={() => setTemplates(false)} className="-ml-1 mb-4 inline-flex cursor-pointer items-center gap-1.5 rounded px-1 py-1.5 font-semibold">
                <span aria-hidden>←</span> Back
              </button>
              <h1 className="max-w-2xl text-balance font-display text-[2.3rem] font-medium leading-[1.06] tracking-[-0.022em] sm:text-[3.4rem]">How is the song built?</h1>
              <p className="mt-4 max-w-md text-lg leading-relaxed" style={{ color: look.soft }}>
                Its parts are laid out for you, ready for your words. You can add and remove parts as you go.
              </p>
            </>
          ) : (
            <>
              <h1 className="max-w-2xl text-balance font-display text-[2.3rem] font-medium leading-[1.06] tracking-[-0.022em] sm:text-[3.4rem]">What do you want to play?</h1>
              <p className="mb-6 mt-4 max-w-md text-lg leading-relaxed" style={{ color: look.soft }}>
                Type a title and the AI writes the chart, chords and all.
              </p>
              <form
                role="search"
                className="lp-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  const query = searchRef.current?.value.trim();
                  if (query) onSearch(query);
                  else searchRef.current?.focus();
                }}
              >
                <label htmlFor="start-search" className="sr-only">Song title and artist</label>
                <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" />
                </svg>
                <input ref={searchRef} id="start-search" type="text" maxLength={200} autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder="Song title and artist" />
                <button type="submit">Make my chart</button>
              </form>
            </>
          )}
        </div>
      </section>

      <div className="relative mx-auto -mt-16 max-w-5xl px-5 pb-12 sm:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {templates ? TEMPLATES.map((t) => (
            <Card key={t.id} onClick={() => onTemplate(t)} title={t.name} hint={t.description}><SongMap template={t} /></Card>
          )) : (
            <>
              <Card onClick={() => onPhoto()} title="Snap a photo" hint="A page from a book, a printout, your own handwriting"><PhotoSketch /></Card>
              <Card onClick={() => onPaste()} title="Paste your chords" hint="Copied from anywhere. The AI tidies them up"><PasteSketch /></Card>
              <Card onClick={onWriteMyself} title="Write it yourself" hint="Type the words, then click to place the chords"><WriteSketch /></Card>
              <Card onClick={() => setTemplates(true)} title="Start from a template" hint="Verse, chorus and bridge, already laid out"><TemplateSketch /></Card>
            </>
          )}
        </div>
        {!templates && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-[15px] text-stone-600">
            <p className="[@media(pointer:coarse)]:hidden">In a hurry? Paste a song or drop a photo anywhere on this page.</p>
            {showDemo && onDemo && (
              <button type="button" onClick={onDemo} className="cursor-pointer font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">
                Just looking? Open a demo song
              </button>
            )}
          </div>
        )}
      </div>

      {dropping && (
        <div className="pointer-events-none fixed inset-3 z-10 flex items-center justify-center rounded-3xl border-3 border-dashed border-chord bg-paper/90">
          <p className="font-display text-4xl font-medium text-chord">Drop the photo here</p>
        </div>
      )}
    </div>
  );
}
