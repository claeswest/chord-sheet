import Image from "next/image";
import { EXAMPLE_SONGS } from "@/data/exampleSongs";

// Live examples — each card opens the song in play mode, where a visitor can
// press play and feel the auto-scroll. The songs are originals written for
// this site (src/data/exampleSources.ts), so no one else's lyrics are shown.
//
// The previews are real screenshots of those pages, not mock-ups. Retake them
// whenever a song's look or the viewer's design changes: load
// /examples/<slug> at 860x592, 2x, hide the viewer's top and bottom bars, and
// save it under a new name by raising the song's `rev` in exampleSources.ts.

/** The three cards on their own, for pages that bring their own heading. */
export function ExampleCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-7">
      {EXAMPLE_SONGS.filter((ex) => ex.listed).map((ex, i) => (
        <a key={ex.slug} href={ex.href} target="_blank" rel="noopener" className="group block">
          <div
            className="relative aspect-[860/592] overflow-hidden rounded-lg border border-ink/15 bg-stone-100"
            style={{ boxShadow: "0 22px 40px -26px rgba(28,25,23,0.45)" }}
          >
            <Image
              src={ex.img}
              alt={`${ex.title}, an example chord sheet made with ChordSheetMaker`}
              fill
              sizes="(max-width: 768px) 100vw, 360px"
              className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
            {/* The picture is the top of a longer sheet. Fading it into the
                sheet's own page colour says so; without it the frame cut a
                line of lyrics in half, and the Play tag sat on top of words. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%]"
              style={{ background: `linear-gradient(to top, ${ex.style.background ?? "#1c1917"} 12%, transparent)` }}
            />
            {/* In the corner, so it says "this plays" without covering the sheet. */}
            <span className="absolute left-3 bottom-3 inline-flex items-center gap-2 rounded-full bg-ink/90 py-1.5 pl-2.5 pr-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-paper transition-colors group-hover:bg-ink">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                <path d="M6.3 4.2a1 1 0 0 0-1.3.95v9.7a1 1 0 0 0 1.3.95l9-4.85a1 1 0 0 0 0-1.9L6.3 4.2z" />
              </svg>
              Play
            </span>
          </div>

          <div className="pt-4">
            {/* "Synth-pop · original" → the genre; the card says the rest itself. */}
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-stone-500">
              <span className="text-chord">{String(i + 1).padStart(2, "0")}</span>
              <span className="mx-2 text-stone-400">/</span>
              {ex.artist.split(" · ")[0]}
            </p>
            <p className="mt-1.5 font-display font-medium text-2xl leading-snug tracking-[-0.01em] text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-ink/40">
              {ex.title}
            </p>
            <p className="mt-1 text-sm text-stone-600">{ex.vibe}</p>
          </div>
        </a>
      ))}
    </div>
  );
}
