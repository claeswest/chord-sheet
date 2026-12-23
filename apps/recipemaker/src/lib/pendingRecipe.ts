// Where a recipe waits while someone signs in.
//
// localStorage with a day to live. It was sessionStorage, which belongs to one
// tab, and the sign-in link in an email opens another: whoever signed in that
// way arrived to an empty book. A day because that is how long the link works.
// After that it is gone — a recipe that quietly reappears weeks later, in a
// browser its author has forgotten using, is a surprise rather than a feature.
//
// Deliberately not a guest storage layer. Recipes are saved in one place, the
// database, and this is a corridor to it rather than a second home.

import type { CanvasStyle } from "./canvasStyle";
import type { ImportedRecipe } from "./recipeImport";

/** With the look it was given on the start page, if it was given one. */
export type PendingRecipe = ImportedRecipe & { style?: CanvasStyle };

const KEY = "rbm_pending_recipe";
const DAY = 24 * 60 * 60 * 1000;

export function stashPending(imported: PendingRecipe): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), recipe: imported }));
  } catch {
    // Private mode, or a full store. Losing the handover is survivable; the
    // person still ends up signed in, just with an empty library.
  }
}

/** As stored, for useSyncExternalStore, which needs the same value each time. */
export function pendingSnapshot(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parsePending(raw: string | null): PendingRecipe | null {
  if (!raw) return null;
  try {
    const { at, recipe } = JSON.parse(raw) as { at: number; recipe: PendingRecipe };
    return Date.now() - at < DAY && recipe?.title ? recipe : null;
  } catch {
    return null;
  }
}

export function readPending(): PendingRecipe | null {
  const pending = parsePending(pendingSnapshot());
  if (!pending) clearPending();
  return pending;
}

export function clearPending(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
