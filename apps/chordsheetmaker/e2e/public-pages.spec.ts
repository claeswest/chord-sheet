// The pages anyone can open without an account: each one answers, shows its
// heading and does not crash. Cheap, and it is what catches a page broken by a
// change somewhere else entirely.

import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { PLANS } from "../src/lib/plans";
import { LANDING_PAGES } from "../src/data/landingPages";
import { EXAMPLE_SOURCES } from "../src/data/exampleSources";

// One keyword page and one example song stand in for the rest: they are all
// made by the same code from a list, and the list is where these come from, so
// renaming one does not break the test.
const keywordPage = LANDING_PAGES[0];
const example = EXAMPLE_SOURCES[0];

const PAGES = [
  { path: "/", heading: "Turn any song into a stunning chord chart" },
  { path: "/pricing", heading: "Plans & pricing" },
  { path: "/login", heading: "Sign in" },
  { path: "/terms", heading: "Terms of Service" },
  { path: "/privacy", heading: "Privacy" },
  { path: `/${keywordPage.slug}`, heading: null },
  { path: `/examples/${example.slug}`, heading: example.title },
];

for (const { path, heading } of PAGES) {
  test(`${path} opens`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    if (heading) await expect(h1).toHaveText(heading);
    else await expect(h1).not.toBeEmpty();
  });
}

test("an address that does not exist gets the 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page-at-all");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page hit a wrong note");
});

test("pages that need an account send a visitor away instead of failing", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/admin");
  await expect(page).toHaveURL((url) => url.pathname === "/");
});

test("an example song can be played and offers to make your own", async ({ page }) => {
  await page.goto(`/examples/${example.slug}`);
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Make your own/ })).toHaveAttribute("href", "/editor/new?start=demo");
  // The site's own examples are for playing: no export, no share link.
  await expect(page.getByRole("button", { name: /^PDF/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Share/ })).toHaveCount(0);
});

// ── The player at the top of the start page: every control on it is real ──────

const sheetOffset = (page: Page) =>
  page.locator(".lp-sheet-inner").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);

test("the start page's player scrolls, and stops when paused", async ({ page }) => {
  await page.goto("/");
  await expect.poll(() => sheetOffset(page), { timeout: 15_000 }).toBeLessThan(-3);

  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const stopped = await sheetOffset(page);
  await page.waitForTimeout(700);
  expect(await sheetOffset(page)).toBe(stopped);
});

test("someone who has asked for less motion starts the start page's player themselves", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await page.waitForTimeout(3500);
  expect(await sheetOffset(page)).toBe(0);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => sheetOffset(page)).toBeLessThan(-3);
});

test("the start page's player changes key, hides chords and changes song", async ({ page }) => {
  await page.goto("/");
  const player = page.locator(".lp-player");
  const key = player.getByRole("group", { name: "Key" });
  await expect(key.locator("output")).toHaveText("G");
  await expect(player.getByText("Em", { exact: true }).first()).toBeVisible();

  await key.getByRole("button", { name: "Up a semitone" }).click();
  await key.getByRole("button", { name: "Up a semitone" }).click();
  await expect(key.locator("output")).toHaveText("A");
  await expect(player.getByText("F#m", { exact: true }).first()).toBeAttached();
  await expect(player.getByText("Em", { exact: true })).toHaveCount(0);

  await player.getByRole("button", { name: "Chords" }).click();
  await expect(player.getByText("F#m", { exact: true })).toHaveCount(0);
  await expect(player.getByText("Grandad kept a boat he never sailed")).toBeAttached();

  // Another song: its own words, its own key, and the scene in its colours.
  await page.getByRole("button", { name: "Midnight Signal" }).click();
  await expect(key.locator("output")).toHaveText("Am");
  await expect(player.getByText("City hums a low electric tune")).toBeAttached();
  await expect(page.locator(".lp-stage")).toHaveCSS("background-color", "rgb(11, 14, 23)");
});

test("the band's three pages each change on their own", async ({ page }) => {
  await page.goto("/");
  const guitar = page.getByRole("listitem").filter({ hasText: "The guitarist" });
  const piano = page.getByRole("listitem").filter({ hasText: "The pianist" });
  // Sounding in B♭, played as G with a capo on the third fret.
  await expect(piano.getByText("Bb", { exact: true }).first()).toBeVisible();
  await expect(guitar.getByText("G", { exact: true }).first()).toBeVisible();

  await guitar.getByRole("button", { name: "Capo down a fret" }).click();
  await expect(guitar.locator("output")).toHaveText("Capo 2");
  await expect(guitar.getByText("G", { exact: true })).toHaveCount(0);
  await expect(piano.locator("output")).toHaveText("Key Bb");
});

test("the price says the whole sum, yearly and monthly, and leads to that plan", async ({ page }) => {
  await page.goto("/");
  const pricing = page.locator("#pricing");
  const trial = pricing.getByRole("link", { name: "Try Pro free for 7 days" });
  await expect(pricing).toContainText(`then $${PLANS.yearly.price} once a year`);
  await expect(trial).toHaveAttribute("href", /plan=yearly$/);
  await pricing.getByRole("button", { name: "Monthly" }).click();
  await expect(pricing).toContainText(`then $${PLANS.monthly.price} every month`);
  await expect(trial).toHaveAttribute("href", /plan=monthly$/);
});

// The keyword pages still carry the smaller demo.
test("the scrolling sheet on a keyword page can be paused and started again", async ({ page }) => {
  await page.goto(`/${keywordPage.slug}`);
  const sheet = page.locator(".hero-scroll");
  await page.getByRole("button", { name: "Pause the demo" }).click();
  await expect(sheet).toHaveCSS("animation-play-state", "paused");
  await page.getByRole("button", { name: "Play the demo" }).click();
  await expect(sheet).toHaveCSS("animation-play-state", "running");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("nothing on the start page is wider than the screen", async ({ page }) => {
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      const tooWide = await page.evaluate(() =>
        [...document.querySelectorAll(".lp main *, .lp-pitch *, .lp-player-side *, .lp-header *")]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`));
      expect(tooWide, `at ${width}px`).toEqual([]);
    }
  });

  test("the back-to-top button waits until there is somewhere to go back from", async ({ page }) => {
    await page.goto("/");
    const toTop = page.getByRole("button", { name: "Scroll to top" });

    // A little way down it used to appear at once, on top of the text.
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" }));
    await expect(toTop).toHaveCSS("opacity", "0");

    await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 3, behavior: "instant" }));
    await expect(toTop).toHaveCSS("opacity", "1");
  });
});
