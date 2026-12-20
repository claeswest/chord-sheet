"use client";

// The strip across the top of every page: the way home, and the one or two
// places there are to go.
//
// It exists because there was no way home. The editor had no logo; the start
// page could only be reached from it through "Börja om", which throws the
// schedule away; and the one link to an account was a small grey word in a
// corner. Two links do not need a menu that folds out, so this is a row.
//
// A link to "the schedule that is open" has been here three times, and is not
// here now. Twice in one day, on every page: as "Mitt schema", which beside
// "Mina scheman" raised the question it should have answered, and then by the
// schedule's own name. The owner's point then was that a schedule is opened
// from "Mina scheman", and the start page got a strip naming the open
// schedule instead. The third time (29 Nov 2026) it replaced that strip: on
// the start page only, and only for a schedule that could not be reached any
// other way — nobody signed in, or never saved, or changed since.
//
// The owner took that out too (6 Dec 2026): keeping a schedule is what
// "Spara" is for, and somebody who makes one and leaves the page has left it.
// The schedule is still in the browser, at /schema, until a new one is
// uploaded in its place; nothing in the bar leads there. Before putting a
// fourth link here, read this paragraph again.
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
//
// That holds for the places: "Mina scheman", "Admin". "Nytt schema" is not a
// place, it is something to do, and later the same day the owner pointed at
// it on the start page: marked as where you are, leading to where you are, on
// the page that is itself the making of a new schedule. So it has a plus, is
// never marked, and is left out on the start page — the rule "Logga in"
// already followed on the login page. Somebody not signed in has the mark and
// "Logga in" there, and nothing else.

import { useEffect, useState } from "react";
import { AdminIcon, ShoppingBagIcon } from "./UiIcon";
import { useCartCount } from "./PrintCart";
import Link from "next/link";
import { LogoMark, SITE_NAME, Wordmark } from "@/components/Logo";
import { signOutAction } from "@/app/actions";
import { SHEET_STORE, type StoredSheet } from "@/lib/sheetState";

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

/**
 * The schedule open in this browser, if it is one that is saved in an account.
 *
 * Read where it is kept and not handed down from the page: "Logga ut" is on
 * every page, and most of them know nothing about the schedule.
 */
function savedCopyHere(): { name: string; changed: boolean } | null {
  try {
    const raw = localStorage.getItem(SHEET_STORE);
    const s = raw ? (JSON.parse(raw) as StoredSheet) : null;
    return s?.schedule && s.savedId ? { name: scheduleName(s.schedule), changed: Boolean(s.dirty) } : null;
  } catch {
    return null;
  }
}

/** What a schedule is called where it is named: its banner, else its class. */
export function scheduleName(s: { heading?: string; title: string } | null | undefined): string {
  return s ? s.heading?.trim() || s.title.trim() : "";
}

export default function SiteHeader({
  current,
  section,
  account: given,
  onSignOut,
  onOpenCart,
}: {
  /**
   * Which page this is. A place's link is marked, not left out; the two
   * things to do are left out where they would lead to where you are: "Nytt
   * schema" on "start", "Logga in" on "login" (two pages).
   */
  current: "start" | "editor" | "saved" | "admin" | "login" | "other" | "products";
  /**
   * In the editor, which of the two things is being done: making a schedule
   * ("new") or working on one opened from the list ("saved"). For a saved one
   * "Mina scheman" is marked, as the part of the site you are in rather than
   * the page: it still leads somewhere else. A new one marks nothing — the
   * three steps under the bar say where you are.
   */
  section?: "new" | "saved";
  /** Who is signed in, where the page already asked. Null means "asked, not answered yet". */
  account?: Account | null;
  /**
   * Called as "Logga ut" goes through, after the browser's copy of a saved
   * schedule has been removed — for a page that also holds that schedule in
   * memory and would otherwise go on showing it.
   */
  onSignOut?: () => void;
  onOpenCart?: () => void;
}) {
  const count = useCartCount();
  const bag = <><ShoppingBagIcon /><span>{count}</span></>;
  const cartName = "Varukorg (" + count + ")";
  const [found, setFound] = useState<Account | null>(null);
  /** Set while "Logga ut" is waiting for an answer: the schedule whose changes would go. */
  const [leaving, setLeaving] = useState<string | null>(null);

  /**
   * Signing out takes the account's schedule out of this browser.
   *
   * It used to stay. The owner signed out and found the schedule he had
   * saved in his account still named in the bar, one press from open, for
   * whoever sat down next (5 Dec 2026). A saved schedule is the account's:
   * it is there to be opened again after signing in, and privacy page and
   * list both say it is shown to nobody else.
   *
   * A schedule that was never saved stays. It is not the account's — nothing
   * of it is anywhere but here, and removing it would be throwing away work
   * with no copy, which is exactly what it is for someone who never signed in.
   *
   * Changes made since the last save go with the copy, so those are asked
   * about first. Returns false when it has asked instead of gone ahead.
   */
  function forgetSaved(asked: boolean): boolean {
    const copy = savedCopyHere();
    if (copy?.changed && !asked) {
      setLeaving(copy.name || "Schemat");
      return false;
    }
    if (copy) {
      try {
        localStorage.removeItem(SHEET_STORE);
      } catch {
        /* nothing to be done about a store that cannot be written */
      }
    }
    onSignOut?.();
    return true;
  }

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
    current === page ? ("page" as const) : page === "saved" && section === "saved" ? ("true" as const) : undefined;

  return (
    <header className="site-header no-print">
      <div className="site-header-in">
      {/* A box around the link, because the box is what stretches and is
          measured (see .site-brand); the link stays the size of what it shows. */}
      <div className="site-brand">
        <Link href="/" className="site-home" aria-label={`${SITE_NAME} – till startsidan`}>
          <LogoMark size={28} />
          <Wordmark />
        </Link>
      </div>

      <nav className="site-nav" aria-label="Sidor">
        <Link href="/produkter" aria-current={here("products")}>Produkter</Link>
        {/* The start page is where a new schedule begins, so there this is
            left out. From the editor it does not cost the schedule that is
            open: that stays until a new one is uploaded in its place. */}
        {current !== "start" && (
          <Link href="/" className="site-new">
            <span className="site-plus" aria-hidden>
              +
            </span>
            Nytt schema
          </Link>
        )}
        {signedIn && (
          <Link href="/scheman" aria-current={here("saved")}>
            Mina scheman
          </Link>
        )}
        {/* For whoever runs the site, and nobody else is told it exists: the
            server says `admin` only to an address on its list. */}
        {account?.admin && (
          <Link href="/admin" className="site-admin" aria-label="Admin" title="Admin" aria-current={here("admin")}>
            <AdminIcon />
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
            <form
              action={signOutAction}
              onSubmit={(e) => {
                if (!forgetSaved(false)) e.preventDefault();
              }}
            >
              <button type="submit">Logga ut</button>
            </form>
          </>
        )}
        {account?.enabled && !account.email && current !== "login" && (
          <Link href="/login" className="site-login">
            Logga in
          </Link>
        )}
        {count > 0 && (onOpenCart ? (
          <button type="button" className="header-cart" aria-label={cartName} aria-haspopup="dialog" onClick={onOpenCart}>{bag}</button>
        ) : (
          <Link className="header-cart" aria-label={cartName} href="/varukorg" prefetch={false}>{bag}</Link>
        ))}
      </nav>
      </div>
      {/* Under the bar and as wide as it, not in the row: on a phone the row
          has no room for a sentence. */}
      {leaving !== null && (
        <div className="site-ask" role="alertdialog" aria-label="Logga ut utan att spara?">
          <p>
            <strong>{leaving} har ändringar som inte är sparade.</strong> Loggar du ut försvinner
            de; schemat finns kvar i kontot som det var när du sparade senast.
          </p>
          <span className="confirm">
            <form action={signOutAction} onSubmit={() => void forgetSaved(true)}>
              <button type="submit" className="danger">
                Logga ut ändå
              </button>
            </form>
            <button type="button" className="quiet" onClick={() => setLeaving(null)}>
              Avbryt
            </button>
          </span>
        </div>
      )}
    </header>
  );
}
