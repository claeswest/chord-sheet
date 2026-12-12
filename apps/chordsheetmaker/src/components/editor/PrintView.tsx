"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { extractInlineChords } from "@/lib/parseChordSheet";
import type { SongLine } from "@/types/song";
import type { SongStyle } from "@/lib/songStyle";
import { DEFAULT_STYLE, MONO_STACK, backgroundStyle, textHalo } from "@/lib/songStyle";
import ChordLabel from "./ChordLabel";

// At print resolution 96dpi: 1pt = 96/72 px ≈ 1.333px
// So 12pt ≈ 16px, which is what the baseline print CSS targets.
const PT_TO_PX = 96 / 72;



function measureWidth(text: string, fontPx: number, family: string, weight = "400", italic = false): number {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `${italic ? "italic " : ""}${weight} ${fontPx}px ${family}`;
  return ctx.measureText(text).width;
}

interface Props {
  title: string;
  artist: string;
  lines: SongLine[];
  watermark?: boolean;
  /** A free account's export says where it was made. */
  branded?: boolean;
  /** The fret a capo is on, when the chords in `lines` are the shapes played under one. */
  capo?: number;
  songStyle?: SongStyle;
}

export default function PrintView({ title, artist, lines, watermark = true, branded = false, capo = 0, songStyle }: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const s = songStyle ?? DEFAULT_STYLE;

  // When a background image is present, override @page margins to zero so the
  // image bleeds to the edge. Equivalent padding is added inside the div instead.
  useEffect(() => {
    if (!s.backgroundImage) return;
    const el = document.createElement("style");
    el.id = "print-full-bleed";
    el.textContent = `
      @page { margin: 0; }
      @media print { #print-view { padding: 18mm 18mm 24mm 18mm !important; } }
    `;
    document.head.appendChild(el);
    return () => el.remove();
  }, [s.backgroundImage]);

  if (!mounted) return null;

  // Convert style px sizes → pt for consistent print layout
  const toPt = (px: number) => Math.round(px * 72 / 96);

  const titlePt   = toPt(s.title.fontSize  ?? 20);
  const artistPt  = toPt((s.artist?.fontSize ?? 13));
  const lyricPt   = toPt(s.lyrics.fontSize  ?? 14);
  const chordPt   = toPt(s.chords.fontSize  ?? 12);

  // Chord positions must be measured at the same font the browser will print with
  const lyricFontPx   = lyricPt * PT_TO_PX;
  const lyricFamily   = s.lyrics.fontFamily  ?? MONO_STACK;
  const chordFamily   = s.chords.fontFamily  ?? MONO_STACK;

  const bgStyle = backgroundStyle(s);

  const content = (
    <div
      id="print-view"
      className={watermark ? "watermarked" : ""}
      style={{
        ...bgStyle,
        // Legibility over a picture, inherited by all sheet text. The same
        // rule as the editor and play mode, so paper matches screen.
        textShadow: textHalo(s),
      }}
    >
      {/* Song header */}
      <div
        className="print-song-title"
        style={{
          fontSize:   `${titlePt}pt`,
          fontFamily: s.title.fontFamily ?? MONO_STACK,
          fontWeight: s.title.bold !== false ? "bold" : "normal",
          fontStyle:  s.title.italic ? "italic" : "normal",
          color:      s.title.color ?? "#18181b",
          textAlign:  s.titleAlign ?? "center",
        }}
      >
        {title || "Untitled Song"}
      </div>

      {artist && (
        <div
          className="print-song-artist"
          style={{
            fontSize:   `${artistPt}pt`,
            fontFamily: s.artist?.fontFamily ?? MONO_STACK,
            fontWeight: s.artist?.bold ? "bold" : "normal",
            fontStyle:  s.artist?.italic ? "italic" : "normal",
            color:      s.artist?.color ?? "#555",
            textAlign:  s.titleAlign ?? "center",
            // The capo line below takes over the space the artist is followed by.
            ...(capo > 0 ? { marginBottom: "2pt" } : {}),
          }}
        >
          {artist}
        </div>
      )}

      {/* On paper too: these chords are shapes, and wrong without the capo. */}
      {capo > 0 && (
        <div
          style={{
            fontSize:     `${artistPt}pt`,
            fontFamily:   s.chords.fontFamily ?? MONO_STACK,
            fontWeight:   "bold",
            color:        s.chords.color ?? "#4f46e5",
            textAlign:    s.titleAlign ?? "center",
            marginBottom: "18pt",
          }}
        >
          Capo {capo}
        </div>
      )}

      {/* Lines */}
      {extractInlineChords(lines).map((line, i, all) => {
        if (line.type === "section") {
          const sectionColor = s.section?.color ?? s.chords.color ?? "#4f46e5";
          const sectionPt = toPt(s.section?.fontSize ?? 11);
          const align = s.sectionAlign ?? "left";
          const showDivider = s.sectionDivider ?? true;
          return (
            <div
              key={line.id}
              className="print-section"
              style={{
                color: sectionColor,
                fontSize: `${sectionPt}pt`,
                fontFamily: s.section?.fontFamily ?? s.chords.fontFamily ?? MONO_STACK,
                fontWeight: (s.section?.bold ?? true) ? "bold" : "normal",
                fontStyle: (s.section?.italic ?? false) ? "italic" : "normal",
                borderBottomColor: showDivider ? sectionColor : "transparent",
                borderBottomWidth: showDivider ? undefined : 0,
                textAlign: align,
              }}
            >
              {line.label}
            </div>
          );
        }

        const hasChords = line.chords.length > 0;
        const isChordOnly = hasChords && !line.text;
        const chordOnly = (l?: SongLine) => !!l && l.type === "lyric" && !l.text && l.chords.length > 0;
        // Empty spacer between two chord-only lines: shrink it (intro blocks)
        const squeezedSpacer = !hasChords && !line.text && chordOnly(all[i - 1]) && chordOnly(all[i + 1]);

        // Compute raw positions from lyric offsets, then push overlapping chords rightward
        const chordFontPx = chordPt * PT_TO_PX;
        // Chord-only lines (intros/outros) get musical spacing in print too
        const CHORD_GAP = line.text.trim() ? 6 : chordFontPx * 1.5;
        const charW = measureWidth("M", lyricFontPx, lyricFamily, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic);
        const rawPositions = line.chords.map((chord) => ({
          id: chord.id,
          chord: chord.chord,
          px: chord.position >= line.text.length
            ? measureWidth(line.text, lyricFontPx, lyricFamily, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic) + (chord.position - line.text.length) * charW
            : measureWidth(line.text.slice(0, chord.position), lyricFontPx, lyricFamily, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic),
        }));
        rawPositions.sort((a, b) => a.px - b.px);
        let prevRight = -Infinity;
        const positions = new Map<string, number>();
        for (const item of rawPositions) {
          const x = Math.max(item.px, prevRight + CHORD_GAP);
          positions.set(item.id, x);
          prevRight = x + measureWidth(item.chord, chordFontPx, chordFamily, s.chords.bold !== false ? "700" : "400", !!s.chords.italic);
        }

        const chordSpans = line.chords.map((chord) => (
          <span
            key={chord.id}
            className="print-chord"
            style={{
              left:       positions.get(chord.id) ?? 0,
              fontSize:   `${chordPt}pt`,
              fontFamily: chordFamily,
              fontWeight: s.chords.bold !== false ? "bold" : "normal",
              fontStyle:  s.chords.italic ? "italic" : "normal",
              color:      s.chords.color ?? "#4f46e5",
            }}
          >
            <ChordLabel chord={chord.chord} jazz={s.jazzChords} />
          </span>
        ));

        if (isChordOnly) {
          // Chord-only line: identical structure to regular lines, but lyric text is invisible
          // This ensures html2canvas renders chords in the same layout context as working lines
          return (
            <div key={line.id} className="print-lyric-block chord-only">
              <div className="print-chord-row">{chordSpans}</div>
              <div
                className="print-lyric"
                style={{
                  fontSize:   `${lyricPt}pt`,
                  fontFamily: lyricFamily,
                  color:      "transparent",
                  userSelect: "none",
                  pointerEvents: "none",
                  lineHeight: 0.4, // chord-only: collapse the phantom text row
                }}
              >
                &nbsp;
              </div>
            </div>
          );
        }

        return (
          <div
            key={line.id}
            className={`print-lyric-block${hasChords ? "" : " no-chords"}`}
          >
            {hasChords && (
              <div className="print-chord-row">{chordSpans}</div>
            )}
            <div
              className="print-lyric"
              style={{
                fontSize:   squeezedSpacer ? `${Math.round(lyricPt * 0.35)}pt` : `${lyricPt}pt`,
                fontFamily: lyricFamily,
                fontWeight: s.lyrics.bold ? "bold" : "normal",
                fontStyle:  s.lyrics.italic ? "italic" : "normal",
                color:      s.lyrics.color ?? "#27272a",
              }}
            >
              {line.text}
            </div>
          </div>
        );
      })}
      {/* A real line in the sheet, not the print stylesheet's corner mark:
          the PDF is drawn from this element, and that mark is not part of it. */}
      {branded && (
        <div
          style={{
            marginTop: "18pt",
            fontSize: "8pt",
            fontFamily: "Arial, sans-serif",
            letterSpacing: "0.04em",
            color: s.lyrics.color ?? "#27272a",
            opacity: 0.55,
          }}
        >
          Made with ChordSheetMaker.ai
        </div>
      )}
    </div>
  );

  return createPortal(content, document.body);
}
