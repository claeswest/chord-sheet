# Project status — pick-up notes

*Last updated: 19 November 2026*

Read this first when starting work on a new machine or in a fresh session. It
covers what the code can't tell you: what was learned, what was decided and why,
and what's worth doing next.

> **This repository is public.** Never commit customer names, email addresses,
> revenue figures or `.env`. Live numbers belong in `/admin`, not in git.

---

## Where things stand

ChordSheetMaker is live at [chordsheetmaker.ai](https://chordsheetmaker.ai),
built and run by one person. There are paying subscribers and a Google Ads
campaign bringing a steady trickle of signups — **current figures are in
`/admin`** (dashboard, users, activity).

The product does what it promises: get a chord chart, make it beautiful,
transpose it, play it hands-free, share or print it. **The constraint is no
longer features — it's retention and conversion.**

RecipeBookMaker is live at [recipebookmaker.com](https://recipebookmaker.com)
and is no longer a sketch. As of 21 August 2026 it has: Stripe checkout and
billing on its own products and prices, a customer portal, subscription
webhooks, admin notifications on new and departing subscribers, a read-only
`/admin` (overview, people, activity) modelled on ChordSheetMaker's,
collections, AI import from text and photographs, a second-pass checker that
proposes quantity corrections, per-recipe AI styling and illustration, PDF and
print, share links, an automated trial-email sequence, a favicon and a social
card. Its own dev database, its own Neon project, its own Vercel project.

The two apps now share real code through `@clavos/core`: billing state,
admin notifications, the customer-email shell, unsubscribe tokens and the
build stamp. Auth, plans and the domain models remain deliberately separate —
see `packages/core/README.md` for what may be shared and why.

## What the data said (analysis, 27 July 2026)

Run against the activity log, which has recorded events since 5 July.

1. **Retention is the bottleneck.** Most signups never came back after their
   first day. Nobody on the free plan was anywhere near the 5-song limit, which
   means almost nobody was reaching the moment that triggers an upgrade. Fixing
   "why return tomorrow?" matters more than any new feature.
2. **Guests build, then vanish.** In the first days of anonymous logging, dozens
   of unique guests created or imported a song — far more than the signups in the
   same window. They're doing the work and leaving with it stuck in localStorage.
   This is the single biggest leak.
3. **The best features were invisible.** Only a couple of users had *ever* used
   AI styling or AI backgrounds, and categories were barely touched, despite
   both being differentiators. Not a demand problem — a discovery problem.
4. **Photo import is underused** relative to how well it demos, because it's
   buried as a tab rather than offered as a headline path.

## What the data said (analysis, 4 August 2026)

A week later, against the same activity log. Numbers are in `/admin`; what
matters is the shape.

1. **The 5-song free limit has never once been reached.** Nearly every free
   user sits at two songs or fewer. The free tier, the paywall copy and the
   strongest upgrade email are all built around a moment that has not happened
   to a single person. **This is the biggest misallocation in the product.**
2. **PDF export is the only paywall that converts** — and it converts badly.
   The one trial started in this period was opened ~2 minutes after signup, to
   get through the PDF gate, and cancelled 7 minutes later after two exports.
   People are buying their way past a wall before they have felt any value.
3. **Retention is unchanged** since the July analysis, after a month of
   shipping. Logins per week are a small fraction of accounts; almost all
   activity is still first-session.
4. **Marketing email is being sent by hand at scale** — the drip machinery
   works correctly (cooldown respected, no double-sends), but the founder is
   personally doing what a scheduler should.

## What the data said (analysis, 21 August 2026)

First look at GA4's own funnel rather than the activity log, for the 28 days to
19 August. It corrected two things this document had assumed.

1. **The landing page is not the leak.** Of the visitors in that window, 46%
   clicked "Try it free", 70% of those started the demo, and around half of
   *those* got as far as saving a song. That is a healthy top of funnel, and
   flatly contradicts the guess that people read the page and leave.
2. **The leak is the ask.** Roughly fifty people saved something. The banner
   reminder reached about forty of them. The one-time "keep your song" modal —
   the moment the code itself calls the strongest signup moment — reached
   **five**. Eleven accounts were created. See the fix below.
3. **Paid search produced one attributable signup out of eleven**, for a full
   month of budget, while paid traffic was roughly a third of all visits. An
   even split would have given three or four. The gap is the size attribution
   loss usually explains, so this is not yet proof the ads are bad — only proof
   they are unmeasured. The GA4 key-event switch under Watchpoints decides it.
4. **`page_view` was only ever sent on a full page load**, so GA4 saw one page
   per visit and every session looked like a single-page visit. Any earlier
   read of in-app behaviour from GA4 is worthless. Fixed 20 August; the clock
   starts there.

## What was built in response (August 2026)

- **The "keep your song" modal now fires when a guest presses Save, and when
  the tab is hidden** — the two moments where the loss is real. It previously
  waited three unbroken minutes of idling, which is why it reached a tenth of
  the people who had built something. It also now requires a named song with a
  line, or two lines without a name: the modal is a one-shot, and "not empty"
  let a single keystroke spend it forever.
- **RecipeBookMaker trial emails** — tips on day one or two, and a service
  message two days before the first charge. Daily Vercel cron behind
  `CRON_SECRET`, idempotent through the activity log, windows overlapping so a
  drifting cron can't skip anyone. See `src/lib/trialEmails.ts`.
- **Route-change `page_view`**, which also revived the mid-funnel Ads
  measurement that had silently read zero since the CTAs became `<Link>`s.
- **Try RecipeBookMaker without an account** — paste a recipe on the landing
  page, see it rendered, and only then be asked for anything. Deliberately not
  guest mode: nothing is stored, the parsed recipe sits in React state and
  moves to sessionStorage only when someone chooses to keep it. Logged at both
  ends (`tried_import` with no user, `claimed_try` after signing in), which is
  the first time that app has measured anyone without an account.
- **Five search pages for RecipeBookMaker**, each with the paste box high on
  the page, plus a sitemap and robots rules. Search Console verified and the
  sitemap read on 21 August 2026.

## What was built in response (July 2026)

- **Guest "keep your song" modal** — one-time, fires at the moment of pride
  (leaving play mode with an edited chart), never over the untouched demo.
- **"Make it stunning" callout + panel explainers** — surfaces that the AI
  *reads the song's lyrics* to choose colours, fonts and background.
- **Categories discovery tip** — appears at 3+ songs with no folders yet.
- **Share pages became a growth loop** — logged-out viewers get a
  "Make your own — free" CTA; bandmates are the warmest leads.
- **Admin email drip** — 7 templates with a suggested sequence, a 3-day
  cooldown, per-user send history, and signed one-click unsubscribe. The first
  three have sent themselves since 12 Nov 2026 — see Decisions.
- **Landing page overhaul** — proof moved above the fold, real screenshots of
  live share pages instead of CSS mock-ups, a real how-it-works section, honest
  secondary CTA, trust microcopy.
- **Activity log** — 15 event types incl. anonymous guests, throttled repeats
  that can be expanded in the admin feed, and song "origin" tracking (how each
  song was created).

## Decisions worth knowing

| Decision | Why |
| --- | --- |
| **This is a monorepo; the app lives in `apps/chordsheetmaker`** | Room for RecipeMaker and WorksheetMaker as separate products on shared infrastructure. Run npm commands from the root. Vercel's Root Directory must stay `apps/chordsheetmaker`. |
| **Each product gets its own database** (5 Aug 2026) | So any one product can be sold, handed over or deleted without untangling a shared `User` table. Accepted cost: no shared login, and Stripe/admin/email exist once per app. See [`packages/core/README.md`](../packages/core/README.md). |
| **Shared code takes the database client as an argument** | It's what lets `auth`, `billing` and `plans` be shared *code* despite separate databases. Nothing in `packages/core` may import a Prisma client. |
| **Every app has a dev database of its own** (5 Aug 2026) | Four in total: production and dev, per product. Local development no longer writes to production. Each dev database starts as a snapshot, so it drifts — recreate it when it gets too stale, and keep its auto-delete set to Never. |
| **Product 2 is RecipeBookMaker, at recipebookmaker.com** (5 Aug 2026) | Descriptive names are what make this family rank — the best-performing ad keywords for ChordSheetMaker were literally "chord chart maker". "CookbookMaker" was rejected: cookbookmaker.com is a funnel domain for Morris Press Cookbooks, an established US keepsake-cookbook printer, so the name was unwinnable in the default TLD. The workspace folder is still `apps/recipemaker`. |
| **Setlists & collections are free** | Organising is what makes someone come back and accumulate songs — it feeds the 5-song limit rather than competing with it. The API never gated it; the pricing table was the thing that was wrong. |
| **Guests are first-class** | The whole editor works with no account. The demo path *is* the funnel; asking for signup before value is what loses people. |
| **The first three drip emails send themselves; the rest stay manual** (12 Nov 2026) | Sending by hand meant, in practice, late or not at all. A daily cron (`/api/cron/drip`, 14:00 UTC) sends welcome tips, AI magic and photo rescue, a cooldown apart, to accounts under 30 days old — an older account getting "Welcome!" is worse than silence. It calls the same `sendMarketingEmail()` as the admin page, so opt-out, unsubscribe and the copy to the founder are identical, and a step sent by hand is never sent again by the job. Nothing goes automatically to someone who is cancelling. The upgrade pitch and the feedback ask are still a person's decision. Rules: `nextAutoTemplate()` in `marketingRules.ts`. |
| **The public pages are paper, ink and one colour** (13 Nov 2026) | It had the look every AI-built page had in spring 2026: purple gradients, glow, glass chips, emoji cards. Now warm paper, a serif for headings (Newsreader), mono labels, and one accent only where a chord would be (blue ink, `--color-chord`; it was indigo until 14 Nov, which on warm paper still read as purple) — the headline is set like a line on a chart, chords over the words (drawn by CSS from a `data-chord` attribute, so the heading stays a plain sentence to search engines and screen readers). **Content, order, CTA wording and the GA `from` labels are unchanged on purpose**: the August analysis said this page is not the leak, so only the surface moved. The generated hero photo is gone; the real scrolling chart carries the hero alone. **Done:** the start page, the eleven `[slug]` keyword pages, `/pricing`, and sign in / check your email / sign out, and the song library at `/songs` (14 Nov — colours and type only, every handler untouched; category colours kept, they are information). The editor and play mode have had a first pass (14 Nov): toolbar, banner strips, tools-panel tabs, start dialog, chord palette, and the purple in the viewer's floating controls. A second pass the same day did the style panel, the import dialog, the line and section controls, find & replace, the template picker, `/account`, `/terms`, the 404 and error pages and both social cards — so nothing user-facing wears the old look any more. The wordmark is now set in the serif (`Wordmark` in `kit.tsx`) instead of rounded Nunito. **Deliberately still indigo:** the default chord colour *inside songs* (`DEFAULT_STYLE`, the print styles) — that is users' content, not chrome — the category colours, and `/unsubscribe`. **Was listed as not done:** `/account`, `/terms`, the 404 and error pages, and the generated social card — all still indigo. The shared pieces live in `src/components/landing/` (`fonts.ts`, `kit.tsx`, `AuthShell.tsx`); tokens are `--color-paper`, `--color-ink`, `--color-rule`, `--color-chord` in `globals.css`. |
| **A key change in play mode is not saved** (14 Nov 2026) | Play mode has its own − Key + control: the singer needs it a tone down tonight. It is a shift for that play-through, on top of the key the song is saved in, and it carries into a PDF made from there so paper matches screen. Saving it would mean a viewer — or anyone with a share link — editing the song. The song's own key is still set in the editor. |
| **Touch devices get their controls shown, not hidden behind hover** (14 Nov 2026) | Rename, add-subcategory and delete in the sidebar, the ▲▼ reorder pill and the ⋯ menu on song rows are keyed on `pointer-coarse` / `pointer-fine`, not on screen width. Width was the wrong question: a large tablet is wide and cannot hover or drag. Deleting a category that holds songs or subcategories now asks first; an empty one still goes at once. |
| **The demo song arrives styled, and "Style it" is one button** (14 Nov 2026) | In the 30 days before, 71% of songs were made by guests and signed-in users generated no AI backgrounds at all: the feature sat on two tabs of a side panel and the demo everyone lands on was black type on white. The demo now wears what the AI made of its own lyrics — fonts and colours hard-coded in `DEMO_STYLE`, the picture bundled as `public/demo-background.jpg`, so showing it costs no AI call. The toolbar's **Style it** asks for text style and background together, reports in the banner strip, and can be undone. It works for guests; their picture lasts the session, which the strip says. A bundled picture is a site path rather than a data URL, and `encodeSong` and the guest save keep those (`isEmbeddedImage`). Importing over the demo resets the style, so nobody's own song inherits the demo's road at dawn. Measure with GA `style_it` and the activity log's `via: toolbar`. A second pass the same day: the offer strip is made **per song and to guests too** (closed songs in localStorage `lookOfferClosed`), and takes priority over the guest save reminder until it is settled; the type lands as soon as it is ready (a few seconds) with the picture following (about twenty); the result has **Try another**, and Undo always goes back to before any of it; **guests keep their picture** in localStorage when there is room (`saveSongWithPicture`, falling back to saving without it), restored by the editor and the view page; and the style panel offers the whole look from both tabs, with each tab's own AI button demoted to an outline. Where a run started is logged (`via`: toolbar, offer, panel, again). Still not done: logging what guests generate. |
| **The example songs are originals, kept in the repository** (14 Nov 2026) | The start page, the hero and the keyword pages showed real songs by real artists, with their lyrics, served from three rows in the production shares table. They are now three songs written for the site (`src/data/exampleSources.ts`), served statically at `/examples/<slug>`, so there are no third-party lyrics on the marketing pages and the examples are the same in dev and production. Each look is what the app's own AI routes returned (`exampleStyles.json`, pictures in `public/examples`); only the background style for each, and the colours and overlay of Half Past Blue (the AI's cream paper went grey over a dark picture), were chosen by hand, which is why the page copy claims the fonts and pictures for the AI and not the colours. The card and hero images are screenshots and go stale when the viewer's design changes: the recipe is in `ExamplesSection.tsx` and `HeroDemo.tsx`. The old share rows still exist in production and still open by URL; nothing links to them. A fourth song, Burning Gold, is kept off the cards (`listed: false`): it is the "after" of the photo-import section, and its text is exactly what `/api/ai/ocr` returned for the handwritten page beside it. |
| **The admin dashboard is built from the activity log, with no new tables** (15 Nov 2026) | It answers what it could not before: who needs attention (failed payments, trials ending, cancellations, free accounts at the song limit), whether the daily emails ran, a 30-day funnel, what visitors without an account do, what the AI is used for and roughly costs, and twelve weeks of trends (`src/lib/adminInsights.ts`). To make that possible three things are now logged that were not: every run of the daily email job (`job_run`, since Vercel's logs do not last), AI use by visitors as well as accounts, and every search, pasted-text clean-up and photo read (`ai_call`). Those two bookkeeping types are hidden from the activity feed unless picked. Known limits, stated on the page: a visitor is a browser id and is not linked to the account it later creates, so the funnel's steps are counted separately; visitor and import counts start on 15 Nov 2026; revenue has no history, so there is no revenue trend; and the AI cost is an estimate from the per-request prices in `adminInsightsShared.ts`, which need updating when the provider's prices or the models change. |
| **The free plan includes a taste of sharing and PDF export** (15 Nov 2026) | Two songs can be shared and one exported as a PDF on a free account (the numbers are in `plans.ts`). Nobody was buying features they had never been able to try, and a share link is the one feature that shows the product to other musicians: it opens with a "make your own" button. It is counted per song, not per use, from the activity log (`src/lib/allowance.ts`), starting 15 Nov 2026 so that old exports do not count; a free PDF carries a "Made with ChordSheetMaker.ai" line. Making a share link now needs an account and is checked on the server — before, the lock was only in the page and the endpoint was open to anyone. A PDF is generated in the browser, so its limit is only as strong as the page. **Watch:** whether free shares bring signups (share page → "Make your own"), and whether fewer people start a trial now that the taste is free. |
| **A setlist can be played through** (15 Nov 2026) | Play mode shows where the song sits in the list it was opened from, with previous and next (also N and B), and a large "next" button at the end of each song. The library hands play mode the list on screen through sessionStorage (`src/lib/playQueue.ts`), so it needs nothing from the server and works for visitors. It only knows the list when the song was opened from the library in that tab. |
| **A user's country is read from the activity log, not stored on the user** (16 Nov 2026) | Each thing a person does themselves is logged with the country their request came from (`x-vercel-ip-country`, read in `lib/activity.ts`); a user's country is the one on their latest such row (`lib/adminCountries.ts`). The address is never read or kept, only the two letters. Done this way because a column on `User` would have needed a schema change on the live database, and code that selects a column before it exists breaks every query on that table. Consequences: there is nothing before 16 Nov 2026, so existing users show a country only once they come back; events logged by someone else's request (Stripe's webhook, the daily job, an email sent from the admin) deliberately carry none; and the list cannot be sorted or filtered by country. The privacy page says so since 17 Nov 2026. |
| **There is a privacy page, and it describes the code** (17 Nov 2026) | `/privacy` says what is stored (account, songs, share copies, plan, the activity log with country, emails sent, error reports), why, which companies handle it (Vercel, Neon, Stripe, Resend, Google for AI and for measurement, the sign-in services), which cookies are set, how long things are kept and how to have an account deleted. Every line was checked against the code that day, so it goes stale when the code changes: the comment at the top of `src/app/privacy/page.tsx` lists what should send you back to it. The terms were tightened the same day: content *is* sent elsewhere (share links, the AI features), the trial sentence now says outright that the card is charged when the 7 days are up, and governing law has its own section with a line that consumer rights are untouched. Both pages share `components/landing/Legal.tsx`. **Not done, and the page says so where it matters:** there is no consent banner, so Google Analytics and the Ads tag load for every visitor (the page states this plainly instead of pretending otherwise; a banner would cost some of what Ads can measure, which is why it is a decision and not a chore); there is no delete-my-account button, deletion is by email; a share link is a separate copy that outlives the account; and the company's organisation number and postal address are not on the site. |
| **A failing unit test stops ChordSheetMaker's release** (17 Nov 2026) | Its build script is `vitest run && next build`, so on Vercel a failing test fails the build and the live version stays. Chosen over pull requests with required checks because it keeps pushing to `master` as the whole workflow. GitHub Actions (`.github/workflows/ci.yml`) builds, typechecks and tests all three apps on every push as well, but only reports: Vercel does not wait for it. There are few tests so far (`src/lib/transpose.test.ts`); the gate is only as good as what they cover. RecipeBookMaker and ScheduleMaker have none. |
| **Browser tests cover what a visitor can do, and nothing else yet** (18 Nov 2026) | ChordSheetMaker has Playwright tests in `apps/chordsheetmaker/e2e`: the public pages open, a song is written, saved, found in the library, edited, deleted, and played (scroll, key, hide chords, the sign-up prompt on PDF and Share). They run in GitHub Actions after the build and with `npm run e2e`. **They cannot touch anything real, by construction rather than by care:** the test server is started with no database and no keys (`playwright.config.ts`), and the browser is kept from every other site, from the activity log and from the routes that cost money, with a test failing if it tries (`e2e/fixtures.ts`). A crash also fails a test even when its assertions pass. That is why only the account-less path is covered — it is also the path most people take (71% of songs were made by guests in the month before 14 Nov). **Not covered:** anything signed in (the library's setlists, share links, making a PDF, the account page, the admin), the AI features and checkout. Signed-in tests need a database made for the run, for example a Neon branch; that is the next step, not a detail. Like the rest of the CI job they report and do not stop a release. |
| **A new song is no longer set in monospace, but its page is still white** (18 Nov 2026) | `DEFAULT_STYLE` in `src/lib/songStyle.ts` is a serif title (Lora), words in Inter and chords in the app’s blue. It was small monospace throughout, which read as a text file. Songs already saved keep the look they were saved with, because every song stores its own style, and the old look is no longer a preset (see the next row). **The page stays white on purpose:** a PDF prints its background, and the “Style it” offer takes a white page with no picture to mean nobody has styled the song yet (`looksUnstyled` in `SongEditor.tsx`). A warmer default page would need both of those rethought. |
| **The six style presets are kinds of song** (10 Dec 2026) | Pop, Rock, Folk, Country, Jazz and Blues, in `STYLE_PRESETS` in `src/lib/songStyle.ts`. They replaced Clean, Modern and Worship: a player knows what kind of song it is before knowing anything about fonts, and “Clean” and “Modern” said nothing about when to pick them. Which six is a judgement, not a measurement: nothing records which presets people choose. Between them there is one white page, two warm paper ones, a manuscript and two dark ones for a stage. The plain look is the default, which “Reset” returns to. A song styled with a removed preset keeps its look, since it stores its own style. |
| **A capo belongs to the player, not to the song** (12 Dec 2026) | Play mode has a capo: the chords on screen become the shapes to play with it on, the sheet and the PDF say “Capo 3”, and the song keeps its key. It is kept in the browser, song by song, like Speed, and is **not** saved with the song or sent with a share link. That is on purpose: the pianist and the singer reading the same chart have no use for it, so nobody but the guitarist who set it ever sees it, and until then it is one quiet word among the controls. The cost is that it does not follow a person from phone to tablet. The guitar page had promised a “capo tool” for months before there was one. |
| **Imported words lose their stretched gaps** (12 Dec 2026) | A sheet written for a typewriter face pads the words so the chords above have room (“Why   she   had  to   go”), and an AI asked for a song writes them that way too. `tidyLyricSpacing` in `src/lib/parseChordSheet.ts` closes those gaps on import and moves each chord with its word. **But a gap can also be music** (a pause, a note held while the chord changes), and spaces alone cannot say which they are, so only what looks like padding is closed: a gap with a chord in it stays, since that chord changes between the words; a line with no chords stays as written; room at the end of a line stays while chords stand in it. What it still gets wrong is a held note written as bare spaces, with no chord over the gap, in a line that has chords elsewhere. It runs on what is imported, never on what somebody types in the editor. |
| **The start page shows the product working** (23 Dec 2026) | The top of the page (`components/landing/Stage.tsx`) stands in the picture of an example song and has a real play mode beside the headline: scroll, speed, key and hiding chords run on the app’s own code. Picking another of the four songs changes the whole scene; its colours are in `looks.ts`. **There is a search field in the hero:** a title typed there is searched for as the editor opens. It travels in the tab’s session storage (`lib/startQuery.ts`), not in the address, so a reload, a shared link or a robot cannot run a paid search. Below it: photo import, one chart as three players read it (capo, key and text size work, each page on its own, as in the app), the setlist, prices, questions. **Pricing is two cards, Free and Pro,** with monthly/yearly as a switch, since that is nearly all the two paid plans differ in; it starts on yearly and names the whole sum. “Most popular” is gone from this page because nothing measured it (it is still on `/pricing`). **GA:** `cta_try_free` has new `from` labels, `home-hero-search`, `home-hero-photo`, `home-hero-paste` and `home-bottom-search`; `home-hero` and `home-bottom` are still the demo song, now a text link, so expect them to fall. `home-how`, `home-examples` and `home-sticky` are gone. The styles are in `components/landing/landing.css`. Whether the search field beats the demo as a first step is the thing to watch. |
| **The library shows songs as what they look like** (23 Dec 2026) | A card is the top of the real sheet in the song’s own picture, type and colours (`library/SongTile.tsx`); the list is one press away and the choice is kept in the browser. The song list is still sent without pictures: it says `hasPicture`, and the card asks `GET /api/songs/[id]/background` for a small copy (about 60 KB), cached for good because the address carries the song’s last change. **A setlist is always a numbered running order**, with Play setlist, Add songs (tick them, no dragging) and Move up/down in each song’s menu, since nothing could be dragged on a tablet. **One notice at a time** above the songs: the limit, else the visitor’s “saved in this browser only”, else the setlist tip. The full-screen welcome dialog is gone; an empty library is the way to start, so `?welcome=1` no longer does anything there. The free plan’s standing bar is gone too: the heading says “3 of 5 free” and Upgrade stays in the header. |
| **Play mode fills the screen, and its controls are in two places** (23 Dec 2026) | The song is sized to the screen (`src/lib/fitSheet.ts`): it grows until its longest line fills the room, never under 14 px, and a line too long for that is broken between words with its chords. Before, the whole song shrank to fit its longest line, which was tiny on a phone and left A+ without effect. A+ and A− are kept for the browser, not per song. **At the top is what is done with the song** (songs, setlist, Edit, Share, PDF, full screen), **at the bottom what is used while playing**; below 1024 px text, key, capo and chords are behind one button. **Speed and duration are one control**: the slider shows how long the song takes, or the time is written and the slider follows. A song whose speed was never set takes about 3:30. Speeds are kept under `scrollPace:`; the old `scrollSpeed:` was written for every song opened, so its default 3 is ignored. The sheet itself is play and pause, page-turner pedals work (Page Down and ↓, and at the end the next song), and the screen stays awake the whole time. The phone’s separate “Stage” mode is gone: this is it. |
| **The chord panel shows what a chord is** (23 Dec 2026) | Whatever is picked is shown at the top as a name, in words, as notes, as a guitar shape and, when Sound is on, as a strum (`src/lib/strum.ts`, made in the browser: no files, no service). Three ways to one: type it, take one from the song or its key (`chordsInKey`), or build it on a piano where a sharp is one press; the kinds of chord appear once there is a root instead of waiting greyed out. **The guitar shapes** (`src/lib/chordTheory.ts`) are the common open ones written out, two sets that move along the neck, and a search for the rest. The test checks every chord the panel can build note by note, so a new shape that is wrong fails there; a chord we cannot read gets no shape and can still be placed. The song’s chords are now read as shown: after a transposition the panel used to offer the old ones. |
| **A new song starts in a scene, with every way in drawn** (23 Dec 2026) | `StartModal` wears one of the four example songs' pictures, a new one per song, with the start page's search field first. Photo import has a card of its own; it used to be half a subtitle. A song pasted or a photo dropped anywhere on the screen goes straight to the import dialog: more than one line, or a link, counts as a song, and anything shorter is a title for the field. Pasting a song is an AI call, as it is in that dialog. Closing an import without a song leads back here, not to the library; those who came by a `?start=` link still land in the library. Analytics: `start_choice` has a new value `photo`, which was counted as `import` before. |
| **There is an MCP server, and it is for the owner alone** (19 Nov 2026) | `/api/mcp` lets an AI client (Claude Code) read the site’s numbers and list, read and add songs in the owner’s library. It takes one key, `MCP_SECRET`, instead of a sign-in, which is why this door is not a feature for customers. Their own door, with a sign-in, was built the same day and is in the next row. Three things are deliberate. **It returns counts, never people**, because what a tool says ends up in an AI conversation. **Nothing deletes or overwrites.** And **the owner’s plan limit applies** to `create_song` as it does in the editor, since `plans.ts` is the one place tier rules live. Built on the official `@modelcontextprotocol/server` package rather than by hand: the protocol changed in July 2026 and will again. Set up for Claude Code, which sends the key in a header; whether other clients can do that was not checked. |
| **Customers can connect an AI app to their own songs** (19 Nov 2026) | The same `/api/mcp`, with a second door: a person adds the address in ChatGPT or Claude, signs in on the site, presses Allow, and the app gets `list_songs`, `get_song` and `create_song` on their library. The owner's key works as before and is still the only way to `site_numbers`. The site is its own OAuth server because NextAuth signs people in but does not hand out keys to other programs. **It is on in production since 19 Nov 2026:** the three tables it needs (`ConnectedApp`, `ConnectCode`, `AppRegistration`; nothing existing changed) were created there, and `MCP_USER_ACCESS=on` is set in Vercel for Production only. Without that variable none of it exists, which is also how to switch it off again. Nothing on the site tells customers it is there yet. Choices made: every plan may connect an app (`aiApps` in `plans.ts`), since the song limit still applies and it is not in the price lists; apps can only read and add, as the owner's tools; keys are stored as hashes only; an app identifies itself by a web address (what the MCP specification recommends) or by registering (the older way, still common). **Checked:** the whole flow on a laptop against the dev database, as a made-up app; and the browser tests (`e2e/mcp.spec.ts`, on every push) show that both doors stay shut without a key or a sign-in. And for real, the day it was switched on: ChatGPT connected to the live site, identifying itself by web address, and added a song to the owner's library. **Not checked:** Claude connecting. From what could be found, adding a custom server in ChatGPT needs its Developer Mode on a paid ChatGPT plan, so this is not yet something any customer can do. `/privacy` describes it. |
| **Share links are detached snapshots** | A link keeps working after the song changes — but there's no owner recorded, so shares can't be listed or revoked. Adding `userId` would fix that. |
| **RecipeBookMaker prices in USD** (Aug 2026) | Matches ChordSheetMaker, which also settles in SEK behind the scenes. A price's currency is fixed once created in Stripe, so this is not a decision that can be revisited cheaply. |
| **RecipeBookMaker's start page is the product, and yours takes the stage** (23 Dec 2026) | The main button used to lead to sign-in, with the paste box a screen further down. Now the box is first, beside one of four recipes laid out like a cookbook page; what is pasted takes that recipe's place, shown with the app's own `RecipeView`, and can be tried in five looks before there is an account. The chosen look travels with it (`pendingRecipe` → `/api/recipes/claim`, through `parseStyle`), because a recipe that changed clothes at sign-in would break the promise just made. The pictures and styles in `src/data/stageRecipes.ts` are what the app's own prompts returned, one run each; the colour behind the page (`ground`) was chosen by hand. The drawings' paper was evened out to pure white so that `mix-blend-multiply` leaves no box around them: do the same to any new one. The search pages keep the older layout. |
| **A RecipeBookMaker recipe opens finished, and the book looks like its recipes** (23 Dec 2026) | `/recipes/[id]` is the recipe as a cookbook page, on a surface mixed from its own colours (`groundOf`); writing is `/recipes/[id]/edit`, and an empty recipe goes straight there. `/cook` redirects. A card in the library (`RecipeCard`) wears its recipe's paper, type and picture; before, one without a picture was an empty beige box. The three looks the start page's AI made are presets now, so a look chosen before signing in can be found again. **The recipe that waits for a sign-in is in localStorage for a day**, not sessionStorage: the link in a sign-in email opens a new tab, which has a sessionStorage of its own, so whoever signed in by email lost the recipe. `/verify-request`, where NextAuth sends people after asking for that link, did not exist and answered 404. A recipe page keeps the screen awake (`KeepAwake`), which the trial email and a search page had promised all along. |
| **The trial "ending" email ignores marketing opt-out** (Aug 2026) | It states a date and an amount for a subscription someone entered into, which makes it a service message, not a pitch. It carries no unsubscribe link for the same reason. The tips email is marketing and obeys the opt-out normally. |
| **Trial emails are idempotent through the activity log** (Aug 2026) | Each writes its own event type and anyone who already has it is skipped, so the job is safe to run twice — a retried cron, a manual poke, two overlapping deploys. It is also why the send windows can safely overlap. |

## Next up (rough priority)

1. **Watch what the keep-modal fix did**, before building anything else on top
   of a guess. The number to read is `guest_keep_modal` (shown) against
   `sign_up` in GA4. If "shown" climbs from five towards forty and the roughly
   one-in-four conversion holds, accounts roughly double — and nothing else on
   this list is worth as much per line of code.
2. **Decide the ad budget.** A month of spend produced one attributable signup
   while ten arrived from elsewhere. Do the GA4 key-event switch first
   (Watchpoints), because it decides whether that one is the truth or an
   artefact — but do not leave the question open for another month.
3. **Give free users a taste of Pro** — one watermarked PDF, one share link.
   People don't buy what they've never felt.
4. **Let RecipeBookMaker's search pages mature. Deliberately parked, 9 Sep
   2026.** Indexing was never the problem: Google took them within days of the
   sitemap, and five of eight known pages are indexed. The first 18 days gave
   **143 impressions, 0 clicks, average position 57** — page six, where a zero
   click-through rate is the expected result and says nothing about the copy.
   Two pages carry it all (`recipe-card-maker` 73, `print-recipe-cards` 55);
   `family-cookbook-maker` and `recipe-organizer` had none and are probably
   among the three not indexed — worth a look before anything else here.
   The queries are the encouraging part: 41 of them, all commercial and all on
   topic — *recipe card maker*, *recipe card builder*, *how to print recipe
   cards*, *best way to digitize old family recipes*. Google understands what
   the pages are; the domain simply has no authority yet, which is a matter of
   months and links, not of more pages. **Don't build more of them.**
   Three ways forward when it's time, in the order worth considering:
   Swedish pages — `receptkort` already appears in the query list, and Swedish
   terms are a fraction of the competition for a market that is home; ads on
   exactly these queries, since the list above is a keyword set with proven
   demand; or simply waiting.
5. **RecipeBookMaker still has no GA4 and no lifecycle email for people who
   never subscribe.** The activity log covers what signed-in people do and now
   what anonymous visitors paste; it does not cover who arrives and leaves.
6. **Audit the paywall moments** (6th song, PDF, share): each should show the
   benefit, the price, "7 days free, no charge today" and a one-click path.
7. ~~**Replace the placeholder testimonial.**~~ **Removed 14 Nov 2026.** The quote on
   the landing page was invented, and an invented customer is worse than no
   customer. The section is gone rather than reworded. When there is a real
   quote — the 💬 *Feedback ask* email exists to collect one — it goes between
   Features and Pricing, where the old one sat.
8. **Give people a reason to return** — e.g. play-through-a-setlist (prev/next
   in play mode, which doesn't exist yet), or PWA install so the app lives on
   the tablet home screen.
9. ~~**Automate ChordSheetMaker's lifecycle emails**~~ — the first three of
   the drip do, since 12 Nov 2026 (see Decisions). Not because the numbers
   changed, but because they were not being sent at all. Still by hand: the
   upgrade nudge, band sharing, the feedback ask and win-back. A nudge at the
   moment someone hits the free limit does not exist, and nobody has hit it.

**Done, but read the caveat:**

- ~~**Feed conversions back to Google Ads.**~~ **Done 4 Aug 2026, and made the
   Primary action 20 Aug 2026** — but read the warning under Watchpoints before
   trusting any historic conversion number. `trackSignUp()` reports a real Ads
   conversion, gated on
   `NEXT_PUBLIC_ADS_SIGNUP_LABEL`. Note this is for *measurement*: the budget
   will not produce the ~15–30 conversions/month that conversion-based bidding
   needs, so the goal is knowing which keywords produce users, not Smart
   Bidding.

## Watchpoints

- **Every Google Ads "conversion" before 20 Aug 2026 is fictional.** The Primary
  action was `Sign-up (Page load welcome=1)`, which fires on any page load whose
  URL contains `welcome=1` — and the only place the app produces that URL is
  the CTA buttons on the `[slug]` landing pages, shown to everyone, logged in
  or not. It counted button clicks, not signups, from April onwards. **Fixed 20
  Aug 2026**: `Sign-up (account created)` is now the goal's only Primary action
  and the old one is Secondary — demoted, not deleted, so the history stays
  comparable. Don't read any month before that as real.
- **The old `welcome=1` action recorded zero conversions in the 30 days to 19
  Aug**, despite 135 campaign clicks in July. Unconfirmed hypothesis: the
  `ChordSheetMaker-Search-Jul2026` relaunch points its ads somewhere other than
  a `[slug]` landing page, so nobody passes a CTA that appends `?welcome=1`.
  Check the ads' Final URL to settle it. Harmless either way now that the
  action is Secondary, but the same mechanism could hide a real problem.
- **A build can fail on a Google Fonts download, and a retry fixes it.** The symptom is Turbopack reporting `next/font/google queries have exactly one entry` and a list of font files it "can't resolve". Seen on Vercel (RecipeBookMaker, 12 Nov 2026) and locally (13 Nov), each time gone on the next attempt with no change. Redeploy rather than investigate. If it becomes regular, bundle the font files with `next/font/local` — the public pages now load two more Google faces than before.
- **Transposed chords are spelled for the key they land in** (14 Nov 2026). `transposeSong` works out the song's key from its chords and names each note by where it sits around that key on the line of fifths, so Am–G–C up three is Cm–Bb–Eb, not Cm–A#–D#. It used to vote on how the *original* chords were spelled, which a song with no accidentals could not answer. Existing transposed songs change spelling on screen and in PDFs as a result; nothing stored changes. `transposeChord` (one chord, sharps-or-flats) is unchanged and is what the editor uses to store a chord placed while transposed.
- **Vercel now labels Cron Jobs "legacy"** and points to Schedules instead. Both apps' crons still run (ChordSheetMaker's drip fired 12 and 13 Nov at 14:39 UTC, 13 emails), so nothing is broken — but it is the sort of label that precedes a removal date.
- **The social cards are drawn with the renderer's built-in sans, not the site's serif.** Deliberate: a serif there means shipping a font file or fetching one at request time. Also fixed 14 Nov: the keyword pages' card read `params.slug` from what Next 16 passes as a promise, so all eleven had been sharing the fallback card with no headline since the upgrade.
- **Both crons refuse to run without `CRON_SECRET`** — RecipeBookMaker's
  `/api/cron/lifecycle` and ChordSheetMaker's `/api/cron/drip`, each with a
  secret in its own Vercel project. That is deliberate — an unauthenticated
  endpoint that emails customers is a spam cannon with your own domain on it —
  but it means a missing variable looks exactly like a job that simply never
  fires. Either endpoint answers 503 when the variable is absent and 401 when
  it is present and you didn't bring it, which is how to tell the two apart
  from outside.
- **ChordSheetMaker's drip job only sends from production.** Anywhere else it
  reports what it would have sent and stops (`?dry=1` asks for the same report
  in production). The dev database is a snapshot of real customers and Resend
  is the real service, so a "test run" on a laptop would otherwise be a real
  mailing. To turn the job off, remove the entry from
  `apps/chordsheetmaker/vercel.json`.
- **The dev databases drift, and it will mislead you.** They are Neon branches
  of production; reset one with **Reset from parent** on the branch rather than
  deleting and recreating it, which keeps the connection string and so needs no
  `.env` change. Both were five weeks stale on 9 Sep 2026, and the symptom was
  not obviously staleness: every subscription's `stripeCurrentPeriodEnd` had
  fallen into the past, so `planFromUser` reported paying customers as free and
  a limit check appeared to be locking them out. Reset both, then restart the
  dev servers — open connections are cut.
- **The trial emails have run end to end once, on a real customer.** 23 Aug
  2026: the ending notice went at 09:39, the subscription was cancelled at
  09:46, and it ended on the 26th with no charge. That is the whole sequence
  working, including the part that could not be verified when it was built.
- **Cron on Vercel's Hobby plan has an hour of jitter.** The trial-email
  windows overlap rather than tile because of it; see the note in
  `daysBeforeCharge()`. Anything else scheduled here must not assume a punctual
  clock either.
- **The social card reads its fonts from disk at request time.** The path is
  built at runtime, so nothing traces it, and `next.config.ts` names the
  `assets` folder explicitly. The only symptom of getting this wrong is a share
  card in the wrong typeface — no build, test or typecheck will notice.
- **`NEXT_PUBLIC_*` vars are baked in at build time.** Adding one in Vercel
  does nothing until a build runs *after* it exists; a redeploy triggered
  before adding the value ships a silent no-op. Verify by checking the value
  appears inlined in the served JS, not as a `process.env` lookup.
- **The founder's own test subscription** converts like any other — check
  `/admin/users` so you aren't paying yourself.
- **Trials convert 7 days after signup.** Worth a personal email during the
  trial week; new subscribers are the best source of real testimonials.
- **Nobody has checked whether `sign_up` is a key event in GA4.** Until it is,
  Traffic acquisition shows sessions per channel but no signups per channel —
  so the obvious question can't be answered: of the 11 signups in the 28 days
  to 19 Aug 2026, Ads could attribute only 1. The other 10 are either genuinely
  other channels, or ad clicks whose attribution was lost to consent, blockers,
  cross-device or the attribution window. Roughly a third of traffic was paid,
  so an even split would have given 3–4 — which is the size of gap attribution
  loss usually explains. Admin → Events, mark it, and a month later the answer
  exists. History can't be recomputed, so the clock starts when it's switched on.
- **Dormant users** are visible in `/admin/activity` (filter out your own
  activity with the checkbox). The win-back email is for exactly them.
- **`plans.ts` is the single source of truth** for tiers. Change it there and
  the pricing tables, paywalls and gates all follow — don't hard-code tier rules.

## Where to look

| For | Read |
| --- | --- |
| Setting up on a new machine | [`README.md`](../README.md) |
| Platform / multi-product architecture | [`packages/core/README.md`](../packages/core/README.md) — what may be shared, what may not, and why |
| How the whole system fits together | [`ChordSheetMaker-System-Overview.md`](../ChordSheetMaker-System-Overview.md) — incl. exact Mermaid diagrams |
| A visual walkthrough / presentation | `/tour` on the site, or [`public/tour/index.html`](../public/tour/index.html) |
| Product positioning and ideas | [`ChordSheetMaker-Brief.md`](../ChordSheetMaker-Brief.md) |
| Poster naming & regeneration | [`docs/posters.md`](posters.md) |
| RecipeBookMaker's visual language | [`apps/recipemaker/design/`](../apps/recipemaker/design/) — tokens, canvas spec, component patterns |
| What the trial emails say and when | [`apps/recipemaker/src/lib/trialEmails.ts`](../apps/recipemaker/src/lib/trialEmails.ts) — copy and timing, no database |
| Which ChordSheetMaker emails send themselves, and to whom | [`apps/chordsheetmaker/src/lib/marketingRules.ts`](../apps/chordsheetmaker/src/lib/marketingRules.ts) — the rules; `autoDrip.ts` beside it finds the people |
| Live numbers, users, activity | `/admin`, on either site — and the build stamp in the admin nav says which commit you are looking at |
