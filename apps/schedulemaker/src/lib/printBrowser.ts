import type { Textile } from "@/lib/textile";
import { existsSync } from "node:fs";
import type { Browser, Page } from "puppeteer-core";
import type { SheetState } from "@/lib/sheetState";

// The browser on the server that prints a sheet: the PDF (api/pdf) and the
// poster's print file (api/poster/file). Moved here from api/pdf on 17 Dec
// 2026, when the poster became the second thing to need it. What it does and
// why is unchanged — see that route's notes.

/** Where an installed browser is, for running this on a laptop. */
const LOCAL_BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

// Wide enough for the widest sheet (A3 landscape, 1587 px) to lay out without
// the window having a say. The sheet is sized in millimetres either way.
export const VIEWPORT = { width: 1700, height: 1300, deviceScaleFactor: 1 };

export async function launch(): Promise<Browser> {
  const { default: puppeteer } = await import("puppeteer-core");

  // On Vercel (which runs on Lambda) there is no browser installed, so one
  // comes along in the package: @sparticuz/chromium, unpacked to /tmp when
  // first asked for. Anywhere else, the browser that is already there.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const { default: chromium } = await import("@sparticuz/chromium");
    // No WebGL: a timetable has none, and it is one thing less to start.
    chromium.setGraphicsMode = false;
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      executablePath: await chromium.executablePath(),
      headless: "shell",
      defaultViewport: VIEWPORT,
    });
  }

  const local = LOCAL_BROWSERS.find((p) => p && existsSync(p));
  if (!local) throw new Error("no browser found; set CHROME_PATH to a Chrome or Edge executable");
  return puppeteer.launch({ executablePath: local, headless: true, defaultViewport: VIEWPORT });
}

/**
 * The address of this app, as the request reached it — and only if it is one
 * of ours.
 *
 * The server's browser is sent to `<origin>/print`. Taking the origin from
 * the request is what makes that the same deployment the person is using; the
 * check is what stops a request with an invented Host from sending our
 * browser, with somebody's schedule in it, anywhere else.
 */
export function ownOrigin(reqUrl: string): string | null {
  const host = new URL(reqUrl).host;
  const ours = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    "fixaschemat.se",
    "www.fixaschemat.se",
  ].filter(Boolean);
  if (ours.includes(host)) return `https://${host}`;
  if (!process.env.VERCEL && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`;
  return null;
}

/**
 * Open /print with a schedule in it and wait until it has laid itself out.
 * `step` is told what is happening, for the error line if something fails.
 */
export async function openSheet(
  browser: Browser,
  origin: string,
  state: SheetState,
  timeout: () => number,
  step: (what: string) => void,
  opts: { textile?: Textile; media?: "print" | "screen"; viewport?: { width: number; height: number; deviceScaleFactor: number } } = {},
): Promise<Page> {
  const page = await browser.newPage();
  if (opts.viewport) await page.setViewport(opts.viewport);
  if (opts.media) await page.emulateMediaType(opts.media);

  // The page needs this app's own files and nothing else. A schedule is
  // text and cannot ask for anything — this is for the day that stops
  // being true without anyone noticing.
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    const u = r.url();
    if (u.startsWith(`${origin}/`) || u.startsWith("data:") || u.startsWith("blob:")) r.continue();
    else r.abort();
  });

  // Handed over before any of the page's own code runs. See /print.
  await page.evaluateOnNewDocument((s, textile) => {
    (window as unknown as { __TEXTILE__?: string }).__TEXTILE__ = textile;
    (window as unknown as { __SHEET_STATE__: unknown }).__SHEET_STATE__ = s;
  }, state, opts.textile);

  step("opening the print page");
  const res = await page.goto(`${origin}/print`, { waitUntil: "domcontentloaded", timeout: timeout() });
  if (!res || !res.ok()) throw new Error(`the print page answered ${res?.status() ?? "nothing"}`);

  step("waiting for the sheet to lay itself out");
  await page.waitForFunction(() => document.documentElement.dataset.ready === "1", { timeout: timeout() });
  return page;
}

/** Close the browser, waiting no more than three seconds for it. */
export async function closeBrowser(browser: Browser | null): Promise<void> {
  if (!browser) return;
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3_000))]).catch(() => {});
}
