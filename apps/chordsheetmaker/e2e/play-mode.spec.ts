// Play mode, on the demo song: it scrolls, the key can be moved for the
// evening, chords can be hidden, and what needs an account says so.

import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const FIRST_LYRIC = "Walking down the road at night";

/** The demo song, in play mode, not yet playing. It is written in A minor. */
async function openDemoInPlayMode(page: Page) {
  await page.goto("/editor/new?start=demo");
  await page.getByRole("banner").getByRole("button", { name: /^Play/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Demo Song" })).toBeVisible();
}

/** How far the song has scrolled, in pixels. */
function scrolled(page: Page): Promise<number> {
  return page.getByRole("heading", { level: 1, name: "Demo Song" }).evaluate((heading) => {
    let el = heading.parentElement;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    if (!el) throw new Error("the song is not inside anything that scrolls");
    return el.scrollTop;
  });
}

/**
 * Every place a chord of that name is on screen. On screen, because the page
 * also holds a hidden copy of the song laid out for print, which these tests
 * are not about.
 */
const chordNamed = (page: Page, name: string) => page.getByText(name, { exact: true }).filter({ visible: true });

test("Play scrolls the song and Space pauses it", async ({ page }) => {
  await openDemoInPlayMode(page);
  expect(await scrolled(page)).toBe(0);

  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => scrolled(page), { timeout: 10_000 }).toBeGreaterThan(0);

  // The controls fade while a song plays, so pause the way a player would.
  await page.keyboard.press("Space");
  const stoppedAt = await scrolled(page);
  await page.waitForTimeout(800);
  expect(await scrolled(page)).toBe(stoppedAt);
});

test("the key moves a semitone at a time and goes back to the song's own", async ({ page }) => {
  await openDemoInPlayMode(page);
  await expect(page.getByRole("button", { name: "Key of Am, as written" })).toBeDisabled();
  await expect(chordNamed(page, "Am").first()).toBeVisible();

  await page.getByRole("button", { name: "Transpose up a semitone" }).click();
  const back = page.getByRole("button", { name: /^Key of Bbm, 1 semitone up/ });
  await expect(back).toBeVisible();
  await expect(chordNamed(page, "Bbm").first()).toBeVisible();
  await expect(chordNamed(page, "Am")).toHaveCount(0);

  await back.click();
  await expect(page.getByRole("button", { name: "Key of Am, as written" })).toBeDisabled();
  await expect(chordNamed(page, "Am").first()).toBeVisible();
});

test("Hide chords leaves the words and brings the chords back", async ({ page }) => {
  await openDemoInPlayMode(page);
  await expect(chordNamed(page, "Am").first()).toBeVisible();

  await page.getByRole("button", { name: /^Hide chords/ }).click();
  await expect(chordNamed(page, "Am")).toHaveCount(0);
  await expect(page.getByText(FIRST_LYRIC).filter({ visible: true })).toHaveCount(1);

  await page.getByRole("button", { name: /^Show chords/ }).click();
  await expect(chordNamed(page, "Am").first()).toBeVisible();
});

test("PDF and Share ask a visitor to make a free account", async ({ page }) => {
  await openDemoInPlayMode(page);
  const signUp = page.getByRole("link", { name: /Create a free account/ });

  await page.getByRole("button", { name: /^PDF/ }).click();
  await expect(page.getByRole("heading", { name: "Export this chart as a PDF" })).toBeVisible();
  await expect(signUp).toHaveAttribute("href", "/login");
  await page.getByRole("button", { name: "Maybe later" }).click();
  await expect(signUp).toHaveCount(0);

  await page.getByRole("button", { name: /^Share/ }).click();
  await expect(page.getByRole("heading", { name: "Share this chart with your band" })).toBeVisible();
  await expect(signUp).toHaveAttribute("href", "/login");
});

test("Edit leaves play mode for the editor", async ({ page }) => {
  await openDemoInPlayMode(page);
  await page.getByRole("button", { name: /^Edit/ }).click();
  await expect(page.getByRole("textbox", { name: "Song title" })).toHaveValue("Demo Song");
});

test("a capo shows the shapes to play, and stays out of the way until asked for", async ({ page }) => {
  await openDemoInPlayMode(page);
  const capoOnSheet = page.locator("p").filter({ hasText: /^Capo \d$/ }).filter({ visible: true });

  // Most players never use one: a pianist or a singer sees one quiet word
  // among the controls and nothing on the sheet.
  await expect(capoOnSheet).toHaveCount(0);
  await page.getByRole("button", { name: "Add a capo" }).click();
  await page.getByRole("button", { name: "Capo up a fret" }).click();

  // With a capo on the second fret, A minor is played as G minor and E minor
  // as D minor. (Em is the one to look for gone: "Am" is still on the Key control.)
  await expect(capoOnSheet).toHaveText("Capo 2");
  await expect(chordNamed(page, "Gm").first()).toBeVisible();
  await expect(chordNamed(page, "Em")).toHaveCount(0);
  // The song still sounds in its own key.
  await expect(page.getByRole("button", { name: "Key of Am, as written" })).toBeDisabled();

  await page.getByRole("button", { name: "Capo on fret 2. Take it off" }).click();
  await expect(chordNamed(page, "Em").first()).toBeVisible();
  await expect(chordNamed(page, "Gm")).toHaveCount(0);
  await expect(capoOnSheet).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add a capo" })).toBeVisible();
});

// ── The sheet and its controls ──────────────────────────────────────────────

const LONG_LINE = "Every road I ever walked upon has led me back to where you are tonight";

/** Two songs of a visitor's own, long enough to scroll, opened from the library. */
async function openTheFirstOfTwo(page: Page) {
  await page.goto("/songs");
  await page.evaluate((long) => {
    const song = (id: string, title: string) => ({
      id, title, artist: "The Test Band", updatedAt: new Date().toISOString(), semitones: 0,
      lines: Array.from({ length: 8 }, (_, v) => [
        { id: `${id}s${v}`, type: "section", label: `Verse ${v + 1}` },
        { id: `${id}a${v}`, type: "lyric", text: `${long} ${v + 1}`, chords: [{ id: `${id}c${v}`, chord: "Bm", position: 0 }, { id: `${id}d${v}`, chord: "Asus4", position: 63 }] },
        { id: `${id}b${v}`, type: "lyric", text: `A short line ${v + 1}`, chords: [{ id: `${id}e${v}`, chord: "G", position: 2 }] },
      ]).flat(),
    });
    for (const s of [song("one", "First Song"), song("two", "Second Song")]) localStorage.setItem(`chordsheet_songs_${s.id}`, JSON.stringify(s));
    localStorage.setItem("chordsheet_index", JSON.stringify(["one", "two"]));
  }, LONG_LINE);
  await page.reload();
  await page.getByRole("link", { name: "First Song", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "First Song" })).toBeVisible();
}

const shortLine = (page: Page) => page.getByText("A short line 1", { exact: true }).filter({ visible: true });
const lyricSize = (page: Page) => shortLine(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
/** How far down the page a line of the song is. */
const placeOf = async (page: Page) => (await shortLine(page).boundingBox())!.y;
/** Whether the bar of controls can be seen: it fades rather than going away. */
const barOpacity = (page: Page) =>
  page.getByRole("slider", { name: "Scroll speed" }).evaluate((el) => {
    let shown = 1;
    for (let at: Element | null = el; at; at = at.parentElement) shown *= Number(getComputedStyle(at).opacity);
    return shown;
  });

test("the controls leave while a song plays, and a press on the sheet pauses it", async ({ page }) => {
  await openTheFirstOfTwo(page);
  await page.mouse.move(400, 300);
  await page.keyboard.press("Space");
  await expect(page.getByText("3", { exact: true })).toBeVisible(); // the count-in
  await expect.poll(() => barOpacity(page), { timeout: 12_000 }).toBeLessThan(0.05);

  await page.mouse.move(420, 320, { steps: 4 });
  await expect.poll(() => barOpacity(page)).toBeGreaterThan(0.95);

  await shortLine(page).click();
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  // Paused, they stay.
  await page.waitForTimeout(2600);
  expect(await barOpacity(page)).toBeGreaterThan(0.95);
});

test("a page turner turns the page, and at the end of a song goes on to the next", async ({ page }) => {
  await openTheFirstOfTwo(page);
  const start = await placeOf(page);
  await page.keyboard.press("PageDown");
  await expect.poll(() => placeOf(page)).toBeLessThan(start - 300);
  await page.keyboard.press("PageUp");
  await expect.poll(() => placeOf(page)).toBe(start);

  await expect(async () => {
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("heading", { level: 1, name: "Second Song" })).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 20_000 });
});

test("the speed says how long the song takes, and a time can be written instead", async ({ page }) => {
  await openTheFirstOfTwo(page);
  const time = page.getByRole("textbox", { name: "Song duration in minutes and seconds" });
  const speed = page.getByRole("slider", { name: "Scroll speed" });
  const seconds = async () => {
    const [m, s] = ((await time.getAttribute("placeholder")) ?? "").split(":").map(Number);
    return m * 60 + s;
  };
  // Untouched, it goes at about the pace of a song.
  expect(await seconds()).toBeGreaterThan(150);
  expect(await seconds()).toBeLessThan(290);

  const before = await seconds();
  await page.keyboard.press("ArrowRight");
  await expect.poll(seconds).toBeLessThan(before);

  await time.fill("1:00");
  const quick = Number(await speed.inputValue());
  await time.fill("9:00");
  expect(Number(await speed.inputValue())).toBeLessThan(quick);
});

test("larger text stays at the same place in the song", async ({ page }) => {
  await openTheFirstOfTwo(page);
  const verse = page.getByText("Verse 5", { exact: true }).filter({ visible: true });
  const y = async () => (await verse.boundingBox())!.y;
  await verse.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.mouse.move(300, 300, { steps: 3 });
  const before = await lyricSize(page);
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await expect.poll(() => lyricSize(page)).toBeGreaterThan(before * 1.15);
  expect(await y()).toBeGreaterThan(0);
  expect(await y()).toBeLessThan(page.viewportSize()!.height);
});

test("the text is larger on a larger screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openTheFirstOfTwo(page);
  const small = await lyricSize(page);
  await page.setViewportSize({ width: 1900, height: 1000 });
  await expect.poll(() => lyricSize(page)).toBeGreaterThan(small * 1.25);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("a long line breaks instead of shrinking the song, and the size is remembered", async ({ page }) => {
    await openTheFirstOfTwo(page);
    const size = await lyricSize(page);
    expect(size).toBeGreaterThanOrEqual(13.9);
    await expect(page.getByText(`${LONG_LINE} 1`, { exact: true }).filter({ visible: true })).toHaveCount(0);
    // Its last chord went with its word to the next row.
    await expect(page.getByText(/are tonight 1$/).filter({ visible: true })).toBeVisible();

    // What changes the sheet is behind one button here.
    await expect(page.getByRole("button", { name: "Larger text" })).toBeHidden();
    await page.getByRole("button", { name: "Text, key and chords" }).tap();
    await page.getByRole("button", { name: "Larger text" }).tap();
    await page.getByRole("button", { name: "Larger text" }).tap();
    await expect.poll(() => lyricSize(page)).toBeGreaterThan(size * 1.15);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    // A tap on the sheet closes the settings; it does not start the song.
    await shortLine(page).tap({ position: { x: 5, y: 5 } });
    await expect(page.getByRole("button", { name: "Larger text" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();

    await page.reload();
    await expect.poll(() => lyricSize(page)).toBeGreaterThan(size * 1.15);
  });

  test("a tap starts the song and a tap pauses it", async ({ page }) => {
    await openTheFirstOfTwo(page);
    const start = await placeOf(page);
    await shortLine(page).tap();
    await expect.poll(() => placeOf(page), { timeout: 12_000 }).toBeLessThan(start - 5);
    await page.touchscreen.tap(200, 400);
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  });
});
