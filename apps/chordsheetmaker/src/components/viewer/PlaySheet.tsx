"use client";

import type { CSSProperties } from "react";
import type { SongLine } from "@/types/song";
import { lineWidth, placeChords, wrapLine, type Ruler } from "@/lib/fitSheet";
import { MONO_STACK, type SongStyle } from "@/lib/songStyle";
import ChordLabel from "@/components/editor/ChordLabel";

/** How far a line may reach into the margin before it is broken. A chord grows
 *  a letter when the key is moved, and that is no reason to break its line. */
const SLACK = 16;

const chordOnly = (l: SongLine | null | undefined) => !!l && l.type === "lyric" && !l.text && l.chords.length > 0;

/**
 * The song as it is played from: title, sections, chords over words, in the
 * song's own type. Every measure in it is multiplied by `scale`, the air
 * between the lines as much as the letters, so it looks the same at any size.
 */
export default function PlaySheet({ title, artist, lines, style: s, scale, ruler, room, width, capo, hideChords }: {
  title: string;
  artist: string;
  lines: SongLine[];
  style: SongStyle;
  scale: number;
  ruler: Ruler;
  /** The widest a line may be. A longer one is broken. */
  room: number;
  /** How wide the sheet itself is: as wide as its longest line, so it stands in the middle. */
  width: number;
  capo: number;
  hideChords: boolean;
}) {
  const lyricPx = (s.lyrics.fontSize ?? 14) * scale;
  const chordPx = (s.chords.fontSize ?? 12) * scale;
  const artistPx = (s.artist?.fontSize ?? 13) * scale;
  const indent = lyricPx * 1.2;
  const divider = s.sectionDivider ?? true;

  const chordFont: CSSProperties = {
    fontSize: chordPx,
    fontFamily: s.chords.fontFamily ?? MONO_STACK,
    fontWeight: s.chords.bold !== false ? "bold" : "normal",
    fontStyle: s.chords.italic ? "italic" : "normal",
    color: s.chords.color ?? "#4f46e5",
  };

  return (
    <div className="mx-auto" style={{ width, maxWidth: "100%", fontSize: 16 * scale }}>
      <div style={{ textAlign: s.titleAlign ?? "center", marginBottom: "1.5em" }}>
        <h1
          className="leading-tight text-balance"
          style={{
            fontSize: (s.title.fontSize ?? 20) * scale,
            fontFamily: s.title.fontFamily ?? MONO_STACK,
            fontWeight: s.title.bold !== false ? "bold" : "normal",
            fontStyle: s.title.italic ? "italic" : "normal",
            color: s.title.color ?? "#18181b",
          }}
        >
          {title || "Untitled Song"}
        </h1>
        {artist && (
          <p
            className="mt-1"
            style={{
              fontSize: artistPx,
              fontFamily: s.artist?.fontFamily ?? MONO_STACK,
              fontWeight: s.artist?.bold ? "bold" : "normal",
              fontStyle: s.artist?.italic ? "italic" : "normal",
              color: s.artist?.color ?? "#71717a",
            }}
          >
            {artist}
          </p>
        )}
        {/* Said on the sheet, in the chords' own ink: the chords under it
            are shapes, and are wrong without the capo on. */}
        {capo > 0 && !hideChords && (
          <p className="mt-2" style={{ ...chordFont, fontSize: artistPx, fontWeight: "bold", fontStyle: "normal" }}>
            Capo {capo}
          </p>
        )}
      </div>

      {lines.map((line, i) => {
        if (line.type === "section") {
          const color = s.section?.color ?? s.chords.color ?? "#4f46e5";
          return (
            <div key={line.id} style={{ textAlign: s.sectionAlign ?? "left", paddingTop: "2em", paddingBottom: "0.25em" }}>
              <span
                className="uppercase tracking-widest"
                style={{
                  fontSize: (s.section?.fontSize ?? (s.lyrics.fontSize ?? 14) - 3) * scale,
                  color,
                  fontWeight: (s.section?.bold ?? true) ? "bold" : "normal",
                  fontStyle: s.section?.italic ? "italic" : "normal",
                }}
              >
                {line.label}
              </span>
              {divider && <div style={{ borderBottom: `1px solid ${color}`, opacity: 0.3, marginTop: 3 }} />}
            </div>
          );
        }

        const hasChords = !hideChords && line.chords.length > 0;
        const shown = hideChords
          // An indent says "the chord comes before the first syllable", which
          // means nothing once the chords are gone.
          ? { ...line, text: line.text.replace(/^\s+/, ""), chords: [] }
          : line;
        // Less headroom after a section header (it should hold its first line)
        // and after another line of chords only (an intro reads as one block).
        const prev = i > 0 ? lines[i - 1] : null;
        const chordPad =
          prev?.type === "section" ? (divider ? "1.5em" : "1.15em") : chordOnly(prev) ? "1.15em" : "2em";
        // An empty line between two of chords only, common in imports, shrinks
        // for the same reason.
        const squeezed = !hasChords && !line.text && chordOnly(prev) && chordOnly(lines[i + 1]);
        const rows = lineWidth(shown, ruler) <= room + SLACK ? [shown] : wrapLine(shown, room - indent, ruler);

        return rows.map((row, n) => {
          const rowHasChords = hasChords && row.chords.length > 0;
          const pad = n === 0 ? chordPad : "1.35em";
          return (
            <div key={row.id} className="relative" style={{ paddingTop: rowHasChords ? pad : 0, marginLeft: n ? indent : 0 }}>
              {rowHasChords && (
                <div className="absolute left-0 top-0 w-full" style={{ height: pad }}>
                  {placeChords(row, ruler).map(({ chord, x }) => (
                    <span
                      key={chord.id}
                      className="absolute whitespace-nowrap"
                      // Hug the lyric below, air above. Just under the row's edge: the
                      // lyric's own leading is already most of the space between.
                      // Matches the editor and the PDF.
                      style={{ ...chordFont, left: x, bottom: "-0.04em" }}
                    >
                      <ChordLabel chord={chord.chord} jazz={s.jazzChords} />
                    </span>
                  ))}
                </div>
              )}
              {/* Left out on a line of chords only, so an intro carries no empty
                  row of words. An empty line without chords is a deliberate space. */}
              {(row.text !== "" || !rowHasChords) && (
                <div
                  className="whitespace-pre"
                  style={{
                    fontFamily: s.lyrics.fontFamily ?? MONO_STACK,
                    fontSize: squeezed ? lyricPx * 0.35 : lyricPx,
                    fontWeight: s.lyrics.bold ? "bold" : "normal",
                    fontStyle: s.lyrics.italic ? "italic" : "normal",
                    color: s.lyrics.color ?? "#27272a",
                    // Without chord rows between them the lines need air of their own.
                    lineHeight: hideChords ? 1.7 : 1.35,
                  }}
                >
                  {row.text || "\u00A0"}
                </div>
              )}
            </div>
          );
        });
      })}
    </div>
  );
}
