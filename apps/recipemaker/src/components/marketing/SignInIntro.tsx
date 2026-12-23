"use client";

// What the sign-in page says first. To someone who just pressed "Keep this
// recipe" it shows that very recipe, so the form reads as the last step of
// keeping it and not as a detour.

import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_STYLE, groundOf, styleVars } from "@/lib/canvasStyle";
import { parsePending, pendingSnapshot } from "@/lib/pendingRecipe";

const never = () => () => {};

export default function SignInIntro() {
  const raw = useSyncExternalStore(never, pendingSnapshot, () => null);
  const recipe = useMemo(() => parsePending(raw), [raw]);

  if (!recipe) {
    return (
      <>
        <h1 className="font-display text-3xl font-extrabold leading-tight">Open your recipe book</h1>
        <p className="font-body mt-2 text-lg text-ink-muted">Sign in, and your recipes are here.</p>
      </>
    );
  }

  const style = recipe.style ?? DEFAULT_STYLE;
  const count = recipe.content.ingredientGroups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <div className="mb-7 overflow-hidden rounded-2xl px-7 pt-7" style={{ background: groundOf(style) }}>
        <div className="rounded-t-lg px-6 pb-5 pt-5 shadow-raise" style={styleVars(style)}>
          <p className="text-2xl font-bold leading-tight text-balance" style={{ fontFamily: "var(--c-display)" }}>{recipe.title}</p>
          <p className="mt-2 text-sm" style={{ fontFamily: "var(--c-body)", color: "var(--c-muted)" }}>{count} ingredients</p>
        </div>
      </div>
      <h1 className="font-display text-3xl font-extrabold leading-tight">Your recipe is waiting</h1>
      <p className="font-body mt-2 text-lg text-ink-muted">Sign in, and it goes straight into your book.</p>
    </>
  );
}
