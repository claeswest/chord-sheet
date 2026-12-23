import Image from "next/image";
import { amount, styleVars } from "@/lib/canvasStyle";
import { totalMinutes } from "@/types/recipe";
import type { StageRecipe } from "@/data/stageRecipes";

// One of the start page's recipes, laid out like a page in a cookbook. The
// paper around the drawing is multiplied into the page's own colour, so the
// drawing stands on the page instead of in a box.

export default function CookbookPage({ item }: { item: StageRecipe }) {
  const { recipe, style, picture, alt } = item;
  const total = totalMinutes(recipe);
  const label = "text-[13px] font-bold";
  return (
    <article className="overflow-hidden rounded-lg px-6 pb-8 pt-6 shadow-raise sm:px-9 sm:pb-9" style={styleVars(style)}>
      <div className="grid items-center gap-x-6 sm:grid-cols-[1fr_1.05fr]">
        <Image
          src={picture}
          alt={alt}
          priority
          sizes="(min-width: 640px) 22rem, 85vw"
          className="mx-auto aspect-square w-full max-w-72 mix-blend-multiply sm:order-2 sm:max-w-none"
        />
        <div>
          <h2 className="text-[2.1rem] font-bold leading-[1.08] text-balance sm:text-[2.6rem]" style={{ fontFamily: "var(--c-display)" }}>{recipe.title}</h2>
          <p className="mt-3 text-[17px] italic leading-relaxed" style={{ fontFamily: "var(--c-body)", color: "var(--c-muted)" }}>{recipe.description}</p>
          <p className="mt-4 flex flex-wrap gap-x-4 text-[15px]" style={{ fontFamily: "var(--c-body)", color: "var(--c-muted)" }}>
            <span>Serves {recipe.servings}</span>
            {total != null && <span>{total >= 90 ? `${Math.floor(total / 60)} h ${total % 60 ? `${total % 60} min` : ""}` : `${total} min`}</span>}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-x-9 gap-y-7 sm:mt-3 sm:grid-cols-[1fr_1.15fr]" style={{ fontFamily: "var(--c-body)" }}>
        <section>
          <h3 className={label} style={{ color: "var(--c-accent)" }}>Ingredients</h3>
          <ul className="mt-1.5">
            {recipe.content.ingredientGroups[0].items.map((i) => (
              <li key={i.id} className="grid grid-cols-[4.2rem_1fr] gap-2 border-b py-1.5 text-[15px] leading-snug" style={{ borderColor: "var(--c-rule)" }}>
                <span className="font-bold tabular-nums" style={{ color: "var(--c-qty)" }}>{amount(i.quantity, i.unit)}</span>
                <span>{i.name}{i.note && <span style={{ color: "var(--c-muted)" }}>, {i.note}</span>}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className={label} style={{ color: "var(--c-accent)" }}>Method</h3>
          <ol className="mt-2.5 space-y-3">
            {recipe.content.stepGroups[0].items.map((s, n) => (
              <li key={s.id} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold" style={{ background: "var(--c-accent)", color: "var(--c-bg)" }}>{n + 1}</span>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
