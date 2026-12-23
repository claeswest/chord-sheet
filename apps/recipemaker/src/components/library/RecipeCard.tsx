import Link from "next/link";
import { groundOf, isDark, parseStyle, styleVars } from "@/lib/canvasStyle";
import { formatMinutes, totalMinutes } from "@/types/recipe";
import type { RecipeListItem } from "@/lib/recipeDb";

// One recipe in the book, wearing its own colours and type. With a picture the
// picture leads; without one the title does, on a sheet of the recipe's paper,
// so a book with no pictures in it is still a book and not a row of blanks.

export default function RecipeCard({ recipe: r }: { recipe: RecipeListItem }) {
  const style = parseStyle(r.style);
  const total = totalMinutes(r);
  const facts = [r.servings != null && `Serves ${r.servings}`, total != null && formatMinutes(total)].filter(Boolean);
  const title = "font-bold leading-[1.12] text-balance";
  return (
    <Link
      href={`/recipes/${r.id}`}
      className="group flex h-full min-h-60 flex-col sm:min-h-72 overflow-hidden rounded-2xl outline-none transition duration-200 hover:shadow-raise focus-visible:ring-3 focus-visible:ring-ink motion-safe:hover:-translate-y-1"
      style={{ ...styleVars(style), background: groundOf(style) }}
    >
      {r.imageUrl ? (
        <>
          {/* On the recipe's own paper, not on the card's colour: that is right
              for a drawing and leaves a photo looking like itself. */}
          <div style={{ background: "var(--c-bg)" }}>
            {/* A data URL — nothing for next/image to optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.imageUrl} alt="" className={`aspect-[4/3] w-full object-cover ${isDark(style) ? "" : "mix-blend-multiply"}`} />
          </div>
          <div className="flex grow flex-col px-5 pb-5 pt-4">
            <h2 className={`${title} text-2xl`} style={{ fontFamily: "var(--c-display)", color: "var(--color-ink)" }}>{r.title}</h2>
            <p className="mt-auto flex gap-4 pt-2 text-sm" style={{ fontFamily: "var(--c-body)", color: "var(--color-ink)" }}>{facts.map((f) => <span key={String(f)}>{f}</span>)}</p>
          </div>
        </>
      ) : (
        <div className="mx-6 mt-6 flex grow flex-col rounded-t-lg px-6 pb-5 pt-6 shadow-card" style={{ background: "var(--c-bg)" }}>
          <h2 className={`${title} line-clamp-5 ${r.description ? "text-[1.7rem]" : "text-4xl"}`} style={{ fontFamily: "var(--c-display)" }}>{r.title}</h2>
          {r.description && (
            <p className="mt-2.5 line-clamp-3 italic leading-relaxed" style={{ fontFamily: "var(--c-body)", color: "var(--c-muted)" }}>{r.description}</p>
          )}
          {facts.length > 0 && (
            <div className="mt-auto pt-4">
              <p className="flex gap-4 border-t pt-3 text-sm" style={{ fontFamily: "var(--c-body)", color: "var(--c-muted)", borderColor: "var(--c-rule)" }}>
                {facts.map((f) => <span key={String(f)}>{f}</span>)}
              </p>
            </div>
          )}
        </div>
      )}
    </Link>
  );
}
