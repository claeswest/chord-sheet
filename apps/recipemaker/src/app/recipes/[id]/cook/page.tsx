import { redirect } from "next/navigation";

// The finished recipe lived here until it became what a recipe opens to.
// Kept for bookmarks.
export default async function CookPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/recipes/${(await params).id}`);
}
