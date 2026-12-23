// A visitor without an account: the start page leads to the demo, a song can
// be written and saved in the browser, and the library keeps it. This is the
// path most people take, and none of it needs the server to remember anything.

import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const TITLE = "Kitchen Table Waltz";
const LYRIC = "Flour on the floor and the radio low";

/** Writes a one-line song from scratch and saves it. Ends in the editor. */
async function writeAndSaveSong(page: Page) {
  await page.goto("/editor/new");
  await page.getByRole("dialog", { name: "New chord sheet" }).getByRole("button", { name: /Write it yourself/ }).click();
  await page.getByRole("textbox", { name: "Song title" }).fill(TITLE);
  await page.getByRole("textbox", { name: "Type lyrics here…" }).fill(LYRIC);
  await page.getByRole("button", { name: "Save" }).click();
  // A saved song has an address of its own.
  await expect(page).toHaveURL(/\/editor\/new\?song=/);
}

test("the start page's button opens the demo song in the editor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try it free" }).first().click();

  await expect(page).toHaveURL(/\/editor\/new\?start=demo/);
  await expect(page.getByRole("textbox", { name: "Song title" })).toHaveValue("Demo Song");
  await expect(page.getByText("This is a demo song.")).toBeVisible();
  // It arrives with its chords in place.
  await expect(page.getByRole("button", { name: "Remove chord" }).first()).toBeVisible();
});

test("a new song starts by asking how, with every way in on offer", async ({ page }) => {
  await page.goto("/editor/new");
  const dialog = page.getByRole("dialog", { name: "New chord sheet" });
  // The first way is a field to type a title in, and that is where typing starts.
  await expect(dialog.getByRole("textbox", { name: "Song title and artist" })).toBeFocused();
  for (const way of [/Snap a photo/, /Paste your chords/, /Write it yourself/, /Start from a template/, /Open a demo song/]) {
    await expect(dialog.getByRole("button", { name: way })).toBeVisible();
  }
});

test("a title typed on the start screen is searched for at once", async ({ page }) => {
  // The AI is paid per request, so this test answers for it. A request that
  // got past these two would reach the guard and fail the test.
  const asked: string[] = [];
  const found = { title: "Paper Lanterns", artist: "The Tests", text: "Verse 1\n[Am]Paper   lanterns   [G]on  the   water" };
  await page.route("**/api/ai/search", (route) => {
    asked.push(route.request().postDataJSON().query);
    return route.fulfill({ json: found });
  });
  await page.route("**/api/ai/parse", (route) => route.fulfill({ json: found }));

  await page.goto("/editor/new");
  const search = page.getByRole("textbox", { name: "Song title and artist" });
  await search.fill("paper lanterns");
  await search.press("Enter");

  // No second dialog to type it in again: the song is found and shown.
  await expect(page.getByText("Chords found")).toBeVisible();

  // The wrong song is not a dead end: back to the field, the title still in it.
  await page.getByRole("button", { name: "Search again" }).click();
  const again = page.getByRole("textbox", { name: "Artist and song" });
  await expect(again).toHaveValue("paper lanterns");
  await again.press("Enter");

  await page.getByRole("button", { name: /Import$/ }).click();
  await expect(page.getByRole("textbox", { name: "Song title" })).toHaveValue("Paper Lanterns");
  // The AI stretched the words to make room for the chords, as it does. They arrive closed up.
  await expect(page.locator("[data-lyric-input]").first()).toHaveValue("Paper lanterns on the water");
  expect(asked).toEqual(["paper lanterns", "paper lanterns"]);
});

test("a title typed on the start page is searched for in the editor, once", async ({ page }) => {
  // As above, the test answers in the AI's place.
  const asked: string[] = [];
  const found = { title: "Paper Lanterns", artist: "The Tests", text: "Verse 1\n[Am]Paper lanterns [G]on the water" };
  await page.route("**/api/ai/search", (route) => {
    asked.push(route.request().postDataJSON().query);
    return route.fulfill({ json: found });
  });
  await page.route("**/api/ai/parse", (route) => route.fulfill({ json: found }));

  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Song title and artist" }).first();
  await field.fill("paper lanterns");
  await field.press("Enter");
  await expect(page.getByText("Chords found")).toBeVisible();
  // What was looked for stays out of the address…
  expect(page.url()).not.toContain("lanterns");
  // …and a reload does not pay for the same search again.
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Artist and song" })).toHaveValue("");
  expect(asked).toEqual(["paper lanterns"]);
});

test("the start page's photo link opens the photo import", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "snap a photo" }).click();
  await expect(page.getByText("Click to upload, drag & drop, or paste")).toBeVisible();
});

test("a song pasted on the start screen is taken as a song, not as a title", async ({ page }) => {
  const read: string[] = [];
  await page.route("**/api/ai/parse", (route) => {
    read.push(route.request().postDataJSON().text);
    return route.fulfill({ json: { title: "Paper Lanterns", artist: "The Tests", text: "Verse 1\n[Am]Paper lanterns [G]on the water" } });
  });
  await page.goto("/editor/new");
  const paste = (text: string) => page.getByRole("textbox", { name: "Song title and artist" }).evaluate((field, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", value);
    return field.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  }, text);

  // A title is left to the field it was pasted in.
  expect(await paste("Paper Lanterns")).toBe(true);
  await expect(page.getByRole("dialog", { name: "New chord sheet" })).toBeVisible();

  await paste("Am        G\nPaper lanterns on the water");
  await expect(page.getByText("Chords found")).toBeVisible();
  expect(read).toEqual(["Am        G\nPaper lanterns on the water"]);
});

test("a photo dropped on the start screen is ready to be read", async ({ page }) => {
  await page.goto("/editor/new");
  await page.getByRole("dialog", { name: "New chord sheet" }).evaluate((screen) => {
    const dataTransfer = new DataTransfer();
    const dot = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
    dataTransfer.items.add(new File([dot], "chart.png", { type: "image/png" }));
    screen.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }));
  });
  await expect(page.getByRole("img", { name: "Chord sheet" })).toBeVisible();
});

test("closing an import leads back to the other ways to start", async ({ page }) => {
  await page.goto("/editor/new");
  const start = page.getByRole("dialog", { name: "New chord sheet" });
  await start.getByRole("button", { name: /Paste your chords/ }).click();
  await expect(start).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(start).toBeVisible();
  await expect(page).toHaveURL(/\/editor\/new$/);
});

test("a template lays out the parts of the song", async ({ page }) => {
  await page.goto("/editor/new");
  const start = page.getByRole("dialog", { name: "New chord sheet" });
  await start.getByRole("button", { name: /Start from a template/ }).click();
  // Escape goes one step back, not all the way out.
  await page.keyboard.press("Escape");
  await start.getByRole("button", { name: /Start from a template/ }).click();
  await start.getByRole("button", { name: /12-Bar Blues/ }).click();
  await expect(start).toHaveCount(0);
  await expect(page.getByText("Solo", { exact: true }).first()).toBeVisible();
});

test("Escape leaves the start screen for the library", async ({ page }) => {
  await page.goto("/editor/new");
  await expect(page.getByRole("dialog", { name: "New chord sheet" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/songs$/);
});

test("a chord picked in the palette is placed on a lyric line", async ({ page }) => {
  await page.goto("/editor/new");
  await page.getByRole("dialog", { name: "New chord sheet" }).getByRole("button", { name: /Write it yourself/ }).click();
  const line = page.getByRole("textbox", { name: "Type lyrics here…" });
  await line.fill(LYRIC);
  await expect(page.getByRole("button", { name: "Remove chord" })).toHaveCount(0);

  await page.getByRole("complementary").getByRole("button", { name: "G", exact: true }).click();
  // Chords go in the strip above the words, which says what a click will do.
  await page.getByTitle('Click to place "G"').click();

  await expect(page.getByRole("button", { name: "Remove chord" })).toHaveCount(1);
});

/** The editor with one line of words and the chord panel beside it. */
async function openPanel(page: Page) {
  await page.goto("/editor/new");
  await page.getByRole("dialog", { name: "New chord sheet" }).getByRole("button", { name: /Write it yourself/ }).click();
  await page.getByRole("textbox", { name: "Type lyrics here…" }).fill(LYRIC);
  return page.getByRole("complementary");
}

test("a slash chord is built from a root and a bass note", async ({ page }) => {
  const panel = await openPanel(page);
  // What can be made of a root waits until there is one.
  await expect(panel.getByRole("button", { name: "m7", exact: true })).toHaveCount(0);
  await panel.getByRole("button", { name: "Root D", exact: true }).click();
  await panel.getByRole("button", { name: /^Add a bass note/ }).click();
  const bass = panel.getByRole("button", { name: "Bass F#", exact: true });
  await bass.click();
  await expect(bass).toHaveAttribute("aria-pressed", "true");
  await expect(panel.getByText("D major over F♯")).toBeVisible();
  await expect(panel.getByRole("img", { name: "D/F# on guitar: 2 0 0 2 3 2" })).toBeVisible();

  await page.getByTitle('Click to place "D/F#"').click();
  await expect(page.getByRole("button", { name: "Remove chord" })).toHaveCount(1);
  // Once placed it is one of the song's chords, a click away from the next line.
  const chip = panel.getByRole("button", { name: "D/F#", exact: true });
  await expect(chip).toBeVisible();

  // Choosing it there shows it in the builder too, ready to be changed.
  await panel.getByRole("button", { name: "Clear" }).click();
  await expect(bass).toHaveCount(0);
  await chip.click();
  await expect(bass).toHaveAttribute("aria-pressed", "true");
});

test("a sharp is one press on the piano, and can be a flat instead", async ({ page }) => {
  const panel = await openPanel(page);
  await panel.getByRole("button", { name: "Root G#", exact: true }).click();
  await panel.getByRole("button", { name: "m", exact: true }).click();
  await expect(page.getByTitle('Click to place "G#m"')).toBeVisible();
  await expect(panel.getByText("G♯ minor")).toBeVisible();

  await panel.getByRole("button", { name: "Flats" }).click();
  await expect(page.getByTitle('Click to place "Abm"')).toBeVisible();
  // The same key again lets go of it.
  await panel.getByRole("button", { name: "Root Ab", exact: true }).click();
  await expect(panel.getByText("Pick a chord")).toBeVisible();
});

test("a chord can be typed as it comes, and anything else is placed as it is", async ({ page }) => {
  const panel = await openPanel(page);
  const field = panel.getByRole("textbox", { name: "Type a chord" });
  await field.fill("f#m7");
  await expect(panel.getByRole("button", { name: "Hear F#m7" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "m7", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Another chord in the hand is not what was typed any more.
  await panel.getByRole("button", { name: "Em", exact: true }).click();
  await expect(field).toHaveValue("");

  await field.fill("N.C.");
  await field.press("Enter");
  await page.getByTitle('Click to place "N.C."').click();
  await expect(page.getByRole("button", { name: "Remove chord" })).toHaveCount(1);
});

test("the panel offers the chords of the song's key, and follows it when it is transposed", async ({ page }) => {
  await page.goto("/editor/new?start=demo");
  const panel = page.getByRole("complementary");
  const chord = (name: string) => panel.getByRole("button", { name, exact: true });
  // The demo is in A minor and has every chord of it but the seventh that leads home.
  await expect(panel.getByText("Also at home in A minor")).toBeVisible();
  await expect(chord("E7")).toBeVisible();
  await expect(chord("Am")).toBeVisible();

  await page.getByRole("button", { name: "+", exact: true }).first().click();
  await expect(panel.getByText("Also at home in B♭ minor")).toBeVisible();
  await expect(chord("Bbm")).toBeVisible();
  await expect(chord("Am")).toHaveCount(0);
});

test("a background picture that was replaced can be brought back", async ({ page }) => {
  // The smallest picture there is: one pixel.
  const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  await page.goto("/editor/new?start=demo");
  await page.getByRole("button", { name: "Background", exact: true }).click();
  const current = page.getByAltText("The song's background picture");
  await expect(current).toHaveAttribute("src", "/demo-background.jpg");

  await page.getByRole("button", { name: "Upload image" }).click();
  await page.locator("#bg-upload-input").setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: pixel });
  await expect(current).toHaveAttribute("src", /^data:image\//);

  // The demo's picture was replaced, not lost.
  await page.getByRole("button", { name: "Bring back earlier picture 1" }).click();
  await expect(current).toHaveAttribute("src", "/demo-background.jpg");
  // And the uploaded one is now the earlier picture.
  await expect(page.getByRole("button", { name: /^Bring back earlier picture/ })).toHaveCount(1);
});

test("a style preset changes the song's look and is marked as the one in use", async ({ page }) => {
  await page.goto("/editor/new?start=demo");
  await page.getByRole("button", { name: "Text", exact: true }).click();
  const preset = (name: string) => page.getByRole("button", { name, exact: true });

  // Six of them, each named after a kind of song.
  for (const name of ["Pop", "Rock", "Folk", "Country", "Jazz", "Blues"]) await expect(preset(name)).toBeVisible();

  await expect(preset("Pop")).toHaveAttribute("aria-pressed", "false");
  await preset("Pop").click();
  await expect(preset("Pop")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("textbox", { name: "Song title" })).toHaveCSS("font-family", /Poppins/);

  // Picking another moves the mark with it.
  await preset("Blues").click();
  await expect(preset("Blues")).toHaveAttribute("aria-pressed", "true");
  await expect(preset("Pop")).toHaveAttribute("aria-pressed", "false");
});

test("closing the page right after an edit saves the song and does not warn", async ({ page }) => {
  await page.goto("/editor/new");
  await page.getByRole("dialog", { name: "New chord sheet" }).getByRole("button", { name: /Write it yourself/ }).click();
  await page.getByRole("textbox", { name: "Song title" }).fill(TITLE);
  await page.getByRole("textbox", { name: "Type lyrics here…" }).fill(LYRIC);

  // What the browser asks the page as it closes, inside the second before the
  // song would have saved itself. A visitor's song goes into the browser's own
  // storage, which is done at once, so there is nothing to warn about.
  const warned = await page.evaluate(() => {
    const closing = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(closing);
    return closing.defaultPrevented;
  });
  expect(warned).toBe(false);

  await page.goto("/songs");
  await expect(page.getByRole("link", { name: TITLE, exact: true })).toBeVisible();
});

test("play mode remembers how long a song should take", async ({ page }) => {
  await writeAndSaveSong(page);
  await page.goto("/songs");
  await page.getByRole("link", { name: TITLE, exact: true }).click();
  await expect(page).toHaveURL(/\/view\?song=/);

  const duration = page.getByRole("textbox", { name: "Song duration in minutes and seconds" });
  await duration.fill("3:45");
  await page.reload();
  await expect(duration).toHaveValue("3:45");

  // Half a time is not kept in place of a whole one.
  await duration.fill("3:4");
  await page.reload();
  await expect(duration).toHaveValue("3:45");

  // Nor is 0:00, which is written like a time and is not one.
  await duration.fill("0:00");
  await expect(duration).toHaveAttribute("aria-invalid", "true");
  await page.reload();
  await expect(duration).toHaveValue("3:45");
});

test("play mode remembers the capo a song is played with", async ({ page }) => {
  await writeAndSaveSong(page);
  await page.goto("/songs");
  await page.getByRole("link", { name: TITLE, exact: true }).click();
  await expect(page).toHaveURL(/\/view\?song=/);

  await page.getByRole("button", { name: "Add a capo" }).click();
  await page.getByRole("button", { name: "Capo up a fret" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Capo on fret 2. Take it off" })).toBeVisible();
});

test("saving as a visitor offers a free account to keep the song", async ({ page }) => {
  await writeAndSaveSong(page);
  await expect(page.getByRole("link", { name: /Keep my songs/ })).toHaveAttribute("href", /^\/login\?/);
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByRole("link", { name: /Keep my songs/ })).toHaveCount(0);
  // Declining leaves the song where it was.
  await expect(page.getByRole("textbox", { name: "Song title" })).toHaveValue(TITLE);
});

test("a saved song is in the library, and still there after a reload", async ({ page }) => {
  await writeAndSaveSong(page);

  await page.goto("/songs");
  const song = page.getByRole("link", { name: TITLE, exact: true });
  await expect(song).toBeVisible();

  await page.reload();
  await expect(song).toBeVisible();
});

test("a saved song opens for editing with its words intact", async ({ page }) => {
  await writeAndSaveSong(page);

  await page.goto("/songs");
  await page.getByRole("link", { name: "Edit", exact: true }).click();

  await expect(page.getByRole("textbox", { name: "Song title" })).toHaveValue(TITLE);
  await expect(page.getByRole("textbox", { name: "Type lyrics here…" })).toHaveValue(LYRIC);
});

test("a saved song opens in play mode from the library", async ({ page }) => {
  await writeAndSaveSong(page);

  await page.goto("/songs");
  await page.getByRole("link", { name: TITLE, exact: true }).click();

  await expect(page).toHaveURL(/\/view\?song=/);
  await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
  // Visible, because the page also holds a hidden copy laid out for print.
  await expect(page.getByText(LYRIC).filter({ visible: true })).toHaveCount(1);
});

test("the library shows songs as cards or a list, and remembers which", async ({ page }) => {
  await writeAndSaveSong(page);
  await page.goto("/songs");
  // A card is the top of the sheet: the words are on it.
  await expect(page.getByText(LYRIC)).toBeVisible();
  await expect(page.getByText("Your songs are saved in this browser only")).toBeVisible();

  await page.getByRole("button", { name: "List", exact: true }).click();
  await expect(page.getByText(LYRIC)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "List", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: TITLE, exact: true }).click();
  await expect(page).toHaveURL(/\/view\?song=/);
});

test("an empty library is a place to start from", async ({ page }) => {
  await page.goto("/songs");
  await expect(page.getByRole("heading", { level: 1, name: "What do you want to play first?" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Song title and artist" })).toBeVisible();
  for (const way of ["snap a photo", "paste your chords", "write it yourself", "open a demo song"]) {
    await expect(page.getByRole("link", { name: way })).toBeVisible();
  }
});

test("deleting a song asks first, and then it is gone for good", async ({ page }) => {
  await writeAndSaveSong(page);
  await page.goto("/songs");
  const song = page.getByRole("link", { name: TITLE, exact: true });

  const more = page.getByRole("button", { name: `More for ${TITLE}` });

  // Cancel keeps it.
  await more.click();
  await page.getByRole("menuitem", { name: "Delete song" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete song?" });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(song).toBeVisible();

  await more.click();
  await page.getByRole("menuitem", { name: "Delete song" }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(song).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { name: "What do you want to play first?" })).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a song in the library can be edited and deleted, in both views", async ({ page }) => {
    await writeAndSaveSong(page);
    await page.goto("/songs");
    await expect(page.getByRole("link", { name: "Edit", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "List", exact: true }).click();
    // No room for it on the row, so it is in the row's menu.
    await page.getByRole("button", { name: `More for ${TITLE}` }).click();
    await expect(page.getByRole("menuitem", { name: "Delete song" })).toBeVisible();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await expect(page.getByRole("textbox", { name: "Song title" })).toHaveValue(TITLE);
  });

  test("the bigger-screen tip gives way to the offer to style the song", async ({ page }) => {
    await page.goto("/editor/new");
    await page.getByRole("dialog", { name: "New chord sheet" }).getByRole("button", { name: /Write it yourself/ }).click();
    const tip = page.getByText("editing is easiest on a bigger screen");
    const offer = page.getByRole("status").filter({ hasText: "Give this song a look" });

    // An empty song: the tip has the space to itself.
    await expect(tip).toBeVisible();
    await expect(offer).toHaveCount(0);

    // Four lines of words bring the offer, and there is room for one strip, not two.
    await page.getByRole("textbox", { name: "Type lyrics here…" }).fill("One for the money");
    for (const line of ["Two for the show", "Three to get ready", "Four to go"]) {
      await page.keyboard.press("Enter");
      await page.keyboard.type(line);
    }
    await expect(offer).toBeVisible();
    await expect(tip).toHaveCount(0);
  });
});
