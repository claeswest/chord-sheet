"use client";

// What someone sees who opens a link that always shows the latest version.
//
// The sheet, exactly as its owner saved it, and three things to do with it:
// print it, save it as a PDF, or make a schedule of one's own from it. No
// account, no editor,
// nothing to sign in to — the person opening this was sent a link by a teacher
// or a coach and wants to see when Tuesday starts.
//
// It is the same ScheduleSheet with the same PrintFit as the editor's step
// three, so what the owner saw is what this shows and what it prints.

import { useState } from "react";
import Link from "next/link";
import FitToWidth from "@/components/FitToWidth";
import { LogoMark, SITE_NAME, Wordmark } from "@/components/Logo";
import PrintFit from "@/components/PrintFit";
import ScheduleSheet from "@/components/ScheduleSheet";
import { PdfIcon, PrintIcon } from "@/components/UiIcon";
import { packSchedule } from "@/lib/share";
import { pdfName, saveFile } from "@/lib/sheetPdf";
import { paperOf, type SheetState } from "@/lib/sheetState";

const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" });

/** As long as the editor waits for the same thing. The server gives up at 45 s. */
const PDF_WAIT_MS = 50_000;

export default function SharedView({
  state,
  updated,
  link,
}: {
  state: SheetState;
  updated: string;
  /** The token in this page's address. What the PDF is asked for by. */
  link: string;
}) {
  const paper = paperOf(state.paper);
  const [copying, setCopying] = useState(false);
  const [makingPdf, setMakingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  /**
   * This schedule as a file.
   *
   * Asked for by the link, not by sending the schedule: the server prints the
   * one stored behind the token, so the file is what its owner saved — in the
   * owner's style, which a visitor's own plan would otherwise take away — and
   * the latest version even if this tab has been open since last week.
   *
   * No picture drawn here if the server cannot, unlike in the editor: the
   * page says how to get a PDF from "Skriv ut" instead.
   */
  async function makePdf() {
    if (makingPdf) return;
    setMakingPdf(true);
    setPdfError(null);
    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link }),
        signal: AbortSignal.timeout(PDF_WAIT_MS),
      });
      if (res.status === 404) {
        setPdfError("Länken visar inget schema längre. Ladda om sidan.");
        return;
      }
      if (res.status === 429) {
        setPdfError("Det blev många PDF:er på kort tid. Vänta en stund och försök igen.");
        return;
      }
      const got = res.ok ? await res.blob() : null;
      if (!got || got.type !== "application/pdf" || got.size < 1000) throw new Error(`no pdf (${res.status})`);
      saveFile(got, pdfName(state.schedule.heading, state.schedule.title));
    } catch (e) {
      console.warn("[pdf]", e);
      setPdfError("Det gick inte att skapa en PDF just nu. Tryck på Skriv ut och välj ”Spara som PDF” i stället.");
    } finally {
      setMakingPdf(false);
    }
  }

  /**
   * "Gör ett eget": hand the schedule to the editor the way a shared copy
   * arrives (lib/share.ts) — without the name across the top and with every
   * choice open again, because the schedule one makes from a teacher's is
   * one's own child's. The editor says so in its banner, and asks first if
   * this browser already holds a schedule.
   */
  async function makeOwn() {
    setCopying(true);
    try {
      const payload = await packSchedule(state.schedule, state.glossary);
      window.location.href = `/schema#s=${payload}`;
    } catch {
      setCopying(false);
    }
  }

  return (
    <>
    {/* The site's bar, with this page's two buttons where the links are
        elsewhere: whoever was sent a link has nowhere on the site to go yet.
        Outside <main> like SiteHeader, so that it is the same bar. */}
    <header className="site-header no-print">
      <div className="site-header-in">
        <div className="site-brand">
          <Link href="/" className="site-home" aria-label={`${SITE_NAME} – till startsidan`}>
            <LogoMark size={28} />
            <Wordmark />
          </Link>
        </div>
        <div className="shared-actions">
          <button onClick={makeOwn} disabled={copying}>
            {copying ? (
              "Öppnar…"
            ) : (
              <span>
                Gör ett eget<span className="wide"> av det här</span>
              </span>
            )}
          </button>
          <button className="with-icon" onClick={makePdf} disabled={makingPdf}>
            <PdfIcon />
            {/* "Ladda ner", not the editor's "Skapa": whoever is here was sent
                a finished schedule and is fetching it, not making one. */}
            {makingPdf ? (
              "Hämtar…"
            ) : (
              <span>
                <span className="wide">Ladda ner </span>PDF
              </span>
            )}
          </button>
          <button className="primary with-icon" onClick={() => window.print()}>
            <PrintIcon />
            Skriv ut
          </button>
        </div>
      </div>
    </header>
    <main className="app shared-page">
      {pdfError && (
        <p className="error no-print" role="alert">
          {pdfError}
        </p>
      )}
      <style>{`@page { size: ${paper.css}; margin: 0; }
        .sheet { width: ${paper.w}; min-height: ${paper.h}; }`}</style>

      <PrintFit
        pageHeightMm={parseInt(paper.h, 10)}
        pageWidthMm={parseInt(paper.w, 10)}
        deps={updated}
      />

      <FitToWidth readable scrollHint="Svep åt sidan för att se hela veckan.">
        <div className="sheet-theme" data-theme={state.theme || undefined} data-ink={state.ink ? "save" : undefined}>
          <ScheduleSheet
            schedule={state.schedule}
            glossary={state.glossary}
            icons={state.icons}
            theme={state.theme}
            illustration={state.illustration}
            caps={state.caps}
            details={state.details}
          />
        </div>
      </FitToWidth>

      <p className="hint shared-foot no-print">
        Det här schemat visas via en länk och är alltid den senast sparade versionen. Senast ändrat{" "}
        {dateOf(updated)}.
      </p>
    </main>
    </>
  );
}
