import type { CSSProperties } from "react";
import type { LyricLine, SongLine } from "@/types/song";
import type { SongStyle, TextStyle } from "@/lib/songStyle";
import ChordLabel from "@/components/editor/ChordLabel";

const css = (t: TextStyle | undefined, scale: number): CSSProperties => ({
  fontFamily: t?.fontFamily,
  fontSize: (t?.fontSize ?? 15) * scale,
  fontWeight: t?.bold ? 700 : 400,
  fontStyle: t?.italic ? "italic" : "normal",
  color: t?.color,
});

/**
 * One line, chords over the words. The words are cut where the chords fall and
 * each chord stands on its own piece, so nothing has to be measured: it is
 * right in the server's HTML, and it stays right when a font arrives.
 */
function Lyric({ line, style, scale, words }: { line: LyricLine; style: SongStyle; scale: number; words: boolean }) {
  const lyric = css(style.lyrics, scale);
  const chord = css(style.chords, scale);
  const sung = line.text.trim().length > 0;
  if (words) return sung ? <span className="block" style={{ ...lyric, lineHeight: 1.5 }}>{line.text}</span> : null;

  const chords = [...line.chords].sort((a, b) => a.position - b.position);
  if (!sung) {
    return (
      <span className="flex flex-wrap gap-x-[1.6em]" style={chord}>
        {chords.map((c) => <span key={c.id}><ChordLabel chord={c.chord} jazz={style.jazzChords} /></span>)}
      </span>
    );
  }
  const cut = (i: number) => (i < chords.length ? Math.min(Math.max(0, chords[i].position), line.text.length) : line.text.length);
  const pieces = [
    ...(cut(0) > 0 ? [{ chord: "", text: line.text.slice(0, cut(0)) }] : []),
    ...chords.map((c, i) => ({ chord: c.chord, text: line.text.slice(cut(i), cut(i + 1)) })),
  ];
  return (
    <span className="flex flex-wrap items-end">
      {pieces.map((p, i) => (
        <span key={i} className="inline-flex flex-col">
          <span className="whitespace-nowrap pr-[0.45em]" style={{ ...chord, lineHeight: 1.25, minHeight: "1.25em" }}>
            <ChordLabel chord={p.chord} jazz={style.jazzChords} />
          </span>
          <span className="whitespace-pre" style={{ ...lyric, lineHeight: 1.3 }}>{p.text || "\u00A0"}</span>
        </span>
      ))}
    </span>
  );
}

/** A song set the way the app sets it, from its own lines and its own style. */
export default function SheetLines({ lines, style, scale = 1, words = false }: {
  lines: SongLine[];
  style: SongStyle;
  scale?: number;
  /** Words only, as a singer reads it. */
  words?: boolean;
}) {
  return (
    <>
      {lines.map((line, i) =>
        line.type === "section" ? (
          // A section of nothing but chords has nothing for a singer.
          words && !lines.slice(i + 1).some((l, n, rest) => l.type === "lyric" && l.text.trim() && !rest.slice(0, n).some((x) => x.type === "section")) ? null : (
            <span
              key={line.id}
              className="flex items-center gap-3 pb-1 pt-6 uppercase tracking-[0.12em] first:pt-0"
              style={{ ...css(style.section, scale), justifyContent: style.sectionAlign === "center" ? "center" : undefined }}
            >
              {line.label}
              {style.sectionDivider && style.sectionAlign !== "center" && <span className="h-px flex-1 bg-current opacity-30" />}
            </span>
          )
        ) : (
          <span key={line.id} className="block pb-2"><Lyric line={line} style={style} scale={scale} words={words} /></span>
        ),
      )}
    </>
  );
}
