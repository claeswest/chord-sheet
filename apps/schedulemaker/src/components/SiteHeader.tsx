"use client";

// The strip across the top of every page: the way home, and the one or two
// places there are to go.
//
// It exists because there was no way home. The editor had no logo; the start
// page could only be reached from it through "Börja om", which throws the
// schedule away; and the one link to an account was a small grey word in a
// corner. Two links do not need a menu that folds out, so this is a row.
//
// A link to "the schedule that is open" has been here three times. Twice in
// one day, on every page: as "Mitt schema", which beside "Mina scheman" raised
// the question it should have answered, and then by the schedule's own name.
// The owner's point then was that a schedule is opened from "Mina scheman",
// and the start page got a strip naming the open schedule instead.
//
// The third time (29 Nov 2026) it replaces that strip, and is narrower than
// the first two: only on the start page, and only when the page says the
// schedule cannot be reached any other way — nobody signed in, or never
// saved, or changed since. A saved, unchanged schedule still has no link
// here; it is in "Mina scheman". See openLink in SchedulerApp.
//
// A bar of its own since 5 Dec 2026, and the same bar on every page. It was a
// row inside each page's column, on the page's own grey: nothing marked where
// it ended, and since the columns are 400 to 1100 wide the logo stood in a
// different place on every page and the links came and went — "Mina scheman"
// was missing on Mina scheman, "Nytt schema" was there only in the editor.
// The owner asked for it to be more defined and to hang together. So it is
// rendered outside <main>, white across the window with a line under it, set
// to one width; the links are the same everywhere and the page you are on is
// marked instead of removed.

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogoMark, SITE_NAME } from "@/components/Logo";
import { signOutAction } from "@/app/actions";

/**
 * Who is signed in, as a page knows it. The plan is for drawing — which doors
 * to show open — and never for deciding: every route that depends on a plan
 * works it out again on the server.
 */
export type Account = {
  enabled: boolean;
  email: string | null;
  plan?: "free" | "plus";
  /** Draws the link to /admin. Nothing more: the pages there check for themselves. */
  admin?: boolean;
};

/** What a schedule is called where it is named: its banner, else its class. */
export function scheduleName(s: { heading?: string; title: string } | null | undefined): string {
  return s ? s.heading?.trim() || s.title.trim() : "";
}

export default function SiteHeader({
  current,
  section,
  account: given,
  open,
}: {
  /**
   * Which page this is: its link is marked, not left out. "login" is the two
   * pages where "Logga in" would lead to where you are.
   */
  current: "start" | "editor" | "saved" | "admin" | "login" | "other";
  /**
   * In the editor, which of the two things is being done: making a schedule
   * ("new") or working on one opened from the list ("saved"). The link that
   * belongs to it is marked, as the part of the site you are in rather than
   * the page: it still leads somewhere else.
   */
  section?: "new" | "saved";
  /** Who is signed in, where the page already asked. Null means "asked, not answered yet". */
  account?: Account | null;
  /**
   * The schedule open in this browser, when the page wants a way back to it.
   * The note finishes the sentence the name starts: "… är öppet".
   */
  open?: { name: string; note: string; unsaved: boolean };
}) {
  const [found, setFound] = useState<Account | null>(null);

  // A page that did not ask who is signed in — the server-rendered ones —
  // leaves it to this.
  useEffect(() => {
    if (given !== undefined) return;
    let live = true;
    fetch("/api/me")
      .then((r) => r.json())
      .then(
        (d) =>
          live &&
          setFound({
            enabled: Boolean(d.enabled),
            email: d.user?.email ?? null,
            plan: d.user?.plan,
            admin: d.user?.admin === true,
          }),
      )
      .catch(() => live && setFound({ enabled: false, email: null }));
    return () => {
      live = false;
    };
  }, [given]);

  const account = given !== undefined ? given : found;
  const signedIn = Boolean(account?.enabled && account.email);
  const here = (page: typeof current) =>
    current === page
      ? ("page" as const)
      : (page === "start" && section === "new") || (page === "saved" && section === "saved")
        ? ("true" as const)
        : undefined;

  return (
    <header className="site-header no-print">
      <div className="site-header-in">
      {/* A box around the link, because the box is what stretches and is
          measured (see .site-brand); the link stays the size of what it shows. */}
      <div className="site-brand">
        <Link href="/" className="site-home" aria-label={`${SITE_NAME} – till startsidan`}>
          <LogoMark size={28} />
          <span className="wordmark">{SITE_NAME}</span>
        </Link>
      </div>

      <nav className="site-nav" aria-label="Sidor">
        {/* From the editor, the way to another schedule that does not cost
            this one: it stays where it is until something replaces it, and
            the start page asks before that happens. */}
        {open && (
          <Link
            href="/schema"
            className="site-open"
            title={`${open.name} ${open.note}`}
            aria-label={`${open.name} ${open.note} – gå till schemat`}
          >
            {open.unsaved && <span className="unsaved-dot" aria-hidden />}
            <span className="site-open-name">{open.name}</span>
            <span aria-hidden>→</span>
          </Link>
        )}
        {/* The start page is where a new schedule begins. From the editor it
            does not cost the one that is open: that stays until something
            replaces it, and the start page asks first. */}
        <Link href="/" className="site-new" aria-current={here("start")}>
          Nytt schema
        </Link>
        {signedIn && (
          <Link href="/scheman" aria-current={here("saved")}>
            Mina scheman
          </Link>
        )}
        {/* For whoever runs the site, and nobody else is told it exists: the
            server says `admin` only to an address on its list. */}
        {account?.admin && (
          <Link href="/admin" aria-current={here("admin")}>
            Admin
          </Link>
        )}
        {/* Who is signed in, and the way out, on every page. They were on
            "Mina scheman" alone, so signing out from the editor meant going
            somewhere else first to find the button (the owner, 29 Nov 2026).
            The address gives way on a phone; the button does not. */}
        {signedIn && account?.email && (
          <>
            <span className="site-who" title={account.email}>
              {account.email}
            </span>
            <form action={signOutAction}>
              <button type="submit">Logga ut</button>
            </form>
          </>
        )}
        {account?.enabled && !account.email && current !== "login" && (
          <Link href="/login" className="site-login">
            Logga in
          </Link>
        )}
      </nav>
      </div>
    </header>
  );
}
