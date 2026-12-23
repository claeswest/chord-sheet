// The small pictures on the start screen's cards: what each way in begins
// with. Decoration, hidden from screen readers by the card they stand on.

import { useState } from "react";
import type { SongTemplate } from "@/data/templates";

const CHORD = "font-mono font-bold text-chord";

/** A sheet of paper in a viewfinder. */
export function PhotoSketch() {
  const corner = "absolute h-4 w-4 border-chord";
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="flex h-[5.4rem] w-[4.3rem] -rotate-6 flex-col gap-[5px] rounded-[3px] bg-white px-2 py-2 shadow-md transition-transform duration-300 group-hover:rotate-0">
        <span className="h-1 w-7 rounded-full bg-ink" />
        {[["G", "C", "88%"], ["Em", "D", "70%"], ["C", "G", "80%"]].map(([a, b, width]) => (
          <span key={a} className="block">
            <span className={`flex gap-3 text-[8px] leading-none ${CHORD}`}><span>{a}</span><span>{b}</span></span>
            <span className="mt-[3px] block h-[3px] rounded-full bg-stone-300" style={{ width }} />
          </span>
        ))}
      </span>
      <span className="absolute inset-y-2.5 left-1/2 w-28 -translate-x-1/2 transition-[width] duration-300 group-hover:w-24">
        <span className={`${corner} left-0 top-0 rounded-tl border-l-2 border-t-2`} />
        <span className={`${corner} right-0 top-0 rounded-tr border-r-2 border-t-2`} />
        <span className={`${corner} bottom-0 left-0 rounded-bl border-b-2 border-l-2`} />
        <span className={`${corner} bottom-0 right-0 rounded-br border-b-2 border-r-2`} />
      </span>
    </span>
  );
}

/** Plain text off a web page, selected. */
export function PasteSketch() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="whitespace-pre font-mono text-[11px] leading-[1.55] text-ink">
        {["Am       G", "Walking down the", "C        F", "road at night"].map((line) => (
          <span key={line} className="block"><span className="bg-chord-light/45 transition-colors group-hover:bg-chord-light/80">{line}</span></span>
        ))}
      </span>
    </span>
  );
}

/** A line being written, with a chord on its way down to it. */
export function WriteSketch() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="relative pt-7">
        <span className="absolute left-0 top-0 -translate-y-1 rounded-full bg-chord px-2.5 py-1 font-mono text-xs font-bold leading-none text-white shadow transition-transform duration-300 group-hover:translate-y-0.5">Am</span>
        <span className="flex items-center font-display text-xl leading-tight text-ink">
          Walking down<span className="ml-0.5 h-5 w-0.5 bg-chord motion-safe:animate-pulse" />
        </span>
      </span>
    </span>
  );
}

const PARTS: [RegExp, string][] = [
  [/chorus/i, "bg-chord text-white"],
  [/bridge|solo/i, "bg-[#8a4f1d] text-white"],
];
const partColour = (label: string) => PARTS.find(([is]) => is.test(label))?.[1] ?? "bg-white text-ink ring-1 ring-inset ring-stone-300";

function Parts({ parts }: { parts: { label: string; lines: number }[] }) {
  return (
    <span className="absolute inset-x-0 inset-y-2.5 mx-auto flex w-28 flex-col gap-[3px]">
      {parts.map((part, i) => (
        <span key={i} style={{ flexGrow: part.lines + 3 }} className={`flex min-h-0 basis-0 items-center rounded-[3px] px-2 text-[9px] font-semibold leading-none ${partColour(part.label)}`}>{part.label}</span>
      ))}
    </span>
  );
}

export function TemplateSketch() {
  return <Parts parts={[{ label: "Verse", lines: 1 }, { label: "Chorus", lines: 1 }, { label: "Verse", lines: 1 }, { label: "Bridge", lines: 1 }]} />;
}

/** A template's own parts, taller the more lines they have. */
export function SongMap({ template }: { template: SongTemplate }) {
  const [parts] = useState(() => {
    const found: { label: string; lines: number }[] = [];
    for (const line of template.build()) {
      if (line.type === "section") found.push({ label: line.label, lines: 0 });
      else if (found.length) found[found.length - 1].lines += 1;
    }
    return found;
  });
  return <Parts parts={parts} />;
}
