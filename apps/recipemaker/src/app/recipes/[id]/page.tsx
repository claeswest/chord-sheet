import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import AppHeader from "@/components/chrome/AppHeader";
import { auth } from "@/lib/auth";
import { getRecipe } from "@/lib/recipeDb";
import { prisma } from "@/lib/prisma";
import { PLANS, planFromUser, type Plan } from "@/lib/plans";
import { groundOf, parseStyle } from "@/lib/canvasStyle";
import { contentFromJson, isEmptyContent, type Recipe } from "@/types/recipe";
import KeepAwake from "@/components/recipe/KeepAwake";
import RecipeView from "@/components/recipe/RecipeView";
import PrintButton from "@/components/recipe/PrintButton";
import StylePicker from "@/components/recipe/StylePicker";
import ShareButton from "@/components/recipe/ShareButton";
import { findShareForRecipe } from "@/lib/shareDb";

// The recipe, finished: what opens when you pick one in your book. It lies on
// a surface mixed from its own colours, with what you can do with it above.
// Writing in it is a page of its own (./edit). Also the print
// target — @media print in globals.css hides everything but the article.

export const metadata: Metadata = { title: "Recipe" };

export default async function RecipePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ imported?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const row = await getRecipe(session.user.id, id);
  if (!row) notFound();

  const content = contentFromJson(row.content);
  // Nothing to look at yet, so straight to where it gets written.
  if (isEmptyContent(content)) redirect(`/recipes/${id}/edit`);
  const { imported } = await searchParams;

  const recipe: Recipe = {
    id: row.id,
    title: row.title,
    description: row.description,
    servings: row.servings,
    prepMinutes: row.prepMinutes,
    cookMinutes: row.cookMinutes,
    source: row.source,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    content,
  };

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  const plan = planFromUser(user ?? { plan: "free" }) as Plan;
  const clean = PLANS[plan].features.pdfExport === true;
  const existingShare = await findShareForRecipe(session.user.id, recipe.id);

  const style = parseStyle(row.style);
  const action = "rounded-full border border-ink/25 px-5 py-2.5 text-sm font-semibold transition-colors hover:border-ink";

  return (
    <div className="recipe-ground min-h-screen" style={{ background: groundOf(style) }}>
      <KeepAwake />
      <AppHeader seamless />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-4 sm:px-6">
        <div className="no-print mb-5 flex flex-wrap items-center gap-2.5">
          <Link href="/recipes" className="mr-auto w-full py-1 sm:w-auto sm:py-2 text-sm font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
            ← Your recipes
          </Link>
          <span className="order-last sm:order-none">
            <ShareButton
              recipeId={recipe.id}
              existingToken={existingShare?.id ?? null}
              canShare={PLANS[plan].features.sharing === true}
            />
          </span>
          <PrintButton className={`${action} cursor-pointer`} />
          <Link href={`/recipes/${recipe.id}/edit`} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-paper-raised transition-colors hover:bg-accent-ink">
            Edit
          </Link>
        </div>

        {imported && (
          <p className="no-print mb-5 rounded-xl bg-paper-raised px-5 py-3.5 text-[15px]" role="status">
            It&apos;s in your book. Give the amounts a quick look against the original;{" "}
            <Link href={`/recipes/${recipe.id}/edit`} className="font-semibold underline underline-offset-4">Edit</Link> if something came out wrong.
          </p>
        )}

        <div className="overflow-hidden rounded-lg shadow-raise print:rounded-none print:shadow-none">
          {/* No picture controls here on purpose. This is the reading surface —
              the same reason it has no input boxes. Pictures are content, so
              they're made in the editor. */}
          <RecipeView recipe={recipe} style={style} watermark={!clean} />
        </div>

        <div className="no-print mt-8">
          <StylePicker recipeId={recipe.id} current={style} />
        </div>

        {!clean && (
          <p className="no-print mt-6 text-sm">
            Printed copies carry a small recipebookmaker.com credit at the foot.{" "}
            <Link href="/pricing" className="font-semibold underline underline-offset-4">Upgrade</Link>{" "}
            to print clean.
          </p>
        )}
      </main>
    </div>
  );
}
