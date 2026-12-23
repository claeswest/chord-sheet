// The four recipes on the start page.
//
// Each picture and each style is what the app's own AI made of the recipe
// (heroPrompt and STYLE_PROMPT, one run each, 23 Dec 2026), so the page shows
// what the product does. `ground` is the exception: the colour behind the page
// was chosen by hand, and nothing on the site credits the AI with it. The
// ragù's pasta and the cake's layers were changed to match what was drawn.

import type { StaticImageData } from "next/image";
import type { CanvasStyle } from "@/lib/canvasStyle";
import { BOTANICAL, FONT_STACKS, NORDIC } from "@/lib/canvasStyle";
import type { Recipe } from "@/types/recipe";
import { BUNS, PANCAKES, RAGU, STRAWBERRY_CAKE } from "@/data/sampleRecipes";
import buns from "@/images/stage/saffransbullar.jpg";
import cake from "@/images/stage/strawberry-cake.jpg";
import pancakes from "@/images/stage/pannkakor.jpg";
import ragu from "@/images/stage/ragu.jpg";

export interface StageRecipe {
  recipe: Recipe;
  style: CanvasStyle;
  picture: StaticImageData;
  alt: string;
  ground: string;
}

export const STAGE: StageRecipe[] = [
  {
    recipe: STRAWBERRY_CAKE, picture: cake, ground: "#f8d5d3",
    alt: "Drawing of a layered cake with cream and strawberries on a stand",
    style: { bg: "#fcf6f2", ink: "#2b2224", muted: "#6e555b", accent: "#a82e3e", qty: "#7a2835", rule: "#eadbd7", display: FONT_STACKS.fraunces, body: FONT_STACKS.lora },
  },
  {
    recipe: PANCAKES, picture: pancakes, ground: "#f7e2a9",
    alt: "Drawing of a stack of thin pancakes with melting butter",
    style: { bg: "#faf5ec", ink: "#2d241e", muted: "#6b5c52", accent: "#8c2d33", qty: "#783e1f", rule: "#e6ddce", display: FONT_STACKS.caveat, body: FONT_STACKS.lora },
  },
  {
    recipe: RAGU, picture: ragu, ground: "#eecdb0",
    alt: "Drawing of a plate of rigatoni with a dark meat sauce",
    style: { bg: "#f7f3ec", ink: "#2d201c", muted: "#705950", accent: "#942e20", qty: "#783325", rule: "#e4d9cc", display: FONT_STACKS.fraunces, body: FONT_STACKS.lora },
  },
  {
    recipe: BUNS, picture: buns, ground: "#f6cf7f",
    alt: "Drawing of saffron buns piled on a stand",
    style: { bg: "#fbf6ee", ink: "#291e17", muted: "#6e5849", accent: "#a04705", qty: "#834015", rule: "#e8dfd0", display: FONT_STACKS.fraunces, body: FONT_STACKS.lora },
  },
];

/** The looks a visitor can put on their own recipe before having an account. */
export const LOOKS: { name: string; style: CanvasStyle; ground: string }[] = [
  { name: "Summer", style: STAGE[0].style, ground: STAGE[0].ground },
  { name: "Handwritten", style: STAGE[1].style, ground: STAGE[1].ground },
  { name: "Saffron", style: STAGE[3].style, ground: STAGE[3].ground },
  { name: "Botanical", style: BOTANICAL, ground: "#d3e0c8" },
  { name: "Nordic", style: NORDIC, ground: "#d9e2e7" },
];
