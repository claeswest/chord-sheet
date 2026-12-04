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
  account: given,
  open,
}: {
  /** Which page this is, so it does not offer a link to itself. */
  current: "start" | "editor" | "saved" | "other";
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

  return (
    <header className="site-header no-print">
      <Link href="/" className="site-home" aria-label={`${SITE_NAME} – till startsidan`}>
        <LogoMark size={28} />
        <span className="wordmark">{SITE_NAME}</span>
      </Link>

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
        {current === "editor" && <Link href="/">Nytt schema</Link>}
        {account?.enabled && account.email && current !== "saved" && (
          <Link href="/scheman">Mina scheman</Link>
        )}
        {/* For whoever runs the site, and nobody else is told it exists: the
            server says `admin` only to an address on its list. */}
        {account?.admin && <Link href="/admin">Admin</Link>}
        {/* Who is signed in, and the way out, on every page. They were on
            "Mina scheman" alone, so signing out from the editor meant going
            somewhere else first to find the button (the owner, 29 Nov 2026).
            The address gives way on a phone; the button does not. */}
        {account?.enabled && account.email && (
          <>
            <span className="site-who" title={account.email}>
              {account.email}
            </span>
            <form action={signOutAction}>
              <button type="submit">Logga ut</button>
            </form>
          </>
        )}
        {account?.enabled && !account.email && current !== "other" && (
          <Link href="/login" className="site-login">
            Logga in
          </Link>
        )}
      </nav>
    </header>
  );
}
