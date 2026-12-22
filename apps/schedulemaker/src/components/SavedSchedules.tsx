"use client";

// The list on "Mina scheman": open, copy, delete — and delete everything.
//
// Opening a saved schedule puts it where the editor keeps the one being worked
// on (this browser's localStorage) and goes there. The editor has room for one
// schedule, and the one that was in it is replaced without a question —
// whatever state it was in.
//
// It asked, in two steps that the owner took out one at a time. About a saved
// schedule with changes since, from 22 to 30 Nov 2026 ("Schemat du har öppet
// har ändringar som inte är sparade. De försvinner."): whoever made the
// changes is the one to save them, and opening a schedule from this list
// should not depend on what was last done in another one. And about a
// schedule that was never saved, until 6 Dec 2026 ("Schemat du har öppet är
// inte sparat och försvinner. Öppna ändå / Avbryt"): the owner's words were
// that somebody who is signed in and opens a schedule has themself to answer
// for the old one going. That one exists nowhere else, so it is gone for
// good; it is the same choice as the day before, when the link to the open
// schedule left the start page — keeping a schedule is what "Spara" is for.
// The editor says which state it is in on the button that saves: "Spara",
// "Spara ändringar" or "Sparat". If anything is ever to ask, it belongs
// there, where the changes are made.
//
// Both kinds of delete are armed before they fire, like "Börja om" in the
// editor. Neither can be undone, and the buttons sit next to "Öppna".
//
// The whole card opens the schedule, not only its button (5 Dec 2026, the
// owner's ask, when these were rows). It is still one control: "Öppna" is
// stretched over the card with a pseudo-element, and the buttons beside it
// stand above that. A card made clickable with a handler of its own would have
// been a second way to do the same thing that a keyboard could not reach.
//
// Cards since 22 Dec 2026, each with its schedule's own week on it, in that
// schedule's style and colours (MiniSheet, below). They were rows with a
// picture of four boxes, the same four for every schedule, and four buttons
// each. Two children's schedules are told apart by the week before either name
// is read — and it is the same paper that is on the fridge.
//
// "Öppna" and "Dela" are on the card; what is done now and then is behind the
// three dots: order it in print, copy it, delete it. Both "Dela" and "Beställ
// tryck" open the schedule the way "Öppna" does, with a word on the address
// (`?dela=1`, `?bestall=1`) that the editor answers by going to step three
// with that dialog open. One dialog for each, wherever it is reached from.
//
// Under the list is the account: who is signed in, which plan, and the way to
// delete it all. Those were three things in three places once, and then three
// rows of a table, which the owner called a bit dull (22 Dec 2026). Now the
// person is one card, and Plus another: it shows their own latest schedule in
// three of the Plus styles, which says what a list of styles cannot. Deleting
// the account is the last and quietest thing on the page. What it means is
// said when the button is pressed, before the one that does it.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SHEET_STORE, type StoredSheet } from "@/lib/sheetState";
import { edgeOn } from "@/lib/glossary";
import type { MiniBox } from "@/lib/miniWeek";
import { isPlusTheme, THEMES } from "@/lib/themes";
import { CopyIcon, MoreIcon, ShareIcon, ShoppingBagIcon, TrashIcon } from "./UiIcon";

type Look = { theme: string; ink: boolean; week: MiniBox[][] };
type Item = { id: string; title: string; detail: string | null; updatedAt: string; linked?: boolean; look?: Look };

/**
 * A schedule, at the size of a card: the style's paper, a line where the name
 * stands, the rule under the day names in its accent, and the week's lessons
 * in the schedule's own colours, each as tall as it is long.
 *
 * It wears the style the way the sheet does — `data-theme` and `data-ink`
 * set the same variables — so a new style needs nothing here. A schedule
 * whose look could not be fetched gets the paper and five empty days.
 */
function MiniSheet({ look }: { look?: Look }) {
  const ink = look?.ink === true;
  const week = look?.week.length ? look.week : [[], [], [], [], []];
  return (
    <span className="mini" data-theme={look?.theme || undefined} data-ink={ink ? "save" : undefined} aria-hidden>
      <span className="mini-sheet">
        <span className="mini-name" />
        <span className="mini-days">
          {week.map((_, i) => (
            <span key={i} />
          ))}
        </span>
        <span className="mini-week">
          {week.map((day, i) => (
            <span key={i}>
              {day.map((b, j) => (
                <span
                  key={j}
                  className="mini-box"
                  style={{
                    top: `${b.top}%`,
                    height: `${b.height}%`,
                    left: `${b.left}%`,
                    width: `${b.width}%`,
                    // Ink-saving has no fills: there the boxes are outlines, as on the sheet.
                    ...(!ink && b.color ? { backgroundColor: b.color, borderLeftColor: edgeOn(b.color) } : {}),
                  }}
                />
              ))}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

const PLUS_STYLES = THEMES.filter((t) => t.plus).length;
/** Three that are nothing like each other, the middle one in front. */
const SHOWN_STYLES = ["playful", "space", "ocean"];
/** For the Plus card, until there is a schedule of one's own to show in it. */
const SAMPLE_WEEK: MiniBox[][] = [
  ["#c2f0de", "#fde0c2", "#e0d4f7"],
  ["#fde0c2", "#d0e0fc", "#f7eea8"],
  ["#e0d4f7", "#f0a898", "#fccadf"],
  ["#f7eea8", "#e0d4f7", "#c2f0de"],
  ["#d0e0fc", "#c2f0de", "#fde0c2"],
].map((day, d) =>
  day.map((color, i) => ({ top: i * 34 + (d % 2) * 3, height: 27 - ((d + i) % 3) * 4, left: 0, width: 100, color })),
);

/** "idag", "igår", "5 december" — and the year only when it is another one. */
function dateOf(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const midnight = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(d)) / 86_400_000);
  if (days === 0) return "idag";
  if (days === 1) return "igår";
  return d.toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "long",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** The schedule in the editor right now, if there is one. */
function localSheet(): StoredSheet | null {
  try {
    const raw = localStorage.getItem(SHEET_STORE);
    const s = raw ? (JSON.parse(raw) as StoredSheet) : null;
    return s?.schedule ? s : null;
  } catch {
    return null;
  }
}

export default function SavedSchedules({
  email,
  planName,
  plus,
  orders,
}: {
  email: string;
  planName: string;
  /** Whether the account has Plus: decides what is said about the plan, and whether a Plus style is drawn. */
  plus: boolean;
  /** Whether print can be ordered here at all (lib/posters.ts, `postersEnabled`). */
  orders: boolean;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  /** The id being opened, so its button can say so while the page changes. */
  const [opening, setOpening] = useState<string | null>(null);
  /** The id whose delete is armed, or "account" for the whole account. */
  const [armed, setArmed] = useState<string | null>(null);
  /** The id whose three dots are open. */
  const [menu, setMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Closed by Escape, by a press anywhere else, and by tabbing out of it.
  useEffect(() => {
    if (!menu) return;
    const away = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      menuRef.current?.querySelector("button")?.focus();
      setMenu(null);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);

  async function load() {
    try {
      const res = await fetch("/api/schedules");
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      // An answer that is not a list is an error, never an empty list: "Inga
      // sparade scheman än" would tell someone that everything was gone.
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.schedules)) throw new Error();
      setItems(data.schedules);
    } catch {
      setError("Vi når inte dina scheman just nu. Kolla uppkopplingen och ladda om sidan.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  /** `then`: open it with the share dialog up, or the order's. */
  async function open(id: string, then?: "dela" | "bestall") {
    // Whatever is in the editor is replaced without a word, a schedule that
    // was never saved too — see the note at the top.
    setBusy(id);
    setOpening(then ? `${then}:${id}` : id);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "");
      const stored: StoredSheet = { ...data.schedule.state, savedId: id };
      localStorage.setItem(SHEET_STORE, JSON.stringify(stored));
      window.location.href = then ? `/schema?${then}=1` : "/schema";
    } catch (e) {
      setError((e instanceof Error && e.message) || "Det gick inte att öppna schemat. Försök igen.");
      setBusy(null);
      setOpening(null);
    }
  }

  async function copy(id: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${id}/copy`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "");
      await load();
    } catch (e) {
      setError((e instanceof Error && e.message) || "Det gick inte att kopiera schemat. Försök igen.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error();
      // The editor may still be showing it. It stays there — it is that
      // browser's copy — but it is no longer "the saved one".
      const local = localSheet();
      if (local?.savedId === id) {
        localStorage.setItem(SHEET_STORE, JSON.stringify({ ...local, savedId: undefined }));
      }
      setItems((list) => (list ?? []).filter((i) => i.id !== id));
    } catch {
      setError("Det gick inte att ta bort schemat. Försök igen.");
    } finally {
      setBusy(null);
      setArmed(null);
    }
  }

  async function removeAccount() {
    setBusy("account");
    setError(null);
    try {
      const res = await fetch("/api/me", { method: "DELETE" });
      if (!res.ok) {
        // The one refusal with a reason of its own: a subscription that could
        // not be ended. The server says so, and it is worth passing on.
        const data: { error?: string } = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "");
      }
      const local = localSheet();
      if (local?.savedId) {
        localStorage.setItem(SHEET_STORE, JSON.stringify({ ...local, savedId: undefined }));
      }
      window.location.href = "/";
    } catch (e) {
      setError((e instanceof Error && e.message) || "Det gick inte att ta bort kontot. Försök igen.");
      setBusy(null);
      setArmed(null);
    }
  }

  /** The latest of their own that has anything on it, for the Plus card. */
  const ownWeek = items?.find((i) => i.look?.week.some((day) => day.length > 0))?.look?.week;

  return (
    <>
      <div className="saved-head">
        <h1>Mina scheman</h1>
        {items !== null && items.length > 0 && (
          <p>{items.length === 1 ? "1 sparat schema" : `${items.length} sparade scheman`}</p>
        )}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {/* Cards of the shape the list will have, so the page does not jump when
          it arrives. Said in words to whoever cannot see them. */}
      {items === null && !error && (
        <>
          <p className="visually-hidden" role="status">
            Hämtar dina scheman…
          </p>
          <ul className="saved-list" aria-hidden>
            {[0, 1, 2].map((i) => (
              <li key={i} className="saved-item saved-ghost">
                <span className="mini" />
                <div className="saved-text">
                  <span className="ghost-line" style={{ width: "58%" }} />
                  <span className="ghost-line" style={{ width: "82%" }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {items !== null && items.length === 0 && (
        <div className="saved-empty">
          <p>
            <strong>Inga sparade scheman än.</strong> Gör ett schema och tryck på <strong>Spara</strong>, så
            hamnar det här.
          </p>
          <Link href="/" className="btn primary">
            Gör ett schema
          </Link>
        </div>
      )}

      {items !== null && items.length > 0 && (
        <ul className="saved-list">
          {items.map((item) => (
            <li key={item.id} className="saved-item">
              {/* A Plus style on an account without Plus opens in the default
                  style, so that is what its picture shows. */}
              <MiniSheet
                look={item.look && !plus && isPlusTheme(item.look.theme) ? { ...item.look, theme: "" } : item.look}
              />
              <div className="saved-text">
                <h2 className="saved-title">{item.title}</h2>
                {/* With a hyphen that does not break: "2027-" on one line and
                    "2028" on the next is what a card's width did to it. */}
                {item.detail && <p className="hint">{item.detail.replace(/(\w)-(?=\w)/g, "$1\u2011")}</p>}
                <p className="hint saved-when">
                  Ändrat {dateOf(item.updatedAt)}
                  {/* Worth seeing at a glance: this one is visible to anyone
                      with its link, and saving it changes what they see. The
                      link itself is in the schedule's share dialog. */}
                  {item.linked && <span className="saved-linked">Delas med länk</span>}
                </p>
              </div>

              {armed === item.id ? (
                <div className="saved-sure" role="group" aria-label={`Ta bort ${item.title}`}>
                  <p>Ta bort för gott?</p>
                  <button className="danger" onClick={() => remove(item.id)} disabled={busy === item.id}>
                    Ja, ta bort
                  </button>
                  {/* Where the keyboard was is gone with the menu; the way
                      out is the safe place to put it. */}
                  <button autoFocus onClick={() => setArmed(null)} disabled={busy === item.id}>
                    Avbryt
                  </button>
                </div>
              ) : (
                <div className="saved-actions">
                  {/* Named for the schedule it opens: a list of these read
                      aloud was "Öppna, Öppna, Öppna". */}
                  <button
                    className="primary saved-open"
                    onClick={() => open(item.id)}
                    disabled={busy !== null}
                    aria-label={`Öppna ${item.title}`}
                  >
                    {opening === item.id || opening === `bestall:${item.id}` ? "Öppnar…" : "Öppna"}
                  </button>
                  <button
                    className="with-icon"
                    onClick={() => open(item.id, "dela")}
                    disabled={busy !== null}
                    aria-label={`Dela ${item.title}`}
                  >
                    <ShareIcon />
                    {opening === `dela:${item.id}` ? "Öppnar…" : "Dela"}
                  </button>
                  <div className="saved-more" ref={menu === item.id ? menuRef : undefined}>
                    <button
                      className="saved-dots"
                      onClick={() => setMenu(menu === item.id ? null : item.id)}
                      disabled={busy !== null}
                      aria-expanded={menu === item.id}
                      aria-label={`Mer för ${item.title}`}
                    >
                      <MoreIcon />
                    </button>
                    {menu === item.id && (
                      <div className="saved-menu">
                        {orders && (
                          <button onClick={() => { setMenu(null); open(item.id, "bestall"); }}>
                            <ShoppingBagIcon />
                            Beställ tryck
                          </button>
                        )}
                        <button onClick={() => { setMenu(null); copy(item.id); }}>
                          <CopyIcon />
                          Kopiera
                        </button>
                        <button className="danger" onClick={() => { setMenu(null); setArmed(item.id); }}>
                          <TrashIcon />
                          Ta bort
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
          <li className="saved-new">
            <Link href="/">
              <span aria-hidden>+</span>
              Nytt schema
            </Link>
          </li>
        </ul>
      )}

      {/* There was a "← Till schemat" link here. On a page that lists schedules,
          "the schedule" is nobody in particular; the strip at the top already
          has "Mitt schema" for the one that is open, and the logo for home. */}

      <section className="saved-account" aria-labelledby="saved-account-h">
        <h2 id="saved-account-h">Konto</h2>
        <div className="account-cards">
          <div className="account-me">
            <span className="account-face" aria-hidden>
              {email.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="hint">Inloggad som</p>
              <p className="account-mail">{email}</p>
              <p className="account-plan" data-plus={plus || undefined}>
                Plan: {planName}
              </p>
            </div>
          </div>
          <div className="account-plus">
            <div>
              <h3>{plus ? "Du har Plus" : "Gör du scheman åt andra?"}</h3>
              <p>
                {plus
                  ? `${PLUS_STYLES} extra stilar och en egen webbsida för varje schema ingår.`
                  : `Med Plus får du ${PLUS_STYLES} extra stilar och en egen webbsida för schemat, som alltid är uppdaterad.`}
              </p>
              <Link href="/plus">{plus ? "Se abonnemanget" : "Läs om Plus"}</Link>
            </div>
            <div className="account-styles" aria-hidden>
              {SHOWN_STYLES.map((theme) => (
                <MiniSheet key={theme} look={{ theme, ink: false, week: ownWeek ?? SAMPLE_WEEK }} />
              ))}
            </div>
          </div>
        </div>

        <div className="account-leave">
          {armed === "account" ? (
            <div className="saved-sure">
              <p>
                <strong>Ta bort kontot och alla sparade scheman?</strong> Det går inte att ångra. Ett schema
                som ligger öppet i den här webbläsaren finns kvar där. Betalar du för Plus avslutas
                abonnemanget på en gång, utan återbetalning för tiden som är kvar.{" "}
                <Link href="/integritet">Vad vi sparar och varför</Link>
              </p>
              <button className="danger" onClick={removeAccount} disabled={busy === "account"}>
                Ja, ta bort allt
              </button>
              <button autoFocus onClick={() => setArmed(null)} disabled={busy === "account"}>
                Avbryt
              </button>
            </div>
          ) : (
            <button className="account-remove" onClick={() => setArmed("account")}>
              <TrashIcon />
              Ta bort mitt konto
            </button>
          )}
        </div>
      </section>
    </>
  );
}
