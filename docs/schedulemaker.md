# Schedule Maker — what it is, and where print-on-demand would fit

*Written for someone picking the app up cold. Part 1 describes what exists;
Part 2 is a proposal that has not been decided on.*

---

## Part 1 — The app

### In one paragraph

Photograph the timetable a school sent home, and get back a sheet worth putting
on the fridge. The photo is read by a model into a structured schedule; the
codes on it (`SV`, `DLE`, `21SVESVESVE01bSA21A`) become words; the result is
laid out on a proportional time grid and printed on one page. It is the third
app in this monorepo, after ChordSheetMaker and RecipeBookMaker, and the only
one that is **paper first**.

### Name

Public name **Fixa schemat** (Schedule Maker is the repo's name for it). The
intended domain is `fixaschemat.se` — not bought as of 16 Sep 2026.
`skolschemat.se` was ruled out on purpose: `skolschema.se` is a live service for
the same audience, one letter away. The mark (`components/Logo.tsx`, and the
same drawing as `app/icon.svg`) is a school day as the sheet draws it: morning
lessons ending at different times, a lunch band, afternoon lessons.

**The site's own look (5 Dec 2026).** The owner found the name, the mark and
the start page's headline dull: a black tile, and black Segoe UI. He chose
between three directions drawn on the real start page (a yellow highlighter,
indigo, and the sheet's own colours) and took indigo. What that is:

- **One colour of the site's own**, `--brand` (#4a3ee0) in `globals.css`. It
  is the mark's tile (a slant from #6657f5 to #3b2fc4), the second word of
  the name, the words "faktiskt kan läsa" in the start page's headline, and
  every link and focus ring on the site's own pages, which until then were
  #3b5bdb. That blue is still `--accent`, the sheet's default, and the two
  must not be mixed up: `--accent` belongs to the style a sheet is wearing
  and ends up on paper.
- **One face for the site's own headings, name and buttons**, `--font-site`:
  Lexend, which every page already fetched for the style that uses it. They
  were `--font-display`, which outside a sheet meant the computer's rounded
  face — Segoe UI on Windows. `--font-display` is now the sheet's alone.
  `--font-site` is set on `body`, not `:root`: the layout puts Lexend's
  own variable on `body`, and a variable that refers to one defined further
  in comes out empty (it did, and the first pictures were still in Segoe UI).
- **The mark** keeps its drawing, in white with a lesson each in yellow, pink
  and green. `icon.svg` is the same drawing; `apple-icon.png` is the same
  with square corners and no transparency, made from it with sharp.
  `favicon.ico` (10 Dec 2026) is the same drawing at 16, 32 and 48 pixels in
  one file, drawn from `icon.svg` in a headless Chrome. Until then
  `/favicon.ico` answered 404, and that address is what Safari, a bookmark,
  a search engine and most other programs ask for without reading the page.
  To be made again if the mark changes.
- **The name** is `<Wordmark />` where it is shown and `SITE_NAME` where it
  is said (labels, titles).
- The start page's headline is a size smaller than it was (38px at most, from
  42): Lexend is wider, and at 42 it took three lines beside the example.

Not changed: the black buttons, the sign-in email (which has the name in
black and a black button, in `lib/auth.ts`), and nothing on any sheet.
Seen in a headless Chrome on a laptop: every kind of page at 1280px, the
start page and the bar at 390, 375 and 360px. Not seen: a real phone, the
icon on a phone's home screen, the tab icon in Safari.

**Blocks, and a foot (6 Dec 2026).** The owner asked for the start page to be
divided into blocks with a ground each ("det känns modernt"), and for a foot
that goes with it on the whole site.

- **The start page's parts each have a ground as wide as the window:** the
  page's grey under the upload and the example, white under the three steps,
  the site's colour at its palest (#efedfb) under "Gjort för stressiga
  morgnar", white under "Känner du igen det här?", grey under the privacy
  text, and the foot. The parts are not moved out of `<main>` to be made
  wide: each paints its ground past the column with a shadow that is cut off
  above and below (`.steps, .benefits, .pitfalls` in `globals.css`). A
  shadow adds nothing to what can be scrolled, so the page gets no wider.
- On the coloured ground the six benefits are white cards; they were entries
  under a hairline. The privacy text is a block like the others; it was a
  tinted card.
- **The foot is `SiteFooter.tsx`:** the mark and the name, one sentence, the
  site's own places (Gör ett schema, Mina scheman, Plus, Integritet) and the
  ten guides. Dark — the site's colour taken almost to black (#1b1838) — so
  that it is the one place that says the page has ended. It is on the start
  page, the guides, Plus, Integritet, the two sign-in pages and Mina scheman.
  Not in the editor, which is a work surface with a bar of its own along the
  bottom; not on the page the PDF is printed from; not on a shared schedule
  (`/s/…`), which is somebody's sheet and has a bar of its own; not in
  `/admin`. It is `no-print`.
  **Restyled 22 Dec 2026** at the owner's request: a strip along its top edge
  in the mark's colours, larger headings, the contact address, and a last line
  with who runs the site and the two pages that are terms (Kontakt och
  köpvillkor, Integritet), which were in the list of places. On a phone the
  places are in two columns, and every link is at least 24 px high.
- The start page's row of small links to the guides ("Läs mer") is gone; they
  are in the foot, on every page that has one.
- **The foot stands at the bottom of the window on a short page.** `body` is
  a column on a screen (`@media screen`), and `<main>` takes what is left.
  `<main>` is given `width: 100%` there because a box with its side margins
  set to auto is not stretched by such a column — without it every page's
  column would shrink to the width of its text. Printing is left as it was.

**Checked on a laptop, in a headless Chrome**, at 1280 and 390px: the foot
present and at or below the window's bottom on each of those pages, absent in
the editor; every page's column as wide as before (1100, 640, 400); no page
scrolling sideways; and "Skapa PDF" asked of the local server still gives one
A4 page with the sheet filling it. **Not checked:** a real phone, Safari and
Firefox, and the browser's own "Skriv ut".

**The three steps, gone through (later the same day).** The owner asked
whether the part "med 01, 02 och 03" could have a heading, and be better in
look or in words. It was three paragraphs under a rule each, with nothing
over them and nothing to look at.

- **A heading and a line under it:** "Från foto till kylskåp i tre steg" and
  "Det tar några minuter, och du behöver inget konto." The steps' own titles
  are `h3` under it; they were `h2` with no heading above them.
- **A small drawing per step** — a camera, a pen, a printer — on a tile in
  the site's palest colour, with a dashed line from one tile to the next.
  "Steg 1" where "01" stood. On a narrow screen the steps are one under the
  other with the drawing to the left and the line running down. The list is
  an `ol`.
- **The words:** each step says one thing, and what was its second thing
  stands after it in smaller type — that a crooked photo is fine, that the
  times should be checked against the original, what to do with several
  children. Step one names PDF, which is what most schools send and which
  the upload has taken all along.

Looked at in a headless Chrome at 1280, 820 and 390px. Not on a real phone.

**A picture in each step (7 Dec 2026).** The owner asked for screenshots in
the steps: in the first one of "våra före-scheman, gärna svartvitt", small
and opening large when pressed; in the third "en snyggvariant av schema".

- **Step one is `public/solglantan.webp`**, the photograph further down the
  page, drawn in black and white by the stylesheet (`filter: grayscale`) —
  no second file. **Step three is `public/exempel-ang.webp`**, the page's
  own example in the style Äng. They are the same week, so the first and the
  last picture are a before and an after, and their captions say so.
- **Step two is not a screenshot.** At this size the editor is a grey
  rectangle. It is three lines of what the step does: MA → Matematik, KRN →
  Karin, SL → Slöjd.
- **Pressed, a picture opens large** in a dialog of the browser's own
  (`StepShot` in `Landing.tsx`). Escape, the cross and a press beside the
  picture close it, and focus goes back to the small one.
- The small pictures are one shape, the sheet's, and stand on one line at
  the foot of the three columns whatever the length of the text above. The
  photograph is taller than that and shows its middle. Both files are
  fetched when they come near the window (`loading="lazy"`).
- **How `exempel-ang.webp` was made:** the start page in a headless Chrome
  1280px wide, Äng pressed, the example's `.sheet` element alone at a scale
  that makes it 1196px wide, with its rounded corners and shadow off, saved
  as WebP at quality 84. To be taken
  again if the sample week or that style changes — nothing does it by
  itself.

**Checked in a headless Chrome** at 1280 and 390px: the three pictures on one
line on a desktop; both large pictures opening inside the window, and closing
by Escape, by the cross and by a press beside them, with focus back on the
small picture. **Not checked:** a real phone, Safari and Firefox — the
dialog is the part most worth trying there.

**The start page redrawn (22 Dec 2026).** The owner asked for it to be really
good-looking: modern, fresh and easy to read. The notes above about its looks
are how it came to be; this is what it is now.

- **Its rules are in `src/app/landing.css`.** What it shares with other pages
  (the upload button, the style buttons, the large-picture dialog, the pins,
  the privacy block) is still in `globals.css`.
- **The top is a before and an after in one picture:** the fridge from the
  product pages (`/produkter/kylskap.webp`) with `/exempel-ang.webp` on its
  door and the school's printout beside it, which opens large when pressed.
  The two buttons that switched the example between the two are gone.
- **The styles have a section of their own under it,** with the live sheet on
  one side and the buttons on the other. The ground is the chosen style's
  `--accent-soft` and its heading that style's `--ink`, so a new style needs
  the two to be readable together (all 25 measure 11:1 or more).
- **What one gets is five pictures with a line each,** drawn from the sample
  week's own data (`MiniWeek`, `MiniLesson`), where there were six cards of
  text. The steps and the list beside the printout say less than they did.
- The main buttons on this page are in the site's colour and not black.
- On a phone (640px and narrower) the second printout is not shown.

Looked at in the desktop app's browser at 360, 390, 700, 820, 901, 1024, 1360
and 1920px. Not on a real phone, and not in Safari.

### Status

Working end to end, and **not deployed anywhere**. It runs locally on port 3002
via `npm run dev:schedules`. There is no account, no database, no billing and no
Tailwind. Verified against three real printouts (an F-6, a lower-secondary and
an upper-secondary sheet) and one real print to PDF: one A4 landscape page,
297 × 210 mm, at full size.

### The pipeline

```
photo/paste/drag  →  compressImage (browser, 1600px)
PDF, the same way →  pdf.js draws one page (browser, 2200px)
                  →  POST /api/read       { image: dataURL }  or  { text }
                  →  Gemini, temperature 0, JSON out
                  →  parseSchedule()      validates and shapes
                  →  localStorage         and nowhere else
                  →  edit → decide choices → view → print
```

`/api/read` is the only route. It is rate limited to six calls per quarter hour
per IP (`@clavos/core/rate-limit`), caps the image at ~3 MB decoded, and stores
nothing. `READ_PROMPT` in `src/lib/readSchedule.ts` is transcribe-only: it is
told to refuse with `{"error":"no_schedule"}` rather than invent, because an
earlier version of this pipeline in RecipeBookMaker confabulated a plausible
recipe from a bare URL and we would rather return nothing than a timetable
nobody has.

**A timetable as a PDF (5 Dec 2026).** A PDF goes in by the same button, the
same drop and the same paste as a picture, and becomes one before anything is
sent: `src/lib/pdfPage.ts` has pdf.js draw the page to a canvas in the
visitor's browser, 2200 px on the long side, and from there it is a JPEG on the
road above. The server was not changed and still takes pictures and text only.

- **Why not send the PDF to be read.** The model can read one, and it would
  have been less code. But the file would leave the device with everything in
  it — who made it, when, other pages with other classes — and the privacy page
  says a picture is what is sent. There would be no original to show beside the
  editor. And the server would have a second kind of input with its own limit.
- **More than one page: the person points.** A dialog shows the first twelve
  pages as small pictures and asks which one the timetable is on. Page one is
  not assumed, because a school's export often starts with a letter or another
  class, and a wrong guess costs a reading and a schedule that looks right.
  Only one page is read: a timetable spread over two pages (odd and even
  weeks) has to be read as two schedules, or screenshotted into one picture.
- **pdf.js is not in the app's JavaScript.** It is copied from
  `node_modules/pdfjs-dist` to `public/pdfjs/` by `scripts/copy-pdfjs.mjs`,
  which `npm run dev` and `npm run build` both run first, and the browser
  fetches it the first time someone picks a PDF. Nobody else downloads it. The
  folder is not in git. It is the "legacy" build, made for browsers a few years
  old. **If Vercel's build command is ever changed to something that does not
  go through `npm run build`, the folder is not made and every PDF fails with
  "Vi når inte fram just nu"** — `/pdfjs/pdf.min.mjs` answering 404 is the
  thing to look for.
- **On a phone the upload button still asks for pictures only**, and a PDF has
  a line of its own under it ("Har du schemat som PDF? Välj filen"). A button
  that accepts two kinds of file makes Android show a plain file browser where
  it otherwise shows the camera and the latest photos. With a mouse the button
  takes both. The test is the same media query as the page's wording
  (`hover: none` and `pointer: coarse`).
- **A locked PDF is not asked for its password**; the message says to take a
  screenshot instead. So does the one for a file that cannot be opened.
- **Checked** in Chrome, on a laptop, with made-up PDFs and the reading
  replaced by a made-up answer: one page, three pages, fourteen pages, a
  locked one, a file that is not a PDF, a page that is one large scan (random
  noise, the worst case for size: 3.1 of the 4 million characters the server
  takes), fonts embedded and not, by button, drop and paste, at phone width
  with touch emulated. **Not checked:** a real reading of a PDF by the model,
  a real phone (the Android chooser is the reason for the separate line, and
  it was not seen), Safari and Firefox, and a PDF from an actual school system.

### The data model

`src/types/schedule.ts`. Two decisions in it are load-bearing:

**Times are strings, never arithmetic.** `"08:20"` is copied as printed. A
schedule that renders 08:20 as 08:00 because something parsed it into a number
has told a child the wrong thing. The one place a time becomes a number is
`minutesOf()`, and that result is only ever used for *position*; what a card
prints is still the quotation.

**Two grids become one week.** A sheet printed as "jämna veckor" and "udda
veckor" is folded into a single week as it is read: a lesson identical in both
appears once, and lessons that differ appear as two at the same time, each
carrying its grid's label in `note`. The sheet then draws them as one box with
two rows — which is already what a one-grid sheet does when it writes "BL jv"
and "SV uv" in a single cell.

This replaced rendering two full grids under each other, which said the same
thing twice and printed at 66% to fit a page. `weeks` is still an array, and
the multi-grid rendering still works, because schedules read by earlier
versions are sitting in people's browsers with two entries in it.

**Choice slots.** Lessons sharing a start time are alternatives, not a sequence:
a language block offering five languages, or a cell split into art on even weeks
and Swedish on odd. `resolved` records that a human looked; `hidden` records
that an option was set aside but not destroyed. The step from EDIT to VIEW is
gated on every choice being resolved, because a printed timetable offering five
languages at once is simply wrong.

### The sheet

`src/components/ScheduleSheet.tsx` renders both the editable and the finished
sheet — one component, because two would drift.

- **Proportional.** A clock down the margin, a column per day, and every box as
  tall as its lesson is long. This replaced an hour-per-row grid that filed each
  lesson under its start hour: a lesson from 10:55 to 11:50 sat in the ten
  o'clock row, so reading across eleven showed lunch instead. The school's own
  printouts are proportional for exactly this reason.
- **Sized in millimetres.** `.sheet` is `297mm × 210mm`; `@page` is injected
  from the chosen paper. What is on screen is what comes out.
- **The layout is measurement-driven.** `useFitCards` (in ScheduleSheet) shrinks
  any card whose text will not fit its own minutes, stepping down and
  re-measuring; `PrintFit` measures the whole sheet and applies a print `zoom`
  if it exceeds the page. Both re-run when fonts load. **This is the single most
  important fact about the code**: the layout is defined by browser text
  metrics, not by numbers in a file. See Part 2 — it decides how a
  server-side renderer has to work.
- **The cards' type grows with the page fill** (29 Nov 2026). `usePageFill`
  stretches the minute for a short day, and the words stayed the designed
  size in boxes three times their height; the owner asked for larger text
  because "oftast finns det mycket plats över". The whole time grid now gets
  one factor, `--grow`: the stretch over the floor, held to the column's width
  over 145 px and capped at 1.3 (`GROW_MAX`, `GROW_COL_PX` in ScheduleSheet).
  A five-day F-6 week on A4 landscape gets the full 1.3 (subjects 16 px from
  12.5); a day that fills the page at the floor gets 1 and is untouched;
  portrait columns are too narrow and also get 1. `useFitCards` still shrinks
  the card that cannot hold it, to a floor that is the same size as before.
  The heights at which a card goes to one row were scaled too at first, which
  put every half-hour box on one row; they are left alone. Measured against
  the same boxes at the designed size, on the sample and five made-up sheets
  (short and long day, landscape, portrait, A3, capitals): no card smaller, no
  card overflowing. Day names and hour labels do not grow — they are part of
  what the minute is measured against, and growing them would feed back into
  it. Not seen in a server-made PDF or on paper.
- Lunch is a landmark, not a lesson: a grey band in letterspaced capitals.
  Ten subjects get a small stroked icon (`SubjectIcon.tsx`), drawn for 3.5 mm.
  Redrawn on 29 Nov 2026, when the owner asked for them to be more charming
  and more professional: each main shape has a faint wash of the line's own
  colour (off on the ink-saving sheet), and each has one small thing going on
  — steam over the pot, bubbles over the flask, the line the pencil has just
  drawn, a second speech bubble, a foot under the globe, four maths signs
  where there were two. Looked at from 128 px down to 12, on light and dark,
  and on the sample in all eight styles. Slöjd and Teknik still have none.
  **Redrawn again on 4 Dec 2026, in colour**, after the owner looked at them
  once more and found them "lite simpla och inte så bra". An outline with a
  tint was still an outline, and at five millimetres that is a few grey lines
  beside a word. Each is now a small picture of the thing in its own colours —
  a football with its black patches, a palette with four dabs of paint, a blue
  globe with green land, four coloured keys for maths — with the line kept, in
  the card's own ink. Three subjects got one for the first time: scissors for
  slöjd (and a hammer where a schedule says träslöjd), a cog for teknik and a
  kite for fritids. The colours are attributes on the shapes; the ink-saving
  sheet turns every fill to paper and every white line to ink, so each one is
  still a drawing as an outline. They are 1.25 of the subject's size, the
  height of its line exactly: at 1.3 two short cards on the sample were shrunk
  a step for it. Looked at from 96 px down to 13, on light and dark, on the
  sample in the nine free styles and ink-saving, with no card overflowing and
  no card shrunk that was not before. Not seen in a PDF or on paper.
  **Redrawn without the line on 22 Dec 2026**, together with the styles'
  drawings; see "The symbols and drawings redrawn" below.

**The symbols and drawings redrawn (22 Dec 2026).** The owner asked for the
subject symbols and the styles' illustrations to look more professional. What
stood in the way was the line round everything: at five millimetres a black
line on both sides of a shape is most of the shape, and in the corner drawings
a coloured line over pale fills looked like a colouring book.

- **One language for both** (`SubjectIcon.tsx`, `ThemeIllustration.tsx`):
  solid shapes in clear colours, no line round them, light from the left and a
  darker tone on the right.
- **Colours are attributes, classes are only for ink-saving.** The rules are in
  `globals.css` under "Drawings" and are the same for both: a `fill` turns
  white with a black line, a `stroke` turns black, `t` (a tone) disappears,
  `d` (dark in itself) turns solid black. `b`, `k` and `px` are for the
  rainbows and TV-spel. The older classes (`l`, `f`, `p`, `w`, `c`, `s`,
  `ch`) and `--pop` are gone.
- **Nothing may reach outside the drawing's own frame:** the PDF made in the
  browser lifts each drawing out as a picture and cuts it there.
- **Six new subject symbols.** Biologi, fysik, historia, religion and
  samhällskunskap had borrowed NO's flask and SO's globe, which side by side in
  an upper-year week told nobody anything. They are a leaf, a magnet, a temple,
  a candle and people; textilslöjd is a reel of thread. Kemi keeps the flask
  and geografi the globe, and SO/NO together still gets nothing.
- **Same drawings otherwise**, by subject and by style, with three changed:
  Dino has a long neck, Lavendel is a tied bunch, Äng has a tulip beside the
  daisy.

Checked with a made-up 8A week holding every symbol, in all 25 styles, in
colour and ink-saving: no card overflows, no drawing meets a heading or a day.
PDFs looked at from the server (Papper) and from the browser (Papper, Skymning,
Äng, Äng ink-saving). `exempel-ang.webp` was taken again. **Not printed on paper.**

**The product pictures got the new symbols the same day**, all nine PNGs in
`public/produkter/`. Only the drawings were changed, under 1% of each picture:
the print layout was made again on `/print` with the server's own font (Open
Sans, from `@sparticuz/chromium`), fitted to the picture, and each symbol
drawn over the old one in the card's colour as the photograph has it. Fabric,
shadows, text and the hoodie's cords are as they were. The scene pictures
(`/miljo/…`) are built from these files and follow. The hanger and the canvas
show the A3 and A4 layouts, not their own.

### Styles and settings

`src/lib/themes.ts` plus `[data-theme]` blocks in `globals.css`. A style is a
handful of CSS custom properties — paper, ink, muted, rule, accent, accent-soft
and a display face — and nothing else. It cannot reach the parts that could
break, which is why there can be a row of them.

**Regnbåge** (29 Nov 2026) is the one exception, and a deliberate one. The
owner brought a handful of timetables sold as printables — hand-drawn, a
colour per day, a banner, doodles in the corners — and asked whether something
of that could be made. It is a ninth free style that adds three things on top
of its variables, all in `globals.css` under `[data-theme="rainbow"]`: each
day's name on a tab of its own colour (seven, for a week with a Saturday), the
heading on a ribbon, and two drawings instead of one, 33 mm wide, in both
corners of the header (`wide` and `left` in `ThemeIllustration.tsx`). The
lessons keep their subjects' colours; only the tabs are coloured by day. It
still touches nothing below the day names, so the fitting is as for any
style. The ribbon is held between the two drawings and takes a second line
for a long heading. Ink-saving undoes all of it: tabs without fills, the
ribbon as a box, the drawings as outlines. The front page's style buttons
went from four across to three, since nine no longer divide by four. It is
free; `plus: true` on its line in `lib/themes.ts` would make it a Plus style.
Seen on the sample, in the editor on portrait with six days and a long
heading, and ink-saving. Not seen in a PDF or on paper, and the ribbon's
notched tails need `clip-path`, which the in-browser PDF fallback may draw as
square ends.

Two more came the same day, both as **Plus** styles, so the front page keeps
its nine. **Retro** is a style like the first eight — cream, mustard, burnt
orange and brown — with one face of its own for the heading, Shrikhand, loaded
through `next/font` without preload so that only a sheet that uses it fetches
it. **Klippbok** is the second style that is more than variables: each day's
name on a strip of tape set a little askew, the heading on a slip of paper
held by another strip, a stitched line under the days, square-cornered
lessons, and things stuck in both corners of the header. Both undo themselves
on the ink-saving sheet. Seen in the editor on A4 landscape, in colour and
ink-saving, with nothing overflowing; not seen on portrait, in a PDF or on
paper. The Plus page counts the free styles now instead of saying "åtta".

Three more Plus styles followed, asked for by name, each for a child with one
great interest. **Sport** is a scoreboard: navy and red, the heading and the
days in tall condensed capitals (Bebas Neue), each day white on a navy tab, a
cup, a medal, a football and a stopwatch. **TV-spel** is an old console:
square boxes with a line set into them, a thick rule, heading and days in a
face made of pixels (Pixelify Sans) — the subjects stay in the ordinary face,
because a word made of squares is slower to read — and drawings made of
squares too, built from rows of letters by `sprite()` in
`ThemeIllustration.tsx`. Those have no outline, so each colour is marked dark
or not, and on the ink-saving sheet the dark squares are black and the rest
paper. **Robot** is a second dark paper beside Skymning's, with a squared face
(Oxanium), a turquoise that lights the heading and a rule running from
turquoise to violet. All three fonts load without preload. One thing learnt:
the build's CSS step drops `border-image: none` as if it said nothing, which
left Robot's coloured rule on the ink-saving sheet; it is overridden with a
black gradient instead. Seen in the editor on A4 landscape in colour and
ink-saving, and at phone width, where the seventeen style dots wrap onto two
rows. Not seen on portrait, in a PDF or on paper.

Two settings are deliberately *not* styles, because they are not matters of
taste:

- **Ink-saving** is a fact about your printer. It applies over whichever style
  is chosen and wins on colour — printing a dark paper to save ink is the one
  combination that makes no sense. The style's letterform survives it.
  **How black each thing is was gone through on 5 Dec 2026**, when the owner
  asked how the text stood against the lines. Black is now for what is read
  and grey, in three steps, for what holds it in place: all text in a lesson,
  the symbols, the day names and the clock are `#000`; a lesson's outline is
  `#888` (`--box`), the hour lines `#b4b4b4` (`--hour`), and the half hours
  and the lines between the days `#c8c8c8`. Before, the times and rooms were
  `#444`, the outlines `#7a7a7a` and the hour lines within a shade of the
  outlines, so the small text was the weakest thing in a box whose frame was
  nearly as dark as it, and the grid ran into the frames like one mesh. The
  small text went to black rather than a darker grey because grey type is
  what a printer does worst: it is made of scattered dots, where black is
  solid. Tried and left: a thin black outline round every box (the boxes
  took over the page), and outlines at `#707070` and `#9a9a9a` (the first
  too close to the text, the second faint for a frame that says when a
  lesson starts and ends). The drawings' line is 1.6 here, not the coloured
  sheet's 2.1 — in solid black they were heavier than the day names.
  Compared before and after at twice the size on a made-up 7B in Regnbåge,
  and looked at whole in Klassisk, TV-spel, Robot, Klippbok, Skymning and
  Sport. **Not printed on paper**, so how the greys come out of a laser
  printer or a draft mode is not known; `--box` is the one to darken if the
  frames print too faint.
- **Subject icons** are a fact about the reader's age. On for a seven-year-old,
  probably off for a sixteen-year-old.
- **Illustration** is a small drawing that belongs to the style, in the
  header's top-right corner (`ThemeIllustration.tsx`): a paper plane, a slate,
  a moon, a daisy, a sweet, a book, a quill, a sun. On by default, switched off
  like the icons, and stored with them. Drawn in the style's own accent colours
  through CSS classes, so ink-saving turns each into a black outline.
  Absolutely positioned: switching it changes nothing else on the sheet.
  **Redrawn on 5 Dec 2026.** The owner found them "lite grova och
  ogenomtänkta" and asked for charming, neat and clean. The line went from
  2.8 to 2.1 for all seventeen, and the twelve older drawings were redrawn
  with a few colours of their own, where they had the style's accent and one
  tint: the plane has sparks behind it, the slate a heart in chalk, the moon
  is asleep with a cloud across its foot, the sweet is a lollipop with a sweet
  beside it, the quill has its ink bottle. Three were the first thing that
  came to mind and are now the thing that belongs: Lavendel was a butterfly
  and is sprigs of lavender, Skolbok was an open book (the Svenska symbol,
  larger) and is two books with an apple on them, Retro's sun goes down in
  three bands. The five newer ones (Regnbåge, Klippbok, Sport, TV-spel, Robot)
  kept their drawings and got the finer line; Sport's football got its
  patches. Single drawings are 18 mm, from 16. Three classes came with it in
  the stylesheet: `ch`, a white line on a colour; `s`, a small solid shape
  with no line; `k`, a line only the ink-saving sheet draws. Looked at side
  by side on each style's own paper (a scratch page built from the source
  file, not kept), and on the sample in the nine free styles and ink-saving
  with nothing overflowing. The eight Plus styles were seen on that page
  only, not on a sheet. Not seen in a PDF or on paper.
  **Redrawn on 22 Dec 2026**, all of them; see below.
- **Capitals** ("Versaler", 29 Nov 2026) sets the subject names in capitals,
  the way breaks already were. Also a fact about the reader's age: the letters
  a six-year-old learns first. Off by default and a choice rather than the
  rule, because it costs width — at the same size "Samhällskunskap" was 29%
  wider, so it is set at 88% with a little letterspacing, which is 18%. That
  is still enough to push a long word out of a portrait column, so with the
  switch on the fit pass also shrinks a card whose text runs past its edge
  (`useFitCards`); without it, sheets are fitted exactly as before. `caps` in
  `SheetState`, absent in everything saved earlier and read as off. Tried on
  the sample in all eight styles and on a made-up portrait sheet of long
  names; not tried through the server's PDF or a shared link.

Both are checkboxes (`Check.tsx`), not pills, because a setting that looks like
a command gets read as one.

**Fritids** (30 Nov 2026). The owner's point: the school's sheet ends with
the last lesson, and for a child in the lower years the day does not — and
adding what comes after has always been possible here, from "+ Lektion / paus"
under each day, with nothing on the front page saying so. It says so now, as
one of the six benefits ("Fritids får också plats"); it took the place of "Det
viktiga först", which the list under the photograph repeats as "Ämnet syns
först". Trying it found that a lesson added by hand had no colour until the
page was next opened, and then got exactly the colour of the schedule's first
subject: `withDefaultColors` counted its hues from nought every time. It
counts on from the colours in use, and `saveLesson` gives a new subject its
colour at once (`withColorFor`). Still true, and not addressed: fritids has to
be added one day at a time, five dialogs for a week, and it has no symbol.

**"Slumpa färger"** (29 Nov 2026) gives every subject a new colour at once
(`withShuffledColors` in `lib/glossary.ts`). It deals the palette's ten pale
colours out in a random order, and the ten deeper ones after them if there are
more subjects than that, so no two subjects share a colour and a sheet with ten
subjects or fewer stays pale. (Until 5 Dec 2026 it turned a colour wheel to a
random place; see the palette below.) In the editor only: beside
"Ämnen" in the panel of names and colours, and next to the styles on the last
step, where it is disabled while ink-saving is on. It overwrites colours picked
by hand, so "Ångra" steps back through what was there (in memory, twenty steps,
forgotten once a colour is picked by hand again). Not on the front page: the
sample's subjects are not the reader's, so a shuffle there would not follow
them into their own schedule the way the style does. A shuffled schedule's
share link carries every colour, since none is the default any longer.

**The palette** (5 Dec 2026). The owner passed on a review of a real sheet:
NO, Idrott and Problemlösning were three shades of pink, and Lunch a fourth.
It was right, and the cause was the rule the colours came from — a hue per
subject, 137.5° on from the last, all at one pale strength. That keeps hues
apart on a wheel and not to an eye: of the first fourteen, five are a pink or
a peach, and at 92% lightness they are one colour. The colours are now a list
chosen by eye (`PALE` and `DEEP` in `lib/glossary.ts`): ten with ten different
names, then ten deeper ones of the same hues, and the old rule only for a
schedule with more than twenty subjects.

- **A subject has its own colour** (`OWN_COLOUR`): Matematik peach, Svenska
  lavender, Engelska blue, the modern languages green, NO pink, SO mint,
  Idrott yellow, Teknik sky, Bild coral, Musik lilac; the subjects of the
  upper years and Slöjd, Hemkunskap and Modersmål have the deeper ones. By
  code or by name, so "MA", "Matematik" and "Ma2" are all peach. The same on
  every sheet, which the old rule could not do: there a colour depended on how
  many lessons the subject had that term. `withDefaultColors` hands the own
  colours out first and gives everything else the next free one, so two
  subjects never share.
- **Breaks are untouched.** The review asked for a neutral grey Lunch. A
  break has never had a subject colour: it is a band in the style's own rule
  colour (`--rule`), which is grey on Papper and takes the paper's cast in a
  tinted style. The same review's next picture has pink hour labels, so the
  sheet was most likely in Godis, where that band is pink; whether a break
  should be one neutral grey in every style is the owner's to decide and has
  been put to him. One real fault turned up on the way: "Lunchrast" and
  "Mellis" were a meal to the knife and fork and a lesson to everything else,
  so they came out as a coloured box with cutlery. `isBreak` now takes them,
  and any word ending in "rast".
- **The small grey text is darker on a deeper card** (`inkOn`): the times and
  the room measured 3.3 to 1 on the terracotta. Now 4.5 or better on all
  twenty colours.
- **What it changes for sheets that exist.** A saved schedule keeps the
  colours it has; they are stored. A shared link made before this leaves out
  every colour that was the default and works them out again at the other end
  (`lib/share.ts`), so an old link now opens in the new colours. A subject
  added by hand takes its own colour only if it is free: add Biologi to a
  sheet where something has taken its green, and it gets the next colour.

Looked at on a made-up sheet of seventeen subjects in three styles, one of
them the dark one, with nothing overflowing; "Slumpa färger" and "Ångra" and
a lesson added by hand tried there. Not seen in a PDF or on paper, where a
deeper colour costs more ink than anything the old rule produced.

**The time axis and the boxes' edges** (5 Dec 2026, the same review). Its
point: the hour lines and the hours were too discreet, and the boxes' corners
so round that where a lesson starts and ends was hard to place. Four things,
all in `globals.css` but the last:

- **The hours** are in ink and bold and say "08:00", as the cards do. They
  were a muted "08".
- **The hour rule** is halfway from the style's rule colour to its muted
  text (`color-mix`), so it is a line in every style without any style
  setting it, and it starts 1.5mm out in the gutter, towards its label. It
  was the style's rule colour, the faintest line on the sheet. The dashed
  half-hour is the old colour at 0.8 where it was 0.45: still subordinate.
- **The corners** are about two thirds of what they were (`--radius`: 6px
  where it was 10, and each style that sets its own in proportion, so the
  styles still run from round to square in the same order). In the editor
  the boxes have been 6px all along (`.editable`).
- **A bar down the left edge** of every lesson, 3px, in the subject's own
  colour made stronger (`edgeOn` in `lib/glossary.ts`, set as `--edge` beside
  the tint). Not on a break and not on the box that holds several options.
  The text moved 1.5px right; the same boxes are shrunk to fit as before, on
  the sample and on a portrait sheet in capitals. The ink-saving sheet has no
  bar: its outline goes all the way round, as it did.

Looked at on a made-up week in Papper, Godis, Skymning and ink-saving, and
measured in all seventeen styles with nothing overflowing. Not seen in a PDF
or on paper, and the last step and the shared page were not opened: they draw
the same sheet.

**The page's area** (5 Dec 2026, the same review, and the owner's "fix it if
you agree"). Its point: the header takes a lot of the page for what it says,
and the side margins could be smaller. Agreed, with one limit. On A4
landscape the first lesson started 56mm down a 210mm page, and none of that
was type that needed the room: the three lines of the header were set at the
page's line-height of 1.5, with 7mm under them and 12mm above.

- **The header is the same type in less height.** The three lines have their
  own line-height, the block has 4.5mm under it where it had 7, and the top
  margin is 10mm where it was 12. The grid starts 45.8mm down where it
  started 56.4: 19% less. The review asked for 25–30%, and the rest would
  have to come out of the type itself, a smaller heading or the class and the
  school on one line. Not done: the heading is what finds the right sheet
  on a fridge.
- **The time axis gets it.** `usePageFill` measures what is left, so nothing
  else changed: on the made-up week the grid went from 140mm to 150mm on
  landscape and from 226mm to 236mm on portrait, and on landscape the type
  in the boxes from 14.6px to 15.6px (`--grow` 1.17 to 1.25).
- **Side margins 11mm, were 14** (`--side` on `.sheet`, which the credit and
  the drawings line up on). A column is 5px wider on both papers.
- **The heading's tracking is 0.06em, was 0.14.** The wide setting was
  chosen when the heading always said "SCHEMA"; "Hannas schema" in lower
  case reads worse spaced out, not better. Robot's capitals went from 0.2 to
  0.14.
- **The days are 16px, were 14** (TV-spel 17, Robot 14; Klippbok and Sport
  were already larger).
- Regnbåge's ribbon and Klippbok's slip have a little less under them, the
  two tallest headers. Klippbok's grid still starts 58mm down.

Measured in all seventeen styles on landscape: nothing overflows, no drawing
comes within 10mm of the days, no heading reaches a drawing, every day's name
fits its column. Portrait measured in Papper only. Not seen in a PDF or on
paper; the margins are the part a printer could disagree with, and 10–11mm is
well inside what home printers reach.

**The small text** (5 Dec 2026, the same review; the owner said where it
came from — he showed one sheet to ChatGPT and asked for its opinion on the
typography — and to act on it only where it was right). Its point: the
times, the room and the teacher are too small and too pale, above all in
print; make them darker and 15–20% larger. Right about the colour, half
right about the size.

- **Darker, everywhere.** On a coloured card the small text is one dark
  grey (`inkOn`): 7 to 1 or better on the pale colours where it was 4.2 to
  5.3, which passes on a screen and is dots on a home printer. On a break it
  is the ink at 0.8 where it was 0.6, which was 4 to 1 on the grey band. On a
  subject nobody has coloured it is the style's muted colour brought halfway
  to its ink.
- **Larger only where the box has room** (`--meta-size`, and `data-snug` set
  by `useFitCards`). 11px where it was 10, and 9.5 where a one-row box had
  8.5. Giving it to every box was tried first, at three sizes, and measured
  on five sheets: on a full day it made more boxes too small for their text,
  and such a box is scaled down whole, so the times came out the size they
  had been and the subject's name smaller. So a box that cannot hold the
  larger text goes back to the old size first and is then fitted exactly as
  before. On all five sheets the same boxes are shrunk by the same amount as
  before; on a made-up full day of thirteen things 35 of 50 lessons have the
  larger text, on an ordinary week all but one.
- **Ten per cent, not fifteen.** At 11.5px the time was 92% of the subject's
  size, and on a sheet whose type has been grown they read as one line in two
  weights. A break keeps the old size: its name is set smaller than a
  subject's, and its time must not be the larger. The box that holds several
  options keeps it too, because its rows are sized from that line.

What the review could not see from one sheet is the reason for the second
point: the same rule has to hold on a day with five lessons and on one with
thirteen. Not seen in a PDF or on paper, which is where this change is meant
to matter, and not looked at in the Plus styles.

### Privacy — the constraint everything else bends around

There is no account, no database and nothing stored on a server. The schedule
lives in this browser's `localStorage`. The source photograph is held in memory
only and never written to disk. The image goes to Google to be read and is not
retained by us. An uploaded PDF never leaves the browser at all: one page of it
is drawn to a picture there, and the picture is what is sent.

The reasoning is in the code and should stay there: *a child's schedule is a
name, a class, a school and where they are every hour of the day; the cheapest
way to look after that is not to have it.*

Read Part 2 with this in mind. It is the thing print-on-demand collides with.

**Since 20 Nov 2026 there are two exceptions, both chosen by the person.**
Pressing Skapa PDF sends the schedule to the server for the seconds it takes to
print it (see "A vector PDF" below). And someone who makes an account and
presses Spara has that schedule stored until they delete it (see "Accounts").
The path with no account is untouched: nothing of it is kept anywhere.

**Since 23 Nov 2026 a stored schedule can be shown to someone else**, in one
way only: its owner turns on a link for it (see "A link that always shows the
latest version"). Nothing stored is visible to anyone else by any other route.

### The pages, and the way between them (22 Nov 2026)

The app was one address. The front page was simply what showed when no schedule
existed, so anyone with a schedule could never see it again without pressing
"Börja om", which throws the schedule away. The editor had no logo and no way
home, and the only link to an account was a small grey word in a corner.

**The way back up to the upload (13 Dec 2026).** On a phone the start page is
some nine screens long and its one action is on the first of them. Where the
page is one column (900 px and narrower), a pill at the bottom of the screen
— "↑ Ladda upp schemat" — appears once the upload panel has been scrolled
past, and leads back to it: the page glides up to the panel and the real
button gets the focus, so its ring says which one. The owner asked for it and
left the words open; it has the words of the button it leads to, so that what
is pressed and what is arrived at are plainly the same thing. It is not there
while a photo is being read, and not on a wide screen. The site's foot has
room under its last line on that page, so the pill never lies on top of it
(`body:has(.to-upload)`; a browser without `:has()` gets the pill over the
last line, nothing worse). Checked on a laptop at 390×780, 360×640, 820×1100
and 1280×900; not on a real phone.

**The style panel on the start page (13 Dec 2026).** The owner saw on his
iPhone that the pictures under "Ingår i Plus" were of different sizes, found
the line "Det du väljer följer med till ert eget schema" odd, and asked for a
clearer heading. Measured, the pictures were wrong in two ways. The three
sets had different numbers across — five, then six (four on a phone), then
five — so the Plus ones were a size of their own on every screen. And between
421 and 480 px, which is the large iPhones, the twelve Plus ones were four
different sizes among themselves, because each button's one column took the
width of its name. All seventeen are five across now, on every screen, and the
button's column is exactly its width; twelve in fives ends on a row of two.
The heading is "Välj stil till ert schema" (was "Hitta er stil"), the line
under it "Tryck på en stil så visas den på exemplet ovanför. Du kan byta
senare." The note for a Plus style being tried names the style and says it
can be tried here; the four switches have a label, "Gäller alla stilar", which
is why they are not among the pictures. Measured at 360, 390, 430, 820 and
1280 px in Chrome: every picture the same size and no name cut. Not seen in
Safari on a phone, which is where the fault was reported.

**Before and after at the top, and a shorter upload panel (13 Dec 2026).**
The owner had another assistant review the start page and chose two of its
five points to do first.

- **The example can be switched to the school's own printout.** Two buttons
  over it, "Skolans original" and "Fixat schema", the second chosen from the
  start. The change is the product, and the two only met far down the page.
  The photograph is `/solglantan.webp`, the week the example was made from,
  in its own colours. It lies over the sheet and takes the sheet's shape, so
  nothing on the page moves when the two are switched; it is cut to the row of
  days and the lessons, and opens whole when pressed (the dialog of the three
  steps). Choosing a style or a switch goes back to the result. The line "Så
  här kan ert schema se ut" is gone: the buttons say it. Two buttons and not a
  slider, because a slider across a photograph and a sheet of different shapes
  shows half of each and all of neither.
- **The upload panel says less.** "Gratis · Inget konto behövs" is a line of
  its own straight under the button; it was the first of three grey sentences
  under the panel, which now has the two about Google's AI and about nothing
  being kept. On a phone (600 px and narrower) the three steps and "Börja
  här" are not shown — the heading stays for a screen reader — and with a
  finger the line over the button is not shown either, since the line under
  it says the same and now ends "Lite snett går bra". Measured at 390×844 the
  button is 159 px higher for it (477 → 318) and the example 100 px higher
  (813 → 713), with the switch over it on the first screen.
- The review also said that Ctrl + V is offered on a phone. It is not: that
  line is shown to a mouse, and a narrow window on a laptop is what the
  reviewer looked at.

Checked on a laptop at 390×844, 360×640, 820×1100 and 1280×900: the switch
changes the picture and nothing else moves, the photograph fills the sheet's
frame, pressing it opens it large, a style or a switch goes back to the
result. Not checked on a real phone. Left for later, by the owner's choice:
the example before the upload on a phone, and a shorter page.

Two small things from the same review, done the same day. **The pill stays
off the style panel**: it lay over the styles and the switches while they
were being chosen among. It is away while any of the panel is in the bottom
eighth of the screen, where the pill is, and comes back when the end of the
panel has passed that strip. **The page ends with a way back up on a wide
screen**, where there is no pill: a block before the privacy text, "Gör ert
eget schema", with a button that goes to the top of the page and gives the
real button the focus. Not in one column, where the pill is that way.
Checked by scrolling the page in steps of 60 px at 390×844, 360×640 and
820×1100, with and without all styles shown: at no position is the pill
over the panel; and at 1280×900 the closing button leads to the top.

**The privacy block at the foot of the start page (13 Dec 2026).** The owner
asked whether "Ert schema stannar hos er" was correct and whether it could be
clearer and better set. Each sentence was read against the code again
(`api/read`, `api/pdf`, `lib/share.ts`, the browser's storage) and each held.
What was missing: that printing sends nothing, that there are no ads, no
visitor statistics and no cookies for whoever is not signed in, and that a
Plus page is the one case where a stored schedule is shown to others. It was
a small heading over four grey paragraphs; it is a heading the size of the
page's others, a line of why, and six points three across (two on a tablet,
one on a phone), each a tick, a few words and a sentence or two, with the
paragraph about accounts under them. Every point is a sentence of the privacy
page and goes out of date when that page does. Found on the way: the privacy
page's date still said 5 December though its text was changed on the 12th
(the PDF from a Plus page); it says the 12th now.

**Schedules read are counted, and an account is offered plainly (13 Dec
2026).** The owner's wife made a schedule without signing in and nothing in
`/admin` showed that anyone had. Since this change `api/read` writes one row
to the activity log for every schedule it reads, `schedule_read`, with no
account: the time, `from: "picture" | "text"` and the number of lessons, and
nothing about who or what is on it. `/admin` has a figure "Schedules read"
(all, and the last 7 days) and the activity page lists the rows as "anyone".
Counting starts with the deploy; nothing before it can be recovered. A
schedule opened from a shared link is not a read and is not counted. The
privacy page says this in "Kort sagt", section 2 and section 6, and its date
is 13 December. Still no measurement of visitors: no row says who came, from
where or to which page.

The offer of an account at the foot of the start page is a card of its own
now, "Vill du hitta schemat igen nästa termin?", with a button "Skapa konto
med Google" (just "Skapa konto" where Google is not set up) that leads to the
login page; signed in, it says to press Spara and links to Mina scheman. The
login page is headed "Logga in eller skapa konto" and says the account is
free and is made the first time one signs in — there is no separate sign-up.
Checked on a laptop against the dev database: the card signed out and signed
in at 1280 and 390 px, the login page's words, and `/admin` and
`/admin/activity` with three read rows written straight into the dev database
(not by asking Google to read anything) and removed afterwards. Not checked:
a real read writing its row, which happens the first time someone reads a
schedule after the deploy.

| Address | What it is |
| --- | --- |
| `/` | The start page: what this is, and where a timetable is uploaded. Always. |
| `/schema` | The editor: steps two and three, for the schedule this browser has open. With none, it goes to `/`. |
| `/scheman` | Mina scheman, for someone signed in. |
| `/login`, `/verify-request` | Signing in. |
| `/integritet` | The privacy page. |
| `/print` | Not for people: what the server's browser prints from. |

`/` and `/schema` are one component, `components/SchedulerApp.tsx`, given a
`view`. They share nearly everything they know, and what carries a schedule
from one to the other is what carries it across a reload: the browser's
storage. A read on the start page writes the schedule there and then, before
going to the editor, so the editor never opens to find nothing. The photograph
is the exception — it is deliberately never stored — and waits in a module
variable for the one page change.

**One thing they no longer share: what the start page's example is wearing
(5 Dec 2026).** The style buttons and the four switches under the example were
the open schedule's own. With no schedule open that is one thing; with one
open it was two. The owner set a schedule to ink-saving, went to the start
page and found the example in black and white. The other direction was worse
and nobody had noticed: trying a style on the example changed the open
schedule, wrote it to storage, and marked a saved one as changed. Now the
example has a look of its own (`sample` in `SchedulerApp`), which a visit
always finds at the defaults — Papper, colour, symbols and drawing on,
capitals off — and on the default paper, where an open A3 or portrait
schedule used to lay it out on its own. What is tried there still follows a
schedule made from that page, as the page says: `read()` gives the new
schedule the example's look and the default paper, not those of whichever
schedule was open before. Tried with a never-saved schedule open in
Regnbåge, ink-saving and capitals: the example came up in the defaults;
changing it left storage and the editor as they were; and a schedule read
from the page (the reading replaced by a made-up answer, so nothing was sent
to the AI) arrived in the style picked on the example.

Every page has the same bar across the top (`components/SiteHeader.tsx`):
the logo, which is the way home, and the places there are to go — "Nytt
schema", "Mina scheman", and "Logga in" or the address and "Logga ut". A row,
not a menu that folds out: three links do not need one.

**A bar of its own since 5 Dec 2026.** Until then it was a row inside each
page's own column, on the page's grey. The owner asked whether it could be
clearer, then for it to be more defined and to hang together between the
pages. Looked at page by page, three things were wrong:

- Nothing marked where it ended. Now it is white across the whole window with
  a line under it, and it is rendered outside `<main>`.
- It was as wide as the page's column, and the columns are 400 to 1100px: the
  logo stood in a different place on every page. Now its contents are held to
  one width, 1100px, on all of them.
- The links came and went. "Mina scheman" was missing on Mina scheman, "Nytt
  schema" was there only in the editor, and two pages said they were the start
  page. Now the links are the same everywhere and the page you are on is
  marked (`aria-current`, a grey ground) instead of removed. "Logga in" is
  outlined, being the one thing in the row asked of a visitor; a line stands
  between the places and the account.

The same bar is on the page behind a shared link (`SharedView.tsx`, with that
page's two buttons where the links are) and on the two messages a link that
shows nothing gives (`/s/[token]`), which had a logo of their own.

**What gives way when the window is narrow** is decided in `globals.css`
(`.site-brand`), and by measuring rather than by who is signed in:

- Wider than 760px it is always one row. The address is cut short first.
  Under 860px the address is not shown at all.
- At 760px and under, the name "Fixa schemat" goes before the links leave the
  logo's row (a container query on the box around the logo). If the links
  have to drop anyway, they take one row and never two, and the name is back
  on the first. The first attempt hid the name for everyone signed in on a
  phone; where the links had dropped anyway that left the mark alone on a row.
- A visitor on a phone keeps the name beside "Nytt schema" and "Logga in"
  down to 360px, with a pixel to spare; it is the name they do not know yet.
  Signed in, a phone from 360px shows the mark and three links on one row.
- With "Admin" in the row, which only the owner has, a phone's bar is two
  rows. So is anybody's on the start page with a schedule open.

Measured at 320 to 1200px signed out, signed in and as the owner, with and
without a schedule open: never more than two rows, nothing wider than the
window. Not looked at on a real phone, and not in a browser too old for
container queries, where the name is kept and the links drop.

**The pages under it.** With the bar one width everywhere, the owner saw the
same day that "Mina scheman" was not: its column was 760px and centred, so
its heading stood 170px in from the logo, where the start page's stands
under it. The page was made the bar's width with its contents still held to
760px from the left, on the reasoning that a row of the list is not better
for being 1100px long. The owner's next question was why the rows stopped
two thirds of the way across, and he was right: with the left edge under the
logo, a right edge under nothing reads as a mistake. So the limit is gone
and the rows end under "Logga ut". A row is a name and three buttons, not a
paragraph; the one paragraph on the page, under "Ta bort kontot", has its
own measure. Measured signed in with a test account: at 1400px the rows run
163–1223, the bar's own inner edges; at 900 and 375 they fill the window
less its margins, with nothing wider than it. The empty list's box was not
looked at. `/admin` was 1040px and is 1100. The pages that are text to
read — the guides, the privacy page, Plus, signing in — are still narrow
and centred, on purpose: they are reading columns.

The bar also stood 7px further right on a page too short to scroll than on
one that scrolls, the scrollbar's width halved. `html { overflow-y: scroll }`
on screen takes the scrollbar's place on every page. `scrollbar-gutter` was
tried first and does the same to the layout, but leaves an empty strip
beside the white bar. Measured: the logo is at the same place on a page that
scrolls and one that does not. What the strip looks like on a short page has
not been seen; the preview's pictures do not include scrollbars.

**Two kinds of schedule are edited, and since 5 Dec 2026 they look it.** The
owner's point was that the app is a mix: somebody making a schedule has three
steps, somebody signed in has a list, and the flow is not the same in the
two. It was not. A schedule opened from "Mina scheman" came into the editor
under the same row of steps, with "Ladda upp" ticked off though nothing had
been uploaded, and with a "Börja om" that asked "Ta bort det här schemat och
börja om?" about a schedule it does not remove.

The line is not drawn at signed in or not, but at whether the schedule is
being made or was saved and has been opened again (`savedMode` in
`SchedulerApp.tsx`):

- **Being made:** the three steps, as before, for everyone.
- **Saved and opened again:** `SavedBar.tsx` stands where the steps stand —
  "Mina scheman › the schedule's name", and two tabs, "Redigera" and "Skriv
  ut", which are the editor's two modes without numbers. No "Börja om":
  nothing needs throwing away, and another schedule is "Nytt schema" in the
  bar. The button onwards says "Skriv ut →" and not "Nästa: …", and the hint
  drops the sentence about comparing with the original.
- **The bar marks a saved one:** "Mina scheman" is marked for a schedule
  opened from the list (`section` on `SiteHeader`, `aria-current="true"`
  rather than `"page"`, since the link leads elsewhere). One being made marks
  nothing; the three steps say where you are. Until 5 Dec 2026 it marked "Nytt
  schema".
- **"+ Nytt schema" is something to do, not a place (5 Dec 2026).** It was a
  link like the others, on every page and marked on the start page — where it
  led to the page you were on, which is itself the making of a new schedule
  (the owner). Now it has a plus, is never marked, and is left out on the
  start page, the rule "Logga in" already followed on the login page. So the
  start page's bar is the mark and "Logga in" for a visitor, and the mark,
  "Mina scheman" and the account for someone signed in; every other page has
  "+ Nytt schema" first. The places ("Mina scheman", "Admin") are still the
  same on every page and marked where you are. On a phone narrower than 380px the
  plus is left out: with it, someone signed in had the links on a second row
  at 360px. Seen in a headless Chrome at 1280, 390, 375 and 360px, signed in
  and not; not on the live site.

Pressing Spara in the middle of the steps does not swap the row: the job
that was started with steps is finished with them, and the schedule is a
saved one the next time it is opened (`openedSaved`, set when the browser's
copy is read). The tab "Skriv ut" is refused while a choice is open, with
the reason on it, the same rule the step follows.

Not done, and on purpose: a start page of its own for someone signed in
("Nytt schema" for a heading, without the pitch). The start page is one
static page, sent before it is known who is asking, so the heading would be
swapped a moment after it was drawn, at every visit. Doing it without that
needs the browser to remember that it has been signed in, and what is kept
in the browser is listed on the privacy page; that is the owner's to decide.

**A link in the strip to the schedule that is open has come and gone.** It was
there twice in one day, on every page: as "Mitt schema", which beside "Mina
scheman" raised the question it should have answered (someone with three saved
schedules has three of "mine"), and then by the schedule's own name. The
owner's point then was simpler than either: a schedule is opened from "Mina
scheman". Since 29 Nov 2026 there is one again, by name, but only on the start
page and only for a schedule that cannot be reached any other way — see the
first point below.

Three things follow from the start page being reachable with a schedule open:

- It has a way back to the open schedule — but only when that schedule cannot
  be reached any other way (`openOnlyHere`): nobody is signed in, or it was
  never saved, or it has changed since it was. Signed in with a saved,
  unchanged schedule there is none; that schedule is in "Mina scheman".
  Until 29 Nov 2026 this was a blue strip across the top of the page with the
  schedule's name, a sentence and a button. The owner found it more than the
  matter needed, and it is now a link in the header with the schedule's name
  (`openLink` in `SchedulerApp.tsx`): outlined, with a dot when something is
  unsaved, and the strip's sentence as its tooltip — "är öppet", "är öppet men
  inte sparat", "har ändringar som inte är sparade". That makes it the third
  header link to the open schedule (see `SiteHeader.tsx`); unlike the first
  two it is on the start page only and under this condition only.
  **Gone since 6 Dec 2026.** The owner pointed at it in the bar ("7B →") and
  took it out: keeping a schedule is what "Spara" is for, and somebody who
  makes one and leaves the page has left it. Nothing on the start page leads
  to the open schedule now. It is still in the browser, at `/schema`, until
  a new one is uploaded in its place — the browser's Back button reaches it,
  and so does "Mina scheman" for one that was saved, as it was when it was
  saved. What this costs, said to the owner before it went out: a visitor
  with no account cannot save, so for them a press on the logo in the middle
  of the work now leaves no visible way back.
- Uploading there makes a new schedule in the open one's place, without
  asking. Until 5 Dec 2026 it asked first when the open one was not safely
  saved ("Ja, ersätt / Avbryt"); the owner took that out: whoever uploads a
  new timetable expects it to replace the old one. "Börja om" still asks.
- "Nytt schema" is therefore just a link to the start page. The open schedule
  stays where it is until something replaces it.

**Links made before the split point at `/#s=…`** and are out in class chats.
The start page passes them on to the editor whole. A link that cannot be read,
opened where no schedule is, ends on the start page with the message.

Checked in a browser on a laptop, not signed in: a read ending in the editor;
reload; the start page with a schedule open; the question before replacing
one; an old-style link with and without a schedule; a broken link; "Börja om";
the editor opened with nothing stored; the strip on a phone. **Not checked:**
anything signed in — "Spara", the return from signing in to `/schema?spara=1`,
opening from Mina scheman — because the dev database's password stopped
working on 22 Nov 2026 and `.env` needs a new connection string for `dev`.

The rest of the same walkthrough, done the same day:

- **On a phone the step's main action is a bar along the bottom** (`.actions-buttons`,
  fixed below 640 px): "Nästa: Skriv ut" in step two; Dela, PDF and Skriv ut
  in step three. It sat at the top of a page whose point is further down. The
  schedule now begins at 459 px in step three, from 524, and at 371 in step
  two when no choice is waiting. With a choice waiting it is still most of a
  screen down (689), because the question has to be answered first and is
  asked above the sheet.
- **Step three's buttons have an order.** One primary (Skriv ut), two beside it
  (Skapa PDF, Dela med klassen), and "← Redigera" and "Börja om" quiet. They
  were six of equal weight. On a phone "← Redigera" is gone; the stepper goes
  back.
- **Spara is a button, and says what it does.** Signed out it reads "Spara i
  ett konto", since pressing it leads to the login page. Saved, it reads
  "Sparat" in green: a state being reported, not a control out of order.
- **The shrink notice** ("krymps till 93 %") shows in step three only. It is
  about the printout.
- **The stepper's line has a fixed length per screen size.** One length asked
  to shrink was how "Ladda upp" got a rule through its last letters on a
  phone: the browser squeezed whole steps, not just their lines. It fits on
  one row at 360 px and wraps, rather than overflowing, at 320.

Measured in the preview pane's phone emulation at 375, 360 and 320 px wide.
Not tried on a real phone, where the bottom bar meets the browser's own
toolbar and the home indicator.

### Accounts and saved schedules (live since 22 Nov 2026)

The owner's decision: an optional account, so that a schedule can be found
again next term, with a paid plan for teachers to come later. Built the way
the other two apps are, on purpose — RecipeBookMaker's files were the template.

- **Its own database**: a Neon project named `schedulemaker`, in **Frankfurt**
  (`eu-central-1`). The other two are in US East; this one holds Swedish
  children's timetables, and that is the one place it does not copy them.
  `production` is the default branch and `dev` is a child of it, set never to
  be deleted. `apps/schedulemaker/.env` points at `dev`.
- **Tables** (`prisma/schema.prisma`): the same User, Account, Session,
  VerificationToken and ActivityLog as the other apps — plan and Stripe columns
  included, unused, so a paid plan later changes no table — plus `Schedule`,
  which holds a whole sheet as one JSON value (`SheetState`).
- **Sign-in** (`src/lib/auth.ts`): Google and an emailed link, each switched
  on by its own keys. `accountsEnabled` is false without a database, a session
  secret and at least one of them, and then nothing about accounts is drawn or
  reachable: `/api/me` says so, `/login` and `/scheman` go to the front page.
  Production has all of them since 22 Nov 2026, with Google as the one way in.
- **Saving** (`save()` in `components/SchedulerApp.tsx`): the editor's Spara. Signed out it
  leads to `/login?next=save`; the schedule waits in the browser and
  `/?spara=1` on the way back saves it unasked. The browser remembers which
  saved schedule it has open (`savedId`), so the next save updates that one.
- **Whether the open schedule has unsaved changes is written down**
  (`dirty`, beside `savedId` in the browser's storage), not worked out afresh.
  Two places need it that cannot work it out. The editor after a reload used
  to take whatever it found in storage to be the saved version, so a reload
  turned unsaved changes into "Sparat". And Mina scheman has to know before it
  replaces the open schedule: pressing Öppna there used to overwrite unsaved
  changes to a saved schedule without a word, even with that schedule's own
  saved version. It asked only when the open schedule had never been saved.
  Now it asks in both cases, and says which. Changed 22 Nov 2026; the editor's
  half was tried with a simulated sign-in; the question in Mina scheman was
  confirmed by the owner on the live site the same day.
  **Taken back for the second case on 30 Nov 2026.** Having used it, the owner
  found the question about unsaved changes in the way: whoever made the
  changes is the one to save them, and opening a schedule from the list should
  not depend on what was last done in another. Mina scheman asks again only
  when the open schedule was never saved — there is no other copy of that one.
  A saved schedule with changes since is replaced without a word, as before 22
  Nov. `dirty` is still written, for the editor after a reload. The editor
  shows the state on its save button ("Spara ändringar" / "Sparat"); if
  anything is ever to ask, the owner's view is that it belongs there. Tried
  signed in with a test account: a changed saved schedule opened another
  straight away, a never-saved one was asked about.
  **Taken back for the first case too on 6 Dec 2026.** The owner sent a
  picture of the question ("Schemat du har öppet är inte sparat och
  försvinner. Öppna ändå / Avbryt") and took it out: somebody who is signed in
  and opens a schedule answers for the old one going. Mina scheman asks
  nothing before it opens a schedule now, whatever is in the editor. A
  schedule that was never saved exists nowhere else, so that one is gone for
  good — the same choice as the link to the open schedule leaving the start
  page the same day: keeping a schedule is what "Spara" is for. Tried signed
  in with a test account and a never-saved schedule in the editor: one press
  on "Öppna" opened the saved one. "Logga ut" still asks about unsaved
  changes; nobody has asked for that to change.
- **Mina scheman, gone through on 5 Dec 2026.** The owner asked for the whole
  row to open a schedule, not only its button, and for the page's design to
  be gone through. Three things came of it:
  - *The row opens the schedule.* "Öppna" is still the control; a
    pseudo-element stretches it over the row, and "Kopiera" and "Ta bort"
    stand above that. One thing to tab to, named for what it opens ("Öppna
    Hannas schema" — a list of these read aloud was "Öppna, Öppna, Öppna"),
    and the focus ring is drawn round the row. A row with a question in it
    ("Ta bort för gott?") is not clickable: the button is not there. The
    price is that a name in the list cannot be selected as text.
  - *Each schedule has a small picture of itself* (`Tile` in
    `SavedSchedules.tsx`): its style's paper and accent, and four boxes in
    its own subject colours, or outlines if it is ink-saving. It is dressed
    by `data-theme` and `data-ink`, the way the sheet is, so a new style
    needs nothing there. The list's answer carries a `look` for each
    schedule — the style's id, the ink switch and up to four colours —
    which `listLooks` in `scheduleDb.ts` asks the database for as three
    values out of the stored sheet, in one raw statement, instead of reading
    the sheets (some 15 kB each, and an account may keep hundreds). Nothing
    in a look is from the timetable. It is allowed to fail: a row without
    one gets a plain picture. A Plus style on an account without Plus is
    drawn as the default, which is how it opens.
  - *The account is one card under the list*: who is signed in, the plan,
    and deleting the account. They were in three places — the address in
    the heading on a phone, the plan as a line at the very bottom, under the
    button that deletes everything.

  Also: the date has a column of its own where there is room, so the dates
  and buttons line up down the list; the list shows grey rows of its own
  shape while it loads; the empty list has a button. Tried signed in with a
  test account holding five schedules in different styles, at 1333 and
  390px: a click on the name, the picture, the date and the empty middle
  all land on "Öppna" and open the schedule; "Kopiera" copies and "Ta bort"
  asks, without opening; a never-saved schedule in the editor is still
  asked about. The empty and the loading list were looked at. Not tried:
  the keyboard's focus ring by eye, a real phone, an account with Plus
  (its plan line and a Plus style's picture), a browser without `:has()`
  (it loses the row's hover and nothing else).
- **Mina scheman as cards (22 Dec 2026).** The owner asked for the page to be
  improved. This replaces the rows and the four-box picture described above;
  the stretched "Öppna", the account card and the rest of it stand.
  - *The picture is the schedule's own week* (`MiniSheet` in
    `SavedSchedules.tsx`): a box for each lesson, as tall as it is long, in
    the subject's colour, on the style's paper. The four boxes looked the same
    for every schedule. `look` now carries `week` instead of `colors`:
    `listLooks` takes each lesson's times, subject and hidden switch for the
    first week out of the stored sheet, still in one statement, and
    `lib/miniWeek.ts` turns them into boxes in percent. What reaches the
    browser has no names, subjects or times in it. Breaks and choices not yet
    made are pale. Tests in `scripts/miniweek.test.mjs`.
  - *Two buttons, and three dots.* "Öppna" and "Dela" are on the card;
    "Beställ tryck" (only where print can be ordered), "Kopiera" and "Ta bort"
    are behind the dots, which close on Escape, on a press elsewhere and on
    tabbing out. "Beställ tryck" is new here: it opens the schedule at
    `/schema?bestall=1`, which goes to step three with the order open. With
    choices still to make it stops at step two, where the page says so.
  - *The list ends with "Nytt schema"*, on a phone the picture stands beside
    the name, and what deleting the account means is said when the button is
    pressed, before the one that does it, instead of always.
  - *An answer that is not a list is an error.* A server fault used to show
    "Inga sparade scheman än", as if everything were gone.
  - *The header on a phone*: signed in, "Logga ut" stood alone on a third row
    at 390px. Up to 480px the plus goes and the links are closer, with a size
    that follows the window. They are in the phone's own typeface, so measure
    with Roboto and Inter (close to an iPhone's) and not only on Windows: the
    first try fitted in Segoe UI and hardly in the others. Up to 600px the symbols (Admin, and the cart when it holds something) stand in
    the corner of the mark's row instead of among the links, for someone
    signed in: with either of them there the four links did not fit.
  - *The account is two cards*, later the same day, when the owner found the
    table of three rows a bit dull: the person (first letter, address, plan),
    and Plus, with their own latest schedule drawn in three Plus styles
    (`SHOWN_STYLES`), or a made-up week if they have none. How many styles
    Plus has is counted from `THEMES`. Deleting the account is a small grey
    button under them.

  Tried with a test account and five schedules in different styles at 1496,
  820, 390 and 320px: open by the picture, share, order, copy, delete, the
  menu, and the empty, loading and failing list. Not tried: a real phone, an
  account with Plus.
- **Mina scheman** (`/scheman`): open, copy, delete, and delete the account.
  Deleting the account is one row; the database removes the rest
  (`onDelete: Cascade`).
- **Signing out** is in the header on every page, with the address of whoever
  is signed in (29 Nov 2026). It was on Mina scheman alone, so from the editor
  one had to go somewhere else first to find it. The header is a client
  component, so the button calls `signOutAction` in `src/app/actions.ts`. On a
  phone the header drops the address and Mina scheman shows it instead.
  **Signing out takes a saved schedule out of the browser (5 Dec 2026).** The
  owner signed out and the header still offered his saved schedule by name:
  the copy in `localStorage` outlived the session, so whoever used the browser
  next could open it. Now the form's `onSubmit` (`forgetSaved` in
  `SiteHeader.tsx`) removes the stored sheet when it carries a `savedId` — it
  is in the account, nothing is lost. If that sheet is `dirty`, the changes
  exist nowhere else, so the submit is stopped and a row under the bar asks
  first ("Logga ut ändå" / "Avbryt"). A schedule that was never saved stays:
  the browser is the only place it is, and somebody who signs out to hand the
  computer over can remove it with "Börja om". It is done in the browser and
  not in `signOutAction` because the server cannot reach `localStorage`. On
  the start page the editor is told too (`onSignOut`), so the name leaves the
  bar at once; inside the editor it is not, since letting go of the schedule
  there sends the editor to the start page in a race with the sign-out. A
  session that ends by itself (30 days) clears nothing — nothing runs then.
  The privacy page says the same in section 5. Tried locally with test
  accounts: from the start page, from Mina scheman with unsaved changes (both
  answers, desktop and 375px), from the editor with a never-saved schedule
  and with a saved one. Not tried on the live site.
- **Admin** (`/admin`, 4 Dec 2026), asked for "similar to the other sites".
  Three read-only views modelled on the recipe app's: an overview (people,
  saved schedules, Plus, who asked about Plus, and a short list of who needs
  attention), the people (search, filter, sort, paging, all in the URL), one
  person, and the activity log. Gated by `ADMIN_EMAILS`, a new setting; unset,
  nobody is an admin and every page answers 404. The check is in the layout
  *and* at the top of every page (`requireAdmin`, `src/lib/admin.ts`), for the
  reason the recipe app learnt on 26 Nov. In English, like the other two.
  **It differs from them in one thing on purpose: it never shows what is on a
  schedule.** The recipe admin opens people's recipes; here that would be a
  child's name, class, school and teachers, and the privacy page says a stored
  schedule is shown to nobody but its owner. So `adminData.ts` never selects a
  schedule's `state`, `title` or `detail`, and a person's schedules appear as
  dates and whether there is a live link. It also counts accounts, not use:
  schedules made without signing in are recorded nowhere, and the overview
  says so under its figures. Tried locally with two test accounts: all four
  addresses answered 404 signed out and for the non-admin, 200 for the admin,
  and no admin markup came back when a page was asked for as page data alone.
  One thing the build caught: with `ADMIN_EMAILS` unset, `isAdmin` returned
  before it ever needed a request, and the build wrote three of the pages out
  as fixed ones (○ in its route list). `isAdmin` now starts with
  `await connection()`, and all four are rendered per request (ƒ). The access
  checks above were run in the dev server, which renders everything per
  request anyway; in a production build only the route list was looked at.
  No build stamp (this app's `next.config.ts` sets no commit), no "Open in
  Stripe" link, no charts.
  Since the same day the header has an "Admin" link for admins: `/api/me`
  adds `admin: true` for an address on the list and for nobody else, and the
  header draws the link from that. A convenience only — the pages still check
  for themselves.
- **Pages for search** (4 Dec 2026). The owner asked for about five pages
  "loaded with good SEO terms". What was built is five pages that each answer
  one thing people search for, in the words they search in, and that say
  nothing the app does not do: `/skolschema-att-skriva-ut`,
  `/forkortningar-pa-skolschemat` (a table of the subject abbreviations, the
  one page that is useful to someone who never uses the app),
  `/veckoschema-for-barn`, `/skolschema-med-symboler` and
  `/hogstadiet-schema`. The text is in `src/lib/guides.tsx`, with its three
  rules at the top; the addresses and names are in `src/lib/guideLinks.ts`,
  apart, so that the start page can link to them without downloading their
  text. One route draws all five (`app/[slug]`, a fixed list, anything else
  404). With them came what the site lacked for a search engine: a
  `sitemap.xml`, a `robots.txt`, the site's address as `metadataBase` so each
  page can say its canonical address, and "noindex" on the sign-in pages. The
  start page links to the five at the very bottom. Two of them say what the
  app is *not* (no picture-support tool, no chore chart). No school system is
  named: reading a Skola24 or SchoolSoft printout has not been tried as such,
  so no page claims it. Nothing has been measured — whether they rank is not
  known and will not be for weeks.
  Five more the same day, at the owner's request, on the same rules:
  `/sa-laser-du-skolschemat` (how to read a timetable: odd and even weeks,
  half classes, the small times in the corners — the second page that is
  useful without the app), `/skriva-ut-skolschema`, `/dela-klassens-schema`
  (written for a mentor or a class parent; what the share link carries and
  does not is taken from the share dialog's own words), `/fargkoda-skolschemat`
  and `/skolschema-i-mobilen` (which says plainly that there is no app, and
  that editing is quicker on a larger screen). Ten in all; the start page
  lists them in two rows at the bottom.
- **Limits** live in `src/lib/plans.ts`, as in the other apps. There is one
  plan, and its 200-schedule ceiling is a guard, not a paywall.
- **The activity log** records that something happened and how big it was
  ("saved, 35 lessons"), never what was on the sheet or whose it was. It is
  also the first counting this app has had.

**Checked on a laptop against the dev database**, with two throwaway accounts
given sessions directly in the database (no sign-in method is set up locally):
save, list, open, update, copy, delete; one account reading, overwriting,
copying and deleting the other's schedule (refused every time, and the
schedule untouched); deleting an account (user and session gone); the editor's
button through Spara → Sparat → Spara ändringar; the question before an unsaved
schedule is replaced; the automatic save on `/?spara=1`. And a production build
with no database settings, run for real: front page as before, no account
links, `/login` and `/scheman` redirecting away.

**On the live site, 22 Nov 2026:** it reports accounts as on, the login page
offers Google, "Mina scheman" and the saved-schedule routes refuse a visitor who
is not signed in, and the owner signed in with Google for real. **Not checked
by anyone but the owner:** saving and opening on the live site. **Not set up:**
the emailed link (it needs a sending domain), and Google keys on a laptop, so
local sign-in still means putting a session in the dev database by hand.

Three things worth knowing before touching this:

- **`updateMany` throws at run time** ("Transactions are not supported in HTTP
  mode"): the Neon HTTP driver has no transactions and Prisma makes one. It
  typechecks and builds. Use `update` with the owner in `where`.
- **A page that asks who is signed in must be rendered per request.**
  `currentUserId()` calls `connection()` for that. Before it did, `/scheman`
  was built once at deploy time with nobody signed in, and would have sent
  every signed-in person back to the login page — in production only.
- **On a laptop, new rows are stamped an hour ahead** (local time written as
  if it were UTC, on insert but not on update), so a schedule saved again can
  sort below one made in the last hour. Vercel runs in UTC and does not have
  this. The other two apps' dev databases will show the same.

Installing the database and sign-in libraries tried to move the other two
apps' versions of them; they are pinned here to the exact ranges RecipeBookMaker
uses, and the lockfile gained seven lines and changed none.

How it went live, for the next app that does this: the tables were created in
`production` with `npx prisma db push` and that branch's connection string;
`DATABASE_URL`, a new `AUTH_SECRET`, `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set in Vercel for Production only. The Google
sign-in client lives in the Google Cloud project "Schedule Maker" under the
clavos.se organisation — its own project, not ChordSheetMaker's, so the
sign-in screen carries this app's name. That name is "Schedule Maker", the
owner's choice, while the site calls itself Fixa schemat. When
`fixaschemat.se` is live the client needs that address added as a redirect.

**There is a privacy page, `/integritet`, since 22 Nov 2026**, and it describes
the code: what happens to a photo, a PDF, a shared link and a saved schedule,
what an account holds, which companies handle it and how to delete it. Every
sentence was checked against the code that day, and two against the live site
(a visitor who is not signed in gets no cookie from any page; no script or font
is loaded from another company). The comment at the top of
`src/app/integritet/page.tsx` lists what should send you back to it.

What it has to admit, and what would let it say less:

- **An account keeps more than it needs.** The sign-in library stores the name
  and picture Google sends and Google's tokens for that sign-in, and none of
  them is used. Dropping them is a small change to `lib/auth.ts`, but it is a
  change to sign-in, which can only be tried for real on the live site.
- ~~**The server is in the United States.**~~ **Moved to Frankfurt on 22 Nov
  2026.** Nothing said where Vercel should run the functions, and the live
  site's response headers showed them in US East (`x-vercel-id: arn1::iad1::…`,
  in at Stockholm, handled in Washington). `apps/schedulemaker/vercel.json` now
  names `fra1`, and the same header shows it for every route; accounts, a PDF
  and a text read were tried from there. Next's `preferredRegion` is not the
  way: its documentation says Vercel honours it only for the edge runtime.
  What still leaves the EU is the reading itself, which Google does where
  Google chooses, and the page says so.

Not built: the paid plan, any email other than the sign-in link, an admin view
of the activity log.

### Plus: a second plan (22 Nov 2026)

The owner's idea: people who make schedules for others — a teacher, a coach,
whoever runs the after-school club — might pay for more. Started small, with
Stripe left for later on purpose. What exists is the machinery and two
features: more styles, and the link in the section after "Sharing with the
class". The checkout came on 26 Nov 2026 and is switched off until its settings
exist — see "Selling Plus" below.

- **Two plans, in `src/lib/plans.ts`**: Gratis and Plus. `planFromUser()` puts
  an account on Plus if its `plan` column says so (what checkout will set), or
  if its address is in the server setting `PLUS_EMAILS`, a comma-separated
  list. That setting is how the owner and anyone trying it get Plus today,
  without touching the database.
- **The first Plus feature: three more styles** — Hav, Lavendel and Grafit, marked
  `plus` in `lib/themes.ts`. They are built exactly like the free ones; what
  is sold is more to choose from, not a better sheet. In step three they sit in
  the row with a padlock for anyone not on Plus, and pressing one says what it
  is and leads to the Plus page. The start page's picker showed the free ones
  only until 6 Dec 2026 — see "Every style on the start page" below.
- **The lock is on the server**: `withinPlan()` in `lib/auth.ts`. A sheet
  saved or printed in a Plus style by an account that is not on Plus is saved
  or printed in the default style instead. The padlock in the picker is a sign
  on the door. Printing with the browser's own dialog cannot be stopped and is
  not tried.
- **The Plus page, `/plus`**, says what Plus includes and marks what exists
  ("Finns nu": the styles and the link) from what does not ("Kommer":
  sending the schedule to a list of addresses). While Plus is not for sale it
  says so more than once, and its button, "Jag vill ha Plus", writes
  one `plus_interest` row to the activity log for the signed-in account. That
  is the count of who wants it, and — because it is tied to the account — a
  list of who to tell. Once Plus is for sale the same place holds the price and
  the buy button instead.
- Mina scheman says which plan the account is on. The privacy page mentions
  the plan and the interest row.

**Checked on a laptop:** the three styles and their drawings on screen; the
padlock and its note; the picker with the plan simulated as Plus; a Plus style
sent to `/api/pdf` without Plus coming back in the default style; the interest
route refusing a visitor who is not signed in. **On the live site, 23 Nov 2026:**
the owner added his address to `PLUS_EMAILS` and confirmed that his account
is on Plus. **Still not checked by anyone:** the interest button, and saving
or printing in a Plus style.

To see how many want Plus, until there is an admin view: count the rows of
type `plus_interest` in the production `ActivityLog`.

Not built: the "Kommer" feature, and telling the people who pressed "Jag vill
ha Plus" that it now exists.

**Every style on the start page (6 Dec 2026).** The owner wanted all the
styles in sight of every visitor, the Plus ones too, so that the better ones
are seen and wanted; and the choices themselves made better looking. Until
then the start page's picker showed the free ones only, as names with a dot.

- **Each style is a small picture of itself** (`StylePic` in `Landing.tsx`):
  its paper, a heading, the five days over its rule and a week of lessons.
  It wears `data-theme` as the sheet does, so a plain style needs nothing
  there; the ones that are more than their variables (Regnbåge, Klippbok,
  Sport, Retro, TV-spel, Robot, Lekfull) have a line or two each in
  `globals.css`. The lessons have the same colours in every picture, as on
  the sheet. No text in them, so no style's typeface is fetched for a picture.
- **Two rows with a label each** (both open at first; see further down for
  what became of that), "Ingår gratis" and "Ingår i Plus", read from
  the `plus` mark in `lib/themes.ts` — moving a style from one plan to the
  other is still that one word. The Plus row has a padlock on each picture
  and a link to the Plus page, for anyone not on Plus. On a site without
  accounts only the free ones are shown, without labels, as in step three.
  Whether the site has accounts is passed in from `app/page.tsx`, so the
  Plus row is in the page as it arrives. The first version waited for
  `/api/me` like everything else about accounts, and on the live site the
  page came with nine styles and grew by a row a moment later.
- **A Plus style can be tried on the example by anyone.** Seeing it is the
  point. It is kept inside `Landing` (`trying`) and not handed up, so what
  the visitor's own schedule will wear stays the last style that was theirs
  to choose, and the line under the pictures says so: "Stilen ingår i Plus.
  Utan Plus får ert eget schema stilen Krita." `SchedulerApp` checks once
  more where the example's look is carried to a new schedule, and
  `withinPlan()` is still the lock.
- **On a phone the example stays in sight** while the styles are scrolled
  through (`position: sticky`, one column, held upright, 560px or taller).
  Seventeen pictures are taller than a phone, and without it a style was
  pressed with the example out of sight.

**Checked on a laptop, in a headless Chrome:** the panel at 1280 and 390px;
each kind of visitor pressing a style and then having a made-up schedule read
— not signed in and on the free plan a tried Plus style did not follow to the
editor and the last free one did; on Plus it followed and there were no
padlocks. **Not checked:** a real phone, Safari and Firefox (the sticky
example and `:is()` in the pictures' rules), and a site without accounts.

**Five free, and the rest behind a button (later the same day).** The owner
decided what had been left open, and changed his mind about showing
everything at once:

- **Five styles are free: Papper, Krita, Skymning, Äng and Godis.** The other
  twelve are Plus. Skolbok, Klassisk, Lekfull and Regnbåge are the four that
  moved; in `lib/themes.ts` that is the word `plus` on each, and everything
  that locks or counts reads it from there. A schedule already saved in one
  of the four opens, saves and prints in Papper for an account without Plus
  (`withinPlan()`). One that is open in a browser keeps its style on screen
  until another is chosen — nothing on the page takes it away, as nothing
  did before for someone whose Plus had ended.
- **The start page shows the five, and "+ Visa fler stilar"** — his wording —
  folds the twelve out under a label, "Ingår i Plus", with the padlocks and
  the link. They start folded in for everyone, also for someone on Plus:
  whether a visitor is on Plus is known a moment after the page is drawn,
  and a panel that opened itself then would be the page growing under the
  pointer again. Folding them in puts back a style that was only being
  tried.
- Five across for the free ones and six for the Plus ones (four on a phone),
  so that neither ends on a row with one picture in it.
- The guides counted "nio stilar utan kostnad" in two places and named
  Klassisk and Skolbok as free in a third. The count is now
  `FREE_COUNT_IN_WORDS` from `lib/themes.ts`, and the sentences name
  styles that are free. The Plus page already counted for itself.

**Checked on a laptop, in a headless Chrome:** folded in and out at 1280 and
390px; a tried Plus style not following to the editor for a visitor who is
not signed in or is on the free plan, and following for one on Plus; the
guides' sentences. A fault found there: on a phone the five small pictures
were wider than their buttons and lay over each other, because a box with a
set shape is never made lower than its content. **Not checked:** a real
phone, Safari and Firefox, a schedule saved in one of the four moved styles
being opened by an account without Plus, and step three's row of swatches
with twelve padlocks on it.

**Worth knowing:** the note that a locked style shows in step three still
says that Plus cannot be bought yet. With twelve of seventeen styles locked
far more people will read it, so it should be true.

**Five styles for work (later still the same day).** The owner asked for
five that are "för vuxna och seriösa" — "kontor, business", and "kanske för
sjukhus, kommun, företag". Twenty-two styles now, seventeen of them Plus.

- **Kontor, Business, Vård, Kommun and Minimal** (`office`, `business`,
  `care`, `civic`, `minimal`; marked `work` in `lib/themes.ts`). All Plus:
  his decision earlier in the day was five free and the rest Plus, and these
  were not said to be an exception. Plain faces, nearly straight corners, one
  quiet colour each. They are told apart by what stands over the days: small
  navy capitals over a ruled line; white capitals on a near-black bar with a
  line of brass under it; pale green pills and no rule; a serif over a double
  rule in wine red; small grey capitals over a hairline, with the header set
  to the left. The heading is set closer than in the other styles, where its
  wide spacing is a child's poster.
- **The lessons keep the glossary's colours**, as in every style. A rota
  comes out in the same pastels as a school week. Muting them per style was
  left alone: "the peach one is maths on any paper" is what the colours are
  for, and anyone can change a subject's colour.
- **A face for three of them: Inter**, fetched only by a sheet that asks for
  it (`preload: false`, like Retro's and Sport's). Without it Kontor,
  Business and Minimal would be in Arial on Windows, which Grafit already
  is. Vård is in Lexend and Kommun in Lora, both loaded before.
- **Each has a drawing**, in the same line as the others but of a thing on a
  desk: a desk calendar, a briefcase, a heart with a pulse across it, a town
  hall, a clock. No cross for Vård — a red cross is not anybody's to use.
- **On the start page they are a set of their own**, under "För jobbet",
  after the twelve: a rota-maker should not look for Kontor between a robot
  and a rainbow. Five across on a phone, with smaller padlocks, so that the
  fifth is not alone on a row. In the editor they are five more dots at the
  end of the row.
- Ink-saving: Business loses its bar and Vård its pills.

**Checked on a laptop, in a headless Chrome:** each of the five on the start
page's example, in colour and ink-saving, with the right face loaded and no
lesson's text overflowing; the panel at 1280 and 390px; the editor's row of
twenty-two dots at both widths; and a PDF from the local server in Business
and in Minimal for a test account on Plus (the bar prints), and in Papper
for a visitor without Plus who asks for Business. **Not checked:** a real
phone, Safari and Firefox, paper out of a printer, portrait and A3, and a
schedule with two weeks.

### Selling Plus (26 Nov 2026)

**Switched on 12 Dec 2026.** The owner activated the "Fixa schemat" Stripe
account, added the Swedish tax registration, made a yearly price with tax
included and a webhook endpoint, and put the three settings in Vercel; the
deployment after that sells Plus. Seen on the live site, signed out: the Plus
page prints the price it read from Stripe, the webhook address refuses a call
without Stripe's signature, and checkout and portal refuse a visitor who is not
signed in.

**A purchase in live mode, the same day**, by the owner with his own card:
Stripe's checkout showed the product, the yearly price and 25 % VAT included;
paying led back to the Plus page with Plus on and the renewal date; "Hantera
abonnemang" opened the portal, and after cancelling there the page said the
subscription was ended and until which day Plus lasts. The way back from the
portal carries no session, so that last change can only have come by the
webhook: Stripe's deliveries reach the live address. The owner then ended the
subscription at once in Stripe's dashboard, with a refund, and the Plus page
went back to offering Plus for sale — the end of a subscription takes Plus
away. **Still not seen:** a card that fails at renewal, a subscription running
out by itself at the end of its period, and deleting an account that has one.

**The Plus page, state by state (12 Dec 2026).** The owner asked for every
text and button around Plus to be clear before and after a purchase and before
and after a cancellation. What changed:

- **The price and the way to pay come first**, in a box of their own above the
  list of what is included, and the button is there a second time below the
  terms. Before, the price was the last thing on a long page.
- **The button says "Köp Plus"** (it said "Skaffa Plus") and "Öppnar kassan…"
  while Stripe's address is fetched. Signed out it is "Logga in för att köpa
  Plus", and the login page reached that way says why an account is needed
  instead of saying that one is not.
- **The terms are a list**, "Bra att veta innan du köper": renews by itself,
  ended on the page at any time, 14 days' right of withdrawal, card at Stripe,
  what "Kommer" means, and what happens to one's schedules afterwards. The
  same promises as before, none added.
- **Each state of a subscription says what holds and what to do**: renewing
  (the date), cancelled (until which day, that nothing more is charged, what
  happens to the schedules, and that it can be taken back), a failed card,
  unpaid, and Plus given without a purchase. The line beside "Hantera
  abonnemang" says what Stripe's page is for in that state.
- **After paying** the thank-you box has two ways on, "Till mina scheman" and
  "Gör ett nytt schema". If Stripe has not confirmed the payment yet the page
  says so and shows no buy button — it used to show both.
- **Backing out of the checkout** lands on `/plus?avbrutet=1`, which says that
  nothing was charged.
- Mina scheman says that deleting the account ends a paid subscription without
  a refund for the time left, which is what the code does.
- **A fault found on the way:** on a phone the row of seventeen style dots was
  wider than the screen and pushed the whole list of what is included out past
  the edge. It has been there since the five styles for work were added. The
  dots wrap now.

Checked on a laptop against the dev database, with a test account written
into each state (made-up ids, dates in the future, nothing bought), at 1100
and 390 px: signed out, Gratis, backed out, just paid, renewing, cancelled,
card failed, unpaid, given, paid but not confirmed, and the login page. Not
checked: that Stripe's portal really offers to take a cancellation back, which
the page now says it does — it is what the portal does by default, but nobody
has pressed it; the pictures in Mina scheman, the locked-style box and the
login page with Google switched on, where only words changed.

What follows was written when it was built and tried against Stripe's sandbox
from a laptop, before it was switched on. The Plus page sells Plus where three
server settings exist and asks who wants it where they do not.

- **The three settings**, all or none (`sellingEnabled` in `lib/stripe.ts`):
  `STRIPE_SECRET_KEY` (from this app's own Stripe account — each of the
  three products has one, so a buyer's receipt carries the right name),
  `STRIPE_PRICE_PLUS` (a recurring price made for this app) and
  `STRIPE_WEBHOOK_SECRET` (of an endpoint made for this app, at
  `/api/stripe/webhook`, listening for `customer.subscription.created`,
  `.updated` and `.deleted`). The webhook secret is required on purpose:
  without it a payment would go through and nothing would tell the app when it
  stopped.
- **The price is not in the code.** The page reads the amount and the period
  from the Stripe price and prints that ("49 kr per månad"), so what is shown
  cannot differ from what is charged, and the owner sets or changes it without
  a deployment. It says "inklusive moms" only if the price's tax behaviour is
  "inclusive" — make the price that way. If Stripe cannot be asked, the page
  says Plus cannot be bought right now and shows no button.
- **One rule for what a subscription does to an account**,
  `applySubscription` in `lib/subscription.ts`. Paying (`active`,
  `trialing`, or `past_due` while Stripe retries a failed card) is Plus.
  Ended is Gratis and forgotten. Not paying but not ended (`unpaid`,
  `paused`) is Gratis with the subscription remembered, so the page can say
  what is wrong and no second one is bought beside it. It always asks Stripe
  what the subscription looks like now and ignores what the event said,
  because events arrive out of order. A subscription to any other price, and
  late news about a subscription the account has since replaced, change
  nothing.
- **Three things bring it news**, and all three call that one rule: the
  webhook; the buyer landing back on `/plus?klart=<session>`, so Plus is on
  before the webhook gets there; and `refreshIfStale`, run when a signed-in
  account is looked up — if it is on a paid plan whose period ended more than
  a day ago, Stripe is asked. The last one is what takes Plus away when a
  webhook is lost for good.
- **"Hantera abonnemang"** opens Stripe's customer portal: ending the
  subscription, changing card, receipts. What it offers is set in the Stripe
  account, under Customer portal. Someone who cancels keeps Plus to the end
  of what they paid for; the page shows the date.
- **Deleting the account** deletes the customer at Stripe first, which ends
  the subscription at once. If that fails while a subscription is on record,
  the account is not deleted and the person is told — otherwise a card would go
  on being charged for an account that no longer exists.
- **A link made on Plus keeps working** after the account leaves Plus; it can
  be turned off but not made again. Unchanged from before.
- **The page's own wording is the terms**: renews by itself until ended, ended
  on the page at any time, Plus kept for the paid period, 14 days' right of
  withdrawal by writing to the contact address. No trial period. The privacy
  page names Stripe and what is kept about a payment.

**How it was tested.** The only Stripe key in the repository's `.env` files
is a live one, so nothing could be tried against Stripe. `STRIPE_API_BASE`
(read only outside production) points the client at a stand-in instead: a few
lines of local server that answer the six calls the app makes. Against that
and the dev database, 58 checks passed: the page before buying; starting a
purchase; a signed-out visitor, a wrong webhook signature and another
account's session all refused; Plus on at once on the way back, and by the
webhook alone; cancelling and taking it back; a failed card that is retried, a
stale event, a subscription left unpaid and then paid; the end; buying again;
another price; a lost webhook; deleting the account with and without a
subscription, and with Stripe unreachable. Looked at in a browser at laptop
and phone width.

**Then against Stripe itself, 26 Nov 2026**, in the sandbox of the new
"Fixa schemat" account, from a laptop, with a test price of 49 kr a month
(a figure for the test, not a decision). Stripe cannot reach a laptop, so its
events were fetched from the sandbox and handed to the local webhook as they
came. What was seen:

- The page read the price from Stripe. "Skaffa Plus" opened Stripe's own
  checkout, in Swedish, with the account's address filled in.
- Paid with the test card 4242…: back on the Plus page with Plus on and the
  renewal date shown. The `created` event arrived a few seconds later and
  changed nothing; the start is in the log once.
- "Hantera abonnemang" opened Stripe's portal, in Swedish. Cancelling there
  ends the subscription at the end of the paid period, which is what the Plus
  page promises; the page then said until which day. Nothing had to be set up
  in the portal for this.
- The subscription ended: Plus gone, the subscription forgotten, the customer
  kept. Bought a second time with the same customer.
- Deleting the account with a running subscription removed the customer at
  Stripe and ended the subscription; the two receipts stayed there.

**What that test found: no VAT.** Both receipts say 49 kr, of which 0 kr tax.
Stripe Tax works out tax only for countries where the account has a tax
registration, and the sandbox has none. The checkout and the page both say the
price includes VAT, so before anything is sold the live account needs Sweden
added under Tax → Registrations, or the receipts will show none.

**Still not checked by anyone:** a card that fails at renewal (it needs
Stripe's test clock); Stripe delivering an event to the live address with its
own signature; anything in live mode with a real card.

**Before switching it on:**
1. Activate the "Fixa schemat" Stripe account (company details, bank).
2. Add the Swedish tax registration there — see above.
3. Decide the price and make it in live mode: recurring, SEK, tax behaviour
   inclusive.
4. Make the webhook endpoint in live mode for the site's address,
   `/api/stripe/webhook`, with the three `customer.subscription` events.
5. Add the three settings in Vercel and redeploy — a setting takes effect only
   in a deployment made after it was added.
6. Read the wording on `/plus` and `/integritet` once as the seller: it
   promises a refund within 14 days and names the contact address.

The box a locked style opens in step three said until 12 Dec 2026 that Plus
could not be bought yet. That sentence would have been wrong the day selling
was switched on, and the editor is a client component that does not know which
it is, so the box now only points to the Plus page, which does.

To try it again on a laptop: `apps/schedulemaker/.env.local` (not in git)
holds the sandbox key, the test price and a local webhook secret. With that
file in place `npm run dev:schedules` sells Plus against the sandbox; without
it, the page asks who wants Plus.

### Sharing with the class (20 Nov 2026)

Everyone in a class is sent the same sheet, so one parent's finished schedule
is worth something to the other twenty-five. Step three has **Dela med
klassen**, which makes a link; whoever opens it gets a copy to put their own
child's name on.

**The schedule is in the link, after the `#`.** A browser does not send that
part to the server, so there is still no schedule on our side, no route besides
`/api/read`, and nothing in a log. That is the whole reason it is built this
way rather than as a stored share page like ChordSheetMaker's. The payload is
compact JSON, deflated in the browser and base64url-encoded
(`src/lib/share.ts`): an invented 7A week of 38 lessons with fourteen named
teachers came to about 1,300 characters.

What travels and what does not is decided in `toWire()` and explained at the
top of that file:

- **Goes:** class, school, days, times, subjects, teachers, rooms, notes, the
  names in the glossary, and any colour that is not the default.
- **Stays:** the banner ("Elins schema"), every choice made (all options come
  back as open questions — one child's German is not the next child's), and
  the style, paper and switches. The dialog lists this with the sheet's own
  words before the link is copied.

Opening a link: with no schedule in the browser it opens straight into step
two with a strip saying what to do. With one already there it asks first,
because there is room for one schedule and the link would replace it. Either
way the `#…` is removed from the address afterwards.

**A link is written by whoever sent it, so nothing in it is trusted.**
`fromWire()` caps sizes and counts, caps the unpacked size while inflating,
accepts a colour only as six hex digits, and refuses codes like `constructor`
that a plain-object glossary would answer to. A link that cannot be read gives
a message and leaves the current schedule alone.

Not done, and worth knowing:

- **Untested on a real phone.** The share sheet button ("Skicka länken") only
  appears where `navigator.share` exists, which the preview pane does not have.
  Whether a 1,300-character link survives each chat app was not tried either.
- **Nothing counts how often it is used** — the app has no measurement at all.
- **No unit tests**, like the rest of the app. `packSchedule` / `unpackSchedule`
  are pure and would be the first thing worth one. The checks made were by hand
  in a browser: round trip, an existing schedule, seven kinds of broken link.
- Anyone holding a link can read the schedule in it. The dialog says so.

### A link that always shows the latest version (23 Nov 2026)

The second Plus feature, and the one the owner judged worth most to someone
who makes schedules for others. The copy-in-a-link above is frozen when it is
sent: move a lesson to another room and every family has the old room. This
link holds a token instead; whoever opens it sees what was saved last.

**What it is called (12 Dec 2026).** To a visitor it is "en egen webbsida för
schemat", not "en länk som alltid visar senaste versionen". The owner's
objection to the old words: they describe the mechanism, and people take a
shared link to be a file. What they get is a page that is always up to date,
so that is what the Plus page, the privacy page, the share dialog, the guide
and the API's refusal now say. The link is still called a link where it is the
thing being copied or turned off.

**A PDF from the page (12 Dec 2026).** The owner's picture of what a buyer
gets: a teacher sends out "Klass 7A höstterminen 2026" and every family can
download exactly that schedule. The page had "Skriv ut" and "Gör ett eget av
det här"; it now has a PDF button between them. It is called **Ladda ner PDF**
there, not "Skapa PDF" as in the editor — the owner's remark the same day:
whoever opens the page was sent a finished schedule and is fetching it, not
making one. Seen on the live site after the deployment: the service answered
with a one-page PDF for a real link, in about a second.

- The button sends `/api/pdf` the token and nothing else (`{ "link": … }`).
  The server prints the schedule stored behind it. That is the point of doing
  it by token: `/api/pdf` puts a schedule *sent* by someone signed out through
  `withinPlan`, which takes a Plus style away — a parent would have got the
  teacher's schedule in the default style. Read from the link it is printed as
  the page shows it, the same rule as the page itself (`cleanState`, no plan
  check: the owner's plan decided what could be saved). It is also the latest
  version even in a tab left open since last week.
- A token that matches nothing gives 404 and the page says the link shows no
  schedule any more. The same rate limit as every other PDF.
- No picture drawn in the browser if the server cannot, unlike in the editor:
  the page says to use "Skriv ut" and "Spara som PDF".
- On a phone the three buttons share one row with shorter labels ("Gör ett
  eget", "PDF", "Skriv ut"). Wrapped, the bar was 143 px tall at 390 px wide;
  now 94.
- Checked on a laptop against the dev database, signed out, at 1280 and
  390 px: a schedule saved in the style Business, the file downloaded by the
  button, one A4 landscape page in that style with the heading; the same
  schedule *sent* signed out still loses the style; an unknown token, a
  malformed one and a turned-off link all give 404. **Not checked:** on
  Vercel, where the browser is the packaged one; a real phone; Safari.

- **Where:** the share dialog in step three now has two halves. "Dela en kopia
  med klassen" is the old link, unchanged. Under it, "En länk som alltid är
  aktuell" (`components/LiveLink.tsx`). It says which state it is in: not on
  Plus (leads to `/plus`), on Plus but not saved (a save button — there is
  nothing to show until then), saved (make the link), or on (the address, copy,
  and an armed "Stäng av länken"). With unsaved changes it warns that the link
  still shows the saved version.
- **The address is `/s/<token>`** (`app/s/[token]/page.tsx`): the sheet as
  saved, in its style, read-only, with "Skriv ut" and "Gör ett eget av det
  här". The second hands the schedule to the editor the way a shared copy
  arrives — no name across the top, choices open again. The page is never
  cached and is marked noindex.
- **The table is `SharedLink`** (token, scheduleId, createdAt), one per
  schedule, deleted with its schedule or account. It is a table of its own
  rather than a column on `Schedule` on purpose: code that asks for a missing
  column breaks every query on that table, and a missing table only breaks
  the links. `GET /api/schedules` reads it separately and carries on without
  it, so Mina scheman never depends on it.
- **The rules** are at the top of `lib/linkDb.ts`: the token is 128 random
  bits; only the owner makes or removes a link, and only Plus may make one
  (`PLANS[plan].features.liveLink`, checked in the route); turning one off
  needs no plan, so nobody is left with a link they cannot close; looking one
  up returns the sheet and when it was saved, nothing about whose it is. A
  token that matches nothing gets one message whether it never existed, was
  turned off or lost its schedule. A database that cannot be reached gets a
  different one, so nobody is told a working link is gone.
- **Unlike the copy, this shows the heading** — the child's or the class's
  name, as saved. The dialog says so before the link is made, and so does
  section 4 of the privacy page.
- Mina scheman marks a schedule that has a link ("Delas med länk"). Making and
  removing a link are written to the activity log (`link_created`,
  `link_removed`), without the token.

**Decided, and worth revisiting when Plus is sold:** a link made on Plus keeps
working if the account later leaves Plus; its owner can still see and close
it but cannot make new ones.

**Checked on a laptop, 23 Nov 2026:** the page the link opens, shown with an
invented schedule through a temporary page (desktop and phone width); "Gör ett
eget" arriving in the editor; every state of the dialog with the account and
the link routes simulated in the browser; the two messages for a token that
matches nothing and for a database that does not answer. **And through the
dev database, the same day**, with two throwaway accounts: making a link;
pressing again giving the same one; opening it signed out, in a Plus style;
a saved change showing at once; a visitor, a free account and another Plus
account all refused, the last also unable to see or close it; an account that
left Plus still seeing and closing its link but not making a new one; a
turned-off link and a deleted schedule's link both showing nothing, and no row
left behind; a copy of a schedule having no link; the tag in Mina scheman; the
activity log holding both events and no token. **Not checked:** on a real
phone, or printing from the page the link opens. **On the live site, 23 Nov
2026:** the owner made a link on his Plus account and confirmed that it works.

### Skapa PDF (20 Nov 2026)

Step three has **Skapa PDF** beside Skriv ut: one press, one file, no dialog.
The print dialog can save a PDF too, and still does, but it looks different in
every browser and on a phone most people never find it.

It is made in the browser (`src/lib/sheetPdf.ts`), so the schedule still goes
nowhere. A copy of the sheet is laid out at the paper's width, drawn to a
canvas with `html2canvas`, and placed on one page of the chosen size with
`jsPDF`. **So this PDF is a picture of the sheet**: 600 dpi on A4 and about
420 on A3 (about 400 on a phone, see `PIXELS_TOUCH`), around 1.4 MB, and its
text cannot be selected. It was 290 dpi for its first hour, which is fine on
paper and visibly soft on a screen once you zoom. The picture is a JPEG at
quality 0.95: side by side with a lossless one, enlarged, they could not be
told apart, and the PDF library packs a PNG so slowly that the sharper file is
also the faster one (1.8 s against 3.4). The dialog's PDF is the vector one. Part 2's point stands — a press-ready file still needs a real
browser doing the printing.

It fits the page the way print does: if the sheet is taller than a page it is
laid out wider by the same factor, so the picture is the paper's shape with
nothing cut off.

Two things the canvas library does differently from the browser:

- It lifts each SVG out as an image with its computed styles on it. A
  *positioned* SVG then moves itself out of its own frame, which is why the
  style's illustration was missing until `unpinDrawings()` gave it a wrapper.
  Any new absolutely placed drawing on the sheet gets the same treatment
  automatically, but check it.
- It has no `text-overflow: ellipsis`. Text that the sheet cuts with "…" is cut
  without it in the PDF.

Checked in a browser on a laptop: Papper, Skymning, Lekfull and Godis, A4
landscape and portrait, ink-saving, and a schedule that shrinks to 78%. **Not
checked:** A3, a real phone (iPhone Safari above all, where both the canvas and
the download behave differently), and the file on paper.

### A vector PDF, printed on the server (20 Nov 2026)

The picture PDF above is not as sharp as a real one, and the owner wants a
real one from a button. Only a browser's own print engine makes that, and a
page may not call it without the dialog. So the browser runs on the server:

```
Skapa PDF  →  POST /api/pdf  { schedule, glossary, theme, paper, ink, … }
           →  cleanState()            checks it as if a stranger wrote it
           →  headless Chromium       puppeteer-core; @sparticuz/chromium on Vercel
           →  opens /print            this app's own page: ScheduleSheet + PrintFit
           →  page.pdf()              the same thing as "Spara som PDF"
           →  the PDF, and the browser is closed
```

`/print` is the point: it is the same sheet component and the same fit as step
three, so there is still one layout. Part 2 said the renderer has to be a
browser; this is that, without the press.

**Privacy.** This is the second thing sent to the server, after the photograph,
and it is treated the same: held in memory for the seconds it takes, written
nowhere, never logged. The front page says so, in the paragraph under "Ert
schema stannar hos er"; that sentence belongs to the switch below.

**State on 20 Nov 2026: on.** `PRINT_ON_SERVER` in `components/SchedulerApp.tsx` is `true`.
It shipped off first, was tried on the live site, and was switched on the same
day. Setting it to `false` sends everyone back to the picture.

- **Checked on Vercel:** all eight styles on A4 landscape, each one page, no
  images, text selectable, 115–180 kB, 1.5 s warm and 5–6 s from cold.
- **Checked on a laptop**, where the route uses the installed Chrome: portrait,
  A3 and ink-saving as well; the button gets the server's PDF, and gets the
  picture when the server call is made to fail. The 30-second limit on waiting
  for the server was not waited out.
- **Not checked:** a real phone, and what a month of this costs. Every PDF
  starts a browser; the route allows twenty per quarter-hour per address, and
  like `/api/read` that limit is per server instance.
- **Fonts.** The server's browser has one font, Open Sans. The three web-font
  styles bring their own display face (Lora, Caveat, Lexend); everything else —
  times and names in every style, and the headings of Papper, Krita, Skymning,
  Äng and Godis — is Open Sans in the PDF, whatever the parent's own device
  showed. The owner looked at it and took it as it is. The sheet refits itself
  for the font, so nothing overflows; it is the same from every device, which
  the screen is not. More fonts can be shipped if a style should keep its
  character: anything in `/tmp/fonts` when the browser starts is found.
- **A print bug this turned up, fixed in `PrintFit`:** a sheet shrunk to fit
  kept the paper's width and so came out narrower than the page — on a white
  style invisible, on Skymning a white strip down the right-hand side. It was
  in "Skriv ut" all along. The sheet is now laid out wider by the factor it is
  shrunk by, and the page behind it takes the sheet's colour.
- **Installing `puppeteer-core` moved two shared packages** in the lockfile:
  `ws` 8.20.0 → 8.23.0 and `zod` 4.3.6 → 4.6.7. Both are inside the ranges the
  other two apps ask for, and ChordSheetMaker uses `zod` in its MCP server.
  Their typechecks, unit tests and builds passed with them.
- `next.config.ts` names the Chromium files for the function
  (`outputFileTracingIncludes`); without that it works locally and fails only
  when deployed.

### Code map

| File | What it holds |
| --- | --- |
| `components/SchedulerApp.tsx` | All app state: schedule, glossary, theme, ink, icons, illustration, paper, mode. Rendered as the start page by `app/page.tsx` and as the editor by `app/schema/page.tsx` |
| `components/SiteHeader.tsx` | The bar across the top of every page |
| `components/SavedBar.tsx` | The row above a saved schedule in the editor: where it came from, and two tabs |
| `app/api/read/route.ts` | Reading a photo or a text. Model call, limits, no storage |
| `lib/pdfPage.ts` | A PDF's page drawn to a picture in the browser, with pdf.js fetched from `/pdfjs/` on first use |
| `scripts/copy-pdfjs.mjs` | Copies pdf.js into `public/pdfjs/` before every dev and build run |
| `components/Landing.tsx` | Front page. Hero is a real sheet from `lib/sample.ts`; the faults section pins six numbered faults on the same week as the school printed it |
| `components/ScheduleSheet.tsx` | The sheet, plus `useFitCards` |
| `components/PrintFit.tsx` | Whole-sheet measurement → print `zoom` |
| `components/FitToWidth.tsx` | Screen-only scaling, `transform`, never print |
| `components/GlossaryPanel.tsx` | Codes → words and colours |
| `lib/glossary.ts` | Name/colour mapping, the palette and each subject's own colour, `isBreak`/`isMeal` |
| `lib/readSchedule.ts` | Prompt and parser |
| `lib/share.ts` | A schedule packed into a link and read back out of one |
| `lib/sheetPdf.ts` | The finished sheet drawn to a one-page PDF, in the browser |
| `app/api/pdf/route.ts` | The finished sheet printed to a vector PDF by a browser on the server |
| `app/print/page.tsx` | The page that browser prints: the sheet and nothing else |
| `lib/sheetState.ts` | Paper sizes, the state a sheet is made from, and the check on one that arrives from outside |
| `lib/plans.ts` | The two plans and what each may do. The one place that decides |
| `app/plus/page.tsx` | What Plus is; where it is bought and managed, or — where it is not for sale — the button that counts who wants it |
| `lib/stripe.ts` | The Stripe client, whether Plus is for sale here, and the price as Stripe has it |
| `lib/subscription.ts` | What a subscription does to an account's plan. The one place that decides |
| `app/api/stripe/*` | `checkout` and `portal` answer with an address at Stripe; `webhook` is Stripe reporting back |
| `components/PlusBilling.tsx` | The two buttons that lead to Stripe |
| `components/SharePanel.tsx` | The dialog that makes the link and says what is in it |
| `components/LiveLink.tsx` | The second half of that dialog: the Plus link that follows the saved schedule |
| `lib/linkDb.ts` | That link in the database: make, remove, look up by token |
| `app/s/[token]/page.tsx`, `components/SharedView.tsx` | What the link opens: the sheet, read-only, for someone with no account |
| `types/schedule.ts` | The model and its time helpers |

### House rules that bite

- **This repository is public.** No customer names, addresses, revenue or
  `.env`. The sample photographs in `apps/schedulemaker/samples/` are real
  children's timetables, and that folder is gitignored. They must never move to
  `public/` — Next serves that over HTTP.
  - The exceptions are `public/solglantan.webp` and
    `public/manskensskolan.webp`, the photos in the faults section of the
    front page. The parent they belong to rebuilt both with invented schools,
    towns, years and teacher codes before they came here. Only the times are
    real — and for Solgläntan they have to be, because `lib/sample.ts` is the
    same week and the page compares the two. Any replacement needs the same
    treatment, by the person whose child it is — not a blur added afterwards.
- **Read `node_modules/next/dist/docs/` before writing Next code.** This is
  Next 16.2.2 and it is not the Next you remember.
- **`npx tsc --noEmit` and a production build before pushing.** `master` deploys
  to production automatically — which for this app currently means nothing, but
  will.
- Plain CSS on purpose. Print wants millimetres, `@page` and control over what
  breaks where; a utility framework built for screens fights all three.

### Before launch

The three web-font styles (Skolbok, Klassisk, Lekfull) are committed; the
`document.fonts` listeners in `PrintFit` and `useFitCards` refit cards once a
face has loaded. What is still open before this can go live:

- **The Gemini key must be on a paid tier.** On Google's unpaid tier, submitted
  content may be used to improve Google's products, which cannot be squared
  with sending a child's schedule. Since 16 Sep 2026 this app has its own key in
  its own project (it used to borrow RecipeMaker's, which is Tier 1 postpay).
  The new key works — a text read through `/api/read` returned 200 in 3.9 s —
  and its tier is confirmed in AI Studio: project "Schedule Maker"
  (`gen-lang-client-0130998856`), Tier 1, postpay, same billing account. Working
  alone would have proved nothing, since the unpaid tier answers the same way;
  whatever key goes into Vercel must be checked in AI Studio too.
- **Spending is watched, not capped.** `rateLimit` is an in-memory map, so on
  Vercel it is per instance — a brake, not a ceiling. The billing account
  already has a 200 kr/month budget with alerts at 50/90/100/150%, covering every
  project on it, this one included. Google Cloud also offers spend caps that
  pause a project when reached; a Schedule Maker-only cap (around 100 kr) was
  considered on 16 Sep 2026 and deliberately deferred. Revisit if the alerts
  ever fire, or if the read route is abused.
- **Print re-verified for A4 landscape** on 16 Sep 2026 (Chrome, Papper and
  Klassisk): one page each, 297 × 210 mm, all text present, dashed half-hour
  rules visible. It found one fault, now fixed: a short F-6 day left the bottom
  49 mm of the page blank, because the minute had a fixed height sized for a
  longer day. `usePageFill` now stretches the minute to fill the page (floor
  1.08 px, ceiling 2.5); measured after, the same week fills 99% of the page
  and a 07–17 day still prints at the floor, shrunk to 82% by PrintFit.
  Portrait and A3 are not re-verified.
- **For print-on-demand, later:** Chrome embeds the variable web fonts (Lora,
  and presumably Lexend and Caveat) as Type 3 fonts. Fine for a home printer;
  many print vendors reject Type 3, so check the vendor's spec before relying
  on those styles for a press.
- **Touch verified on a real iPhone** on 16 Sep 2026, against the deployed app:
  a photographed högstadieschema read correctly, the week swipes sideways, a
  tapped lesson opens its editor, and choosing a language group works. (The
  preview pane's phone emulation delivers no taps at all, so a real phone is
  the only test of this.) Printing from the phone was not tried.
- **Deployed** to Vercel as its own project, root `apps/schedulemaker`, with
  `GEMINI_API_KEY` as its only environment variable — nothing else in the
  repo's `.env.example` is read by this app. Live at
  https://schedulemaker-sigma.vercel.app/; every push to `master` deploys it.
  No custom domain yet.
- **The live link's table, `SharedLink`, has to be created before its code is
  any use** — `npx prisma db push`, in the dev branch and in production, the
  same way the first tables were made (see "Accounts"). Until it exists in
  production the link cannot be made there and `/s/…` says the schedule could
  not be fetched; everything else carries on. Done in dev and in production on 23 Nov 2026,
  before the code was pushed. Two things went wrong on
  the way and are worth knowing. The dev branch had deleted itself: Neon's
  "Create branch" dialog defaults **Auto-delete to "After 1 day"**, so set it
  to Never. The new one was made with "Branch schema only", so it holds no
  real schedules. And this app's local `.env` had meanwhile come to hold
  another app's connection string. Check which database `.env` points at
  before pushing a schema — a push to the wrong one offers to drop that app's
  tables.

---

## Part 2 — Print-on-demand (a proposal, not a decision)

Nothing here has been agreed. It is written so it can be argued with.

### Why it might be the right revenue path

The app has no account and no subscription, and adding either would cost it the
privacy stance that is currently its best argument. A physical object sidesteps
that: you pay for a thing, once, and the free path stays exactly as free and as
private as it is now.

It also matches the product's own claim. The whole sheet is designed for a
fridge door — the banner is letterspaced so it reads across a kitchen. The
natural object to sell is therefore **not a poster**: it is a magnet, or a
laminated sheet that survives a school year in a hallway.

### What the product could be

Ranked by how well it fits what the app already argues for:

1. **A magnetic A4 sheet.** The literal object the design is for. One per child.
2. **Laminated A4 or A3.** Survives a term on a wall; wipeable.
3. **A3 poster on heavy stock.** Easiest to source; least well matched to use.
4. **A set** — one per child in the family, which is also where the "whose week
   is this?" banner earns its place.

A schedule is worth printing perhaps twice a year, per child, and demand is
sharply seasonal: August–September and January. That argues for a low-friction,
low-price purchase rather than anything with an account behind it.

### The technical shape

**The renderer has to be a browser.** This is the part to get right, and the
reasoning is in Part 1: the layout is produced by measuring text. `useFitCards`
shrinks a card by reading `scrollHeight` against its slot; `PrintFit` reads the
whole sheet. None of that exists as numbers a PDF library could consume.

So the print-ready file should be produced by **headless Chromium rendering the
same React page** — Playwright or Puppeteer, `printBackground: true`,
`preferCSSPageSize: true`. That reuses the entire layout, and what the customer
approved on screen is what the press receives. Any other approach — redrawing in
`pdf-lib`, or rebuilding the sheet in a vendor's template editor — is a second
implementation of the layout that will drift from the first, and the drift will
show up as a wrong timetable on somebody's wall.

Consequences to plan for:

- A server-side render needs the schedule **as data**, or the finished PDF, sent
  to us. Today neither ever leaves the browser. This is the collision.
- Vendors want bleed (usually 3 mm), a safety margin, embedded fonts and often
  CMYK. The sheet is vector text and flat fills, which is the easy case — but
  `@page { margin: 0 }` and a 297 × 210 mm box is a *trim* size, not a bleed
  box. A bleed variant of the page CSS will be needed.
- The self-hosted Google fonts now being added must be embedded in the PDF.
  `next/font` self-hosting helps; verify with `pdffonts` on the output.

### The privacy collision, and how to keep the promise

Ordering a physical object requires, at minimum: the sheet (a child's name,
school and daily movements), a delivery address, and a payment. All three are
things this app currently does not have.

The proposal is to keep the promise **for everyone who does not order**, and to
be narrow and loud about what changes for those who do:

- The free path stays byte-for-byte as it is. No schedule leaves the browser
  unless someone presses "order".
- On ordering, send the minimum: ideally the rendered PDF only, not the
  structured schedule. Retain it only until the vendor confirms the order, then
  delete on a hard schedule — hours, not months — and keep only an order id and
  status.
- Say this on the order screen in the same plain language the rest of the app
  uses. "Vi behöver ditt schema för att kunna trycka det, och raderar det när
  det är skickat" is both true and reassuring; a privacy policy nobody reads is
  neither.
- Payments via Stripe, which is already wired for the other two apps in this
  repo. Never handle card details ourselves.

### Vendors — what to check, before choosing

Candidates worth evaluating: **Gelato** (EU/Nordic local production, order API),
**Printful**, **Printify**. None has been evaluated. The questions that decide
it:

1. Is there a **magnet** or laminated SKU, or only paper posters?
2. Local production in Sweden or the EU — what is delivery time and cost to a
   Swedish address in late August, their busiest month?
3. PDF spec: trim, bleed, colour profile, minimum dpi for the vector case.
4. An API for placing an order and a webhook for status, or only a dashboard?
5. What is the unit cost at quantity one? This product has no bulk.
6. Who is the merchant of record, and who handles a reprint when the press
   smudges a Tuesday?

### Open questions for a human

- Which object — magnet, laminate or poster? This decides the vendor shortlist
  more than anything else.
- Is the sheet the product, or is a **term's worth** the product (a schedule
  plus a blank week planner, say)?
- Does ordering require an account? The recommendation here is emphatically no:
  an email address for the receipt, and nothing else.
- Free path forever, or does print-on-demand eventually subsidise a hosted
  version with saved schedules? The two answers pull the architecture in
  opposite directions and it is worth deciding early.

**Dela straight from Mina scheman (13 Dec 2026).** Sharing a saved schedule
took three presses: open it, go on to step three, press "Dela med klassen".
Each row in Mina scheman now has "Dela" (with the share icon) between
"Öppna" and "Kopiera". It opens the schedule as "Öppna" does, with `?dela=1`
on the address; the editor takes that out of the address, goes to step three
(if nothing is left to choose) and opens the same share dialog as before.
A saved schedule opened with "Öppna" also has "Dela" beside "Skriv ut →" in
step two; a new schedule still shares only from step three. On phones the
row's four buttons are a size smaller so they stay on one line at 360 px and
up; at 320 px "Ta bort" wraps to a line of its own. Checked on a laptop
against the dev database at 1280, 390, 360 and 320 px.

**A switch "Sal och lärare" (13 Dec 2026).** The owner asked for a cleaner
sheet. Step three has a fifth switch, after "Ämnessymboler": on (the
default), room and teacher are under each lesson as before; off, they are
not, and a lesson's note still is ("Ta med gympapåse"). One switch rather
than two, since hiding only the one is rarely wanted. While editing (step
two) they are always shown: that is where the teachers are named and the
times checked against the original. The choice is a field of the sheet,
`details` in `SheetState`, absent meaning on, so every schedule made before
prints as it did; it is saved with the schedule, sent with "Skapa PDF" and
shown on a Plus page. It is not in a shared link, like the rest of one's
choices. The same day it was put among the start page's switches too, third,
after "Versaler" (the editor has the same order), with the hint "under varje
lektion – utan dem blir schemat luftigare"; what is chosen there follows a
new schedule into the editor, as the other four do. Checked there with the
read answered in the browser, not by the AI. Checked on a laptop with a
schedule seeded in the browser (no reading): on, off, after a reload, the
PDF request, and the print page the PDF is made from, at 1280 and 390 px.

**Step two of "Från foto till kylskåp i tre steg" has a picture of its own
(13 Dec 2026).** It was three lines of "MA → Matematik" on a pale card, which
the owner found dull between a photograph and a finished sheet. Now it is
drawn in the sheet's manner (`StepEdit` in Landing.tsx): a lesson as read,
"MA / KRN" in a dashed grey box, an arrow, and the same lesson as "Matematik /
Karin" in maths' own colour with its symbol; under them the editor's choice
"Slöjd · välj det som gäller" with Textilslöjd chosen and Träslöjd beside it.
The colour comes from the sample's glossary, so it matches the sheet at the
top. The three steps' words were gone over too: step two says what the names
are for and that a group is chosen only where there is one, and step three
names sharing with the class beside printing and the PDF. Checked at 1280,
820, 390 and 360 px: nothing spills out of the picture or the page.

**The share dialog asks who it is for, and shows one link (13 Dec 2026).**
Where there are accounts it showed two links one under the other — "Dela en
kopia med klassen" and "En egen webbsida för schemat" — and the owner found
that more than most people would follow. Now it is "Dela schemat" with a
switch at the top: **Med klassen** is the copy (`#s=`) that other parents
put their own child's name on, as before; **Med familjen** is the schedule's
own page (Plus), introduced as "för dem som ska se just ert schema – den
andra föräldern, mor- och farföräldrar eller fritids", with its states as
before (read about Plus / save first / make the page / the link). It opens
on the family when the schedule already has a page, otherwise on the class.
The family link has "Skicka länken" on phones too. A site without accounts
shows the class copy alone, as before. The button that opens it says "Dela
schemat" on wide screens (was "Dela med klassen"), and the Plus page points
to "Dela schemat". Checked locally against the dev database at 1280 and 390
px: signed out, on Plus without a page, and with one, both tabs each.

**Three more Plus styles: Rymd, Dino and Saga (13 Dec 2026).** Twelve Plus
styles in the picker's rows of five ended on a row of two, and the owner
asked for three more so the rows come out even. They fill what the twelve
lacked — space, an animal and a fairy tale — and are built like Sport and
Robot: variables, a heading face, a day row of their own, a style picture and
a wide drawing. **Rymd** (`space`) is the third dark paper, deep blue-violet
with a warm yellow, Fredoka, small stars in the header's background and a
planet with a rocket. **Dino** (`dino`) is sand and leaf green with a row of
spikes under the days and a stegosaurus; its face, Chewy, is for the heading
and the days only, since in the lessons it closed the letters up. **Saga**
(`fairytale`) is pastel pink and lilac, Berkshire Swash for the heading with
a sparkle each side, a double rule, the days in italics and a castle. Each
face is loaded like the other style faces (`preload: false`). Ink-saving takes
away Rymd's stars, Dino's spikes (a plain black rule instead) and Saga's
colours. The count by "Visa fler stilar" (20 now) and the Plus page's
list follow the theme list on their own. Checked locally on the start
page's example, in colour and in ink-saving, and on `/print`, where each
face was loaded.

**Posters: the schedule printed and sent home (17 Dec 2026).** The owner
asked whether placemats, posters and T-shirts with the schedule could be
sold, and chose posters in A4 and A3 first. Step three has a line under its
buttons, "Beställ som affisch – tryckt och hemskickad, från 189 kr", that
opens a dialog with the two sizes (the sheet's orientation is kept) and goes
to a one-off Stripe Checkout with a Swedish delivery address. A paid order is
placed at **Gelato** (gelato.com, Orders API v4), which fetches the print file
from `/api/poster/file/<token>`.

- `src/lib/posters.ts` is the single source of truth: sizes, prices (öre, VAT
  and delivery in them), Gelato's product UIDs, and `postersEnabled()`.
  Nothing is offered until the Stripe key and webhook secret,
  `GELATO_API_KEY`, `GELATO_WEBHOOK_SECRET`, the database and every product
  UID are there. `scripts/gelato-posters.mjs [quote]` lists the poster UIDs
  and what one costs delivered to Sweden.
- `src/lib/posterOrders.ts`: `start()` stores the schedule with the order and
  opens the checkout; `fulfil()` reads the address from Stripe and places the
  order. It is called by the Stripe webhook (`checkout.session.completed`,
  which has to be added to the endpoint in Stripe) and by `/affisch?klart=`,
  whichever comes first; the row's status is the lock, moved with update()
  and a status in `where` because the Neon HTTP driver cannot run the
  transaction updateMany needs. A Gelato failure leaves it `paid` and the
  webhook answers 500, so Stripe retries for three days.
- The server browser prints one vector page for Gelato. `src/lib/printPdf.ts`
  embeds it with the original fonts, an sRGB default and a GRACoL 2006
  output intent. Posters and notebook pages include 4 mm bleed. Textiles
  use the whole virtual print area with transparent outer margins on white
  layouts. A single-area PDF over 4.5 MB falls back to lossless 300 dpi PNG.
  The notebook requires a 32-page PDF. Check new layouts in Gelato's draft
  preview before sending a paid order.
- Added 19 Dec 2026 to make nine products on `/produkter`: an A3 poster on a
  wooden hanger (399 kr, four rail colours) and a 30 × 45 cm slim canvas
  (499 kr), both printed in Germany. Each has its own paper in
  `lib/sheetState.ts` and its own margins in `printMargins` (lib/posters.ts).
  The hanger's rails cover about 10 mm of the paper top and bottom, so the
  sheet is laid out 30 mm shorter and centred, with 4 mm bleed as on a
  poster. The canvas file is the 300 × 450 front plus Gelato's 49 mm wrap on
  every side (34 mm round a 2 cm stretcher, 15 mm behind it), painted in the
  paper colour so no part of the schedule folds round the edge. The
  catalogue pictures are drawn from the sample in poster.png and notebook.png.
- Product: Gelato's matt 200 g paper (`200-gsm-uncoated`), printed in Sweden;
  Gelato promises 10–20 days, so the dialog and terms say "cirka 2–3 veckor".
  Prices 189 kr (A4) and 239 kr (A3), set by the owner on 17 Dec 2026.
- `/api/gelato/webhook` checks Gelato's HMAC signature, records the status
  and tracking link, and deletes the stored schedule once the poster has
  shipped. Unpaid orders lose theirs after a day, all after 30 days. The
  address is never stored here. `/admin` sums the orders up and flags the ones
  that need the owner; `/admin/orders` lists them all with links to Gelato and
  Stripe (lib/posterAdmin.ts; refunds are asked of Stripe when the page is
  drawn, since they are made in Stripe's dashboard). A paid order Gelato
  cancels or fails is recorded even before it was sent. `/affisch` has the
  terms (no right of withdrawal for goods made to the buyer's specification,
  reprint or refund if it arrives damaged); the privacy page has a section 6
  for it.
- A Plus style prints in the default style for someone not on Plus, as the
  PDF does, and the dialog says so.
- `GELATO_ORDER_TYPE=draft` makes every order a draft at Gelato, for one
  real try in production without printing. `GELATO_API_BASE` points orders at
  a stand-in on a laptop.

Checked locally end to end against stand-ins for Stripe and Gelato and the
dev database: offer and dialog at 1280 and 390, checkout request (mode,
amount, SE only, tax, metadata), the thank-you page before and after paying,
one Gelato order with the right product, address and file, no second order
on reload or webhook, an unsigned Gelato webhook refused, the file gone after
"shipped", and a dark style's bleed. Not tried: real Stripe, real Gelato, or
whether Gelato accepts the file.

**Plus styles can be tried, and a poster includes them (18 Dec 2026).** A
Plus style pressed by someone not on Plus used to open a dialog about Plus
and leave the schedule as it was. The owner's point: someone who only wants
a poster should not be sent to read about a subscription. Now the style is
put on the schedule, and a note under the toolbar says what keeps it:
ordering it as a poster, where every style is included, or Plus. "Skriv ut"
and "Skapa PDF" in such a style ask first — order the poster, print or make
the PDF in Papper, or read about Plus — and the browser's own print (Ctrl+P)
prints Papper and puts the tried style back afterwards. The PDF's real door
is still `withinPlan()` on the server; `/api/poster/checkout` no longer
calls it. The rule is written in `lib/plans.ts` with `plusStyles`.
