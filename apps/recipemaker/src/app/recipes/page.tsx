import Link from "next/link";
import AppHeader from "@/components/chrome/AppHeader";
import { auth } from "@/lib/auth";
import { listRecipes } from "@/lib/recipeDb";
import { planFromUser, getRecipeLimit, type Plan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import NewRecipeButton from "@/components/library/NewRecipeButton";
import ImportRecipe from "@/components/library/ImportRecipe";
import CollectionBar from "@/components/library/CollectionBar";
import ClaimPending from "@/components/library/ClaimPending";
import RecipeSearch from "@/components/library/RecipeSearch";
import RecipeCard from "@/components/library/RecipeCard";
import { listCollections } from "@/lib/categoryDb";
import { STAGE } from "@/data/stageRecipes";
import Image from "next/image";

export const metadata = { title: "Your recipes" };

export default async function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string; q?: string }>;
}) {
  const { collection, q = "" } = await searchParams;
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <>
      <AppHeader />
      <main className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-extrabold">Your recipe book</h1>
        <p className="font-body text-recipe mt-3 text-ink-muted">
          Sign in to see the recipes you&apos;ve saved.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper-raised"
        >
          Sign in
        </Link>
      </main>
      </>
    );
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  const plan = planFromUser(user ?? { plan: "free" }) as Plan;
  const limit = getRecipeLimit(plan);
  const collections = await listCollections(session.user.id);
  // The count and the limit are the whole book, not the filtered view — "3 of
  // 10" has to mean the same thing on every shelf.
  const recipes = await listRecipes(session.user.id, collection, q);
  // Named apart from the per-card `total` minutes inside the map below.
  const bookTotal =
    collection || q ? (await listRecipes(session.user.id)).length : recipes.length;
  const atLimit = limit !== null && bookTotal >= limit;

  // The first visit: one thing to do, and what comes of it beside it.
  if (bookTotal === 0) {
    return (
      <>
        <AppHeader />
        <main className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-6 py-12 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] text-balance sm:text-5xl">Your recipe book starts here</h1>
            <p className="font-body mb-8 mt-4 text-lg leading-relaxed text-ink-muted">
              Begin with the one you cook most, or the one you&apos;d be sorry to lose.
            </p>
            <ClaimPending />
            <ImportRecipe />
            <div className="mt-5 flex items-center gap-4">
              <NewRecipeButton />
            </div>
          </div>
          <div className="hidden rounded-3xl p-6 lg:block" style={{ background: STAGE[0].ground }}>
            <Image src={STAGE[0].picture} alt="" sizes="28rem" className="w-full mix-blend-multiply" />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Your recipe book</h1>
            <p className="mt-1.5 text-[15px] text-ink-muted">
              {limit !== null
                ? `${bookTotal} of ${limit} free recipes`
                : `${bookTotal} recipe${bookTotal === 1 ? "" : "s"}`}
            </p>
          </div>
          <NewRecipeButton disabled={atLimit} />
        </div>

        {/* Saves whatever someone read on the landing page before signing in.
            Renders nothing when there's nothing waiting. */}
        <div className="mt-6">
          <ClaimPending />
          <ImportRecipe disabled={atLimit} startCollapsed />
        </div>

        {atLimit && (
          <p className="mt-4 rounded-xl bg-accent-soft px-5 py-4 text-[15px] text-accent-ink">
            You&apos;ve filled all {limit} free slots.{" "}
            <Link href="/pricing" className="font-semibold underline">Upgrading</Link>{" "}
            lifts the limit, draws pictures for your recipes, removes the printed footer credit and unlocks sharing.
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <CollectionBar collections={collections} activeId={collection} />
          <RecipeSearch q={q} collection={collection} />
        </div>

        {recipes.length === 0 ? (
          <p className="font-body mt-14 text-center text-lg text-ink-muted">
            {q
              ? collection
                ? `Nothing matching “${q}” in this collection.`
                : `Nothing matching “${q}”.`
              : "Nothing in this collection yet. Open a recipe, choose Edit, and tick it."}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {recipes.map((r) => (
              <li key={r.id}><RecipeCard recipe={r} /></li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
