import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import AppHeader from "@/components/chrome/AppHeader";
import Stage from "@/components/marketing/Stage";
import { LANDING_PAGES } from "@/data/landingPages";
import { STAGE } from "@/data/stageRecipes";
import { PLANS, formatPrice, getRecipeLimit } from "@/lib/plans";
import recipeCard from "@/images/recipe-card.jpg";
import recipeTin from "@/images/recipe-tin.jpg";

// Start page.
//
// It shows a recipe rather than describing one, and lets the visitor put their
// own in its place before anything is asked of them. Everything below the
// stage answers a question someone has once they have seen that it works.

export const metadata: Metadata = {
  title: "RecipeBookMaker — your recipes, beautifully kept",
  description:
    "Write or paste a recipe and get a clean, styled recipe page you'd actually want to keep. Organise them into your own recipe book.",
};

const HEADING = "font-display text-3xl font-extrabold leading-[1.1] tracking-[-0.01em] text-balance sm:text-[2.75rem]";
const PROSE = "font-body text-lg leading-relaxed text-ink-muted";
const BUTTON = "inline-block rounded-full px-7 py-3.5 font-semibold transition-colors";

const free = getRecipeLimit("free");

export default function LandingPage() {
  return (
    <>
      <Stage header={<AppHeader seamless />} freeRecipes={free} />

      {/* Where they live now. The page above is the after; this is the before. */}
      <section className="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-10 px-6 py-20 sm:py-28 lg:grid-cols-2">
        <Image src={recipeCard} alt="A handwritten recipe card on a kitchen table" placeholder="blur" sizes="(min-width: 1024px) 38rem, 95vw" className="w-full rounded-2xl" />
        <div>
          <h2 className={HEADING}>Bring them in from wherever they are</h2>
          <dl className="mt-8 space-y-6">
            {[
              ["The handwritten ones", "Take a photo of the card. The writing is read, and the quantities line up."],
              ["The ones on the web", "Paste the link. You get the recipe, without the life story above it."],
              ["The ones in your messages", "Paste the text, typos and all. It is sorted into ingredients and steps."],
              ["The ones in your head", "Write them down in an editor made for recipes and nothing else."],
            ].map(([title, body]) => (
              <div key={title}>
                <dt className="font-display text-xl font-bold">{title}</dt>
                <dd className={`${PROSE} mt-1`}>{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-paper-sunken">
        <div className="mx-auto max-w-7xl px-6 py-20 sm:py-28">
          <h2 className={`${HEADING} max-w-2xl`}>A book where every recipe looks like itself</h2>
          <p className={`${PROSE} mt-4 max-w-2xl`}>
            A Sunday ragù and a midsummer cake shouldn&apos;t look alike. The AI reads the recipe and picks
            colours and type to suit it, and can draw the picture too. Sort them into collections
            and the book takes shape.
          </p>
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {STAGE.map(({ recipe, style, picture, ground }) => (
              <li key={recipe.id} className="flex flex-col rounded-2xl px-4 pb-6 pt-3 text-center sm:px-6" style={{ background: ground }}>
                <Image src={picture} alt="" sizes="(min-width: 1024px) 18rem, 45vw" className="aspect-square w-full mix-blend-multiply" />
                <span className="mt-2 text-xl font-bold leading-tight text-balance sm:text-2xl" style={{ fontFamily: style.display, color: style.ink }}>{recipe.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20 sm:py-28">
        <h2 className={`${HEADING} max-w-xl`}>Made for the kitchen, not the feed</h2>
        <div className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-3">
          {[
            ["Cook from it", "Large type, numbered steps and quantities you can find with flour on your hands."],
            ["Print it", "It prints as a proper page, in its own colours, or saves as a PDF."],
            ["Pass it on", "Send a link to one recipe. Whoever gets it needs no account."],
          ].map(([title, body]) => (
            <div key={title} className="border-t-2 border-ink pt-4">
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <p className={`${PROSE} mt-2`}>{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 grid overflow-hidden rounded-2xl border border-rule sm:grid-cols-2">
          <div className="bg-paper-raised p-8 sm:p-10">
            <h2 className="font-display text-2xl font-extrabold">Free</h2>
            <p className={`${PROSE} mt-3`}>{free} recipes, all the ways of bringing them in, and a look for each. No card needed.</p>
            <Link href="/login" className={`${BUTTON} mt-6 border border-ink/25 hover:border-ink`}>Create a free account</Link>
          </div>
          <div className="bg-ink p-8 text-paper-raised sm:p-10">
            <h2 className="font-display text-2xl font-extrabold">{formatPrice(PLANS.yearly.price)} a year, or {formatPrice(PLANS.monthly.price)} a month</h2>
            <p className="font-body mt-3 text-lg leading-relaxed text-paper-raised/85">As many recipes as you like, pictures drawn for them, links to share and clean prints. Try it free for 7 days.</p>
            <Link href="/pricing" className={`${BUTTON} mt-6 bg-paper-raised text-ink hover:bg-paper-sunken`}>See what&apos;s included</Link>
          </div>
        </div>
      </section>

      {/* The tin is the argument. Everyone who has one knows what happens to it
          eventually. */}
      <section className="relative isolate overflow-hidden bg-[#1d1510] text-paper-raised">
        <Image src={recipeTin} alt="An old tin box full of worn, handwritten recipe cards" placeholder="blur" sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover object-right" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-[#1d1510] via-[#1d1510]/85 to-[#1d1510]/20" />
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-36">
          <h2 className={`${HEADING} max-w-lg sm:text-5xl`}>Start with the one you&apos;d be sorry to lose</h2>
          <p className="font-body mt-5 max-w-md text-lg leading-relaxed text-paper-raised/90">Paper fades and tins get left behind in a move. It takes a minute to keep the first one.</p>
          <a href="#paste" className={`${BUTTON} mt-8 bg-paper-raised text-ink hover:bg-paper-sunken`}>Paste a recipe</a>
        </div>
      </section>

      <footer>
        <div className="mx-auto max-w-7xl px-6 py-10">
          {/* The search pages, linked from the one page that gets crawled
              first. Reachable only from the sitemap, they are five orphans;
              linked, they are a site. */}
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {LANDING_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={`/${p.slug}`} className="text-ink-muted hover:text-ink">{p.h1}</Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6 text-sm text-ink-muted">
            <span>Recipe<span className="text-accent">Book</span>Maker</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
