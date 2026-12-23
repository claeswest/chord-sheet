"use client";

// The top of the start page: a recipe on show, and a box to put your own in
// its place. What was pasted is read by the same AI as in the app and shown
// with the app's own RecipeView; nothing is stored until someone keeps it.

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import RecipeView from "@/components/recipe/RecipeView";
import { LOOKS, STAGE } from "@/data/stageRecipes";
import { stashPending } from "@/lib/pendingRecipe";
import CookbookPage from "./CookbookPage";
import { useTryRecipe } from "./useTryRecipe";

/** The kind of mess recipes arrive in. */
const EXAMPLE = `Hi love! Here's the lemon cake you asked about. You need 200 g soft butter, 200g sugar, 4 eggs, 200 g self raising flour and two lemons. Cream butter + sugar till fluffy, eggs in one at a time, then flour and the zest. Loaf tin, 180 degrees, about 45 min. While it's hot pour over the juice mixed with 85g icing sugar. Leave it in the tin!! Does 8 slices, more if your brother isn't home. xx Mum`;

export default function Stage({ header, freeRecipes }: { header: ReactNode; freeRecipes: number | null }) {
  const [shown, setShown] = useState(0);
  const [look, setLook] = useState(0);
  const { text, setText, busy, error, result, run, reset } = useTryRecipe();
  const box = useRef<HTMLTextAreaElement>(null);
  const done = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (result) done.current?.focus(); }, [result]);

  const ground = result ? LOOKS[look].ground : STAGE[shown].ground;

  return (
    <div className="transition-colors duration-700" style={{ backgroundColor: ground }}>
      {header}
      <section className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-12 px-6 pb-16 pt-8 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:pb-24 lg:pt-12">
        <div className="lg:sticky lg:top-10 lg:pt-6">
          {result ? (
            <>
              <h2 ref={done} tabIndex={-1} className="font-display text-4xl font-extrabold leading-[1.08] outline-none sm:text-5xl">There it is</h2>
              <p className="font-body mt-4 text-lg leading-relaxed">Read, sorted and set. Now give it a look of its own.</p>
              <div className="mt-6 grid grid-cols-5 gap-2" role="group" aria-label="Look">
                {LOOKS.map(({ name, style }, i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={i === look}
                    onClick={() => setLook(i)}
                    className={`cursor-pointer rounded-lg pb-1.5 pt-2 text-center transition-shadow ${i === look ? "ring-3 ring-ink" : "ring-1 ring-ink/20 hover:ring-ink/50"}`}
                    style={{ background: style.bg, color: style.accent }}
                  >
                    <span aria-hidden className="block text-2xl font-bold leading-tight" style={{ fontFamily: style.display }}>Aa</span>
                    <span className="block text-[11px] font-medium text-ink">{name}</span>
                  </button>
                ))}
              </div>
              <Link
                href="/login?next=/recipes"
                onClick={() => stashPending({ ...result, style: LOOKS[look].style })}
                className="mt-7 block rounded-full bg-ink px-8 py-4 text-center font-semibold text-paper-raised transition-colors hover:bg-accent-ink"
              >
                Keep this recipe, free
              </Link>
              <p className="mt-3 text-[15px]">Sign in, and it is waiting in your book just like this.</p>
              <button type="button" onClick={reset} className="mt-4 cursor-pointer font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">Try another recipe</button>
            </>
          ) : (
            <>
              <h1 className="font-display text-[2.6rem] font-extrabold leading-[1.04] tracking-[-0.015em] text-balance sm:text-6xl">Your recipes, beautifully kept</h1>
              <p className="font-body mt-5 text-lg leading-relaxed">Paste one from a message, an email or a website. It comes back as a page worth keeping.</p>
              <form
                id="paste"
                className="mt-6 scroll-mt-24 rounded-2xl bg-paper-raised p-2 shadow-raise focus-within:ring-3 focus-within:ring-ink"
                onSubmit={(e) => { e.preventDefault(); if (text.trim().length < 20) box.current?.focus(); void run(); }}
              >
                <label htmlFor="paste-recipe" className="sr-only">Your recipe</label>
                <textarea
                  ref={box}
                  id="paste-recipe"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={5}
                  maxLength={20000}
                  placeholder="Paste a recipe here, as messy as it is"
                  aria-describedby={error ? "paste-error" : undefined}
                  className="font-body block w-full resize-none bg-transparent px-3 pb-1 pt-2.5 text-base leading-relaxed outline-none placeholder:text-ink-muted"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => { setText(EXAMPLE); box.current?.focus(); }} className="cursor-pointer px-3 py-2 text-[15px] font-medium text-ink-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">
                    Use an example
                  </button>
                  <button type="submit" aria-disabled={busy} className="grow cursor-pointer rounded-xl bg-ink px-6 py-3 font-semibold text-paper-raised transition-colors hover:bg-accent-ink aria-disabled:cursor-wait sm:grow-0">
                    {busy ? "Reading it…" : "Make it a page"}
                  </button>
                </div>
              </form>
              {error && <p id="paste-error" role="alert" className="mt-3 rounded-lg bg-paper-raised px-4 py-2.5 text-[15px] font-medium text-danger">{error}</p>}
              <p className="mt-4 text-[15px]">
                No account needed to try.{freeRecipes != null && ` Keep ${freeRecipes} recipes for free.`}
              </p>
              <div className="mt-8 flex gap-3" role="group" aria-label="Recipes to look at">
                {STAGE.map(({ recipe, picture }, i) => (
                  <button
                    key={recipe.id}
                    type="button"
                    aria-label={recipe.title}
                    aria-pressed={i === shown}
                    onClick={() => setShown(i)}
                    className={`h-16 w-16 cursor-pointer overflow-hidden rounded-full bg-white transition ${i === shown ? "ring-3 ring-ink" : "ring-1 ring-ink/20 hover:ring-ink/60"}`}
                  >
                    <Image src={picture} alt="" sizes="64px" className="h-full w-full scale-110 object-cover" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className={busy ? "motion-safe:animate-pulse" : ""} aria-busy={busy}>
          {result ? (
            <div className="overflow-hidden rounded-lg shadow-raise">
              <RecipeView
                recipe={{ id: "preview", ...result, createdAt: new Date(), updatedAt: new Date() }}
                style={LOOKS[look].style}
              />
            </div>
          ) : (
            <CookbookPage key={shown} item={STAGE[shown]} />
          )}
        </div>
      </section>
    </div>
  );
}
