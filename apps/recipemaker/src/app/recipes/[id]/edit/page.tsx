import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import AppHeader from "@/components/chrome/AppHeader";
import { auth } from "@/lib/auth";
import { getRecipe } from "@/lib/recipeDb";
import { prisma } from "@/lib/prisma";
import { PLANS, planFromUser, type Plan } from "@/lib/plans";
import { parseStyle } from "@/lib/canvasStyle";
import { contentFromJson, isEmptyContent } from "@/types/recipe";
import RecipeEditor, { type EditorRecipe } from "@/components/editor/RecipeEditor";
import CollectionPicker from "@/components/recipe/CollectionPicker";
import { listCollections, collectionIdsForRecipe } from "@/lib/categoryDb";

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const recipe = await getRecipe(session.user.id, id);
  if (!recipe) notFound();

  const content = contentFromJson(recipe.content);

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  const canDraw = PLANS[planFromUser(user ?? { plan: "free" }) as Plan].features.aiImages === true;
  const collections = await listCollections(session.user.id);
  const inCollections = await collectionIdsForRecipe(session.user.id, recipe.id);

  const editable: EditorRecipe = {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    servings: recipe.servings,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    source: recipe.source,
    content,
  };

  return (
    <>
      <AppHeader />
      <div className="mx-auto flex max-w-3xl items-center gap-4 px-6 pt-6">
        <Link href="/recipes" className="text-sm text-ink-muted hover:text-ink">
          ← Your recipes
        </Link>
        {!isEmptyContent(content) && (
          <Link href={`/recipes/${recipe.id}`} className="ml-auto text-sm font-semibold text-accent hover:underline">
            Show the recipe →
          </Link>
        )}
      </div>
      <div className="mx-auto max-w-3xl px-6">
        <CollectionPicker
          recipeId={recipe.id}
          collections={collections}
          initialIds={inCollections}
        />
      </div>
      <RecipeEditor recipe={editable} canDraw={canDraw} style={parseStyle(recipe.style)} />
    </>
  );
}
