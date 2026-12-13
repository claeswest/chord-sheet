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
// The whole row opens the schedule, not only its button (5 Dec 2026, the
// owner's ask). It is still one control: "Öppna" is stretched over the row
// with a pseudo-element, and the two buttons beside it stand above that. A
// row made clickable with a handler of its own would have been a second way
// to do the same thing that a keyboard could not reach.
//
// Each row has a small picture of its schedule, in that schedule's own style
// and colours (Tile, below). Two children's schedules are told apart by it
// before either name is read — and it is the same paper that is on the fridge.
//
// Each row can be shared from here (13 Dec 2026, the owner's ask). It took
// three presses — open the schedule, go on to step three, press "Dela med
// klassen" — for something a saved schedule is often opened only to do.
// "Dela" opens the schedule the way "Öppna" does, with `?dela=1` on the
// address, and the editor answers that by going to step three with the share
// dialog open. One dialog for sharing, wherever it is reached from.
//
// Under the list is the account: who is signed in, which plan, and the way to
// delete it all. Those were three things in three places — the address in
// the heading on a phone, the plan as a line at the very bottom, under the
// button that deletes the account — and are one card now.

import { useEffect, useState } from "react";
import Link from "next/link";
import { SHEET_STORE, type StoredSheet } from "@/lib/sheetState";
import { isPlusTheme } from "@/lib/themes";
import { ShareIcon } from "./UiIcon";

type Look = { theme: string; ink: boolean; colors: string[] };
type Item = { id: string; title: string; detail: string | null; updatedAt: string; linked?: boolean; look?: Look };

/**
 * A schedule, at the size of a thumbnail: the style's paper, the rule under
 * the day names in its accent, and four lessons in the schedule's own colours.
 *
 * It wears the style the way the sheet does — `data-theme` and `data-ink`
 * set the same variables — so a new style needs nothing here. A schedule
 * whose look could not be fetched gets the default paper with pale boxes.
 */
function Tile({ look }: { look?: Look }) {
  const ink = look?.ink === true;
  return (
    <span className="saved-tile" data-theme={look?.theme || undefined} data-ink={ink ? "save" : undefined} aria-hidden>
      <span className="saved-tile-rule" />
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="saved-tile-box"
          // Ink-saving has no fills: there the boxes are outlines, as on the sheet.
          style={!ink && look?.colors[i] ? { background: look.colors[i] } : undefined}
        />
      ))}
    </span>
  );
}

const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" });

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
}: {
  email: string;
  planName: string;
  /** Whether the account has Plus: decides what is said about the plan, and whether a Plus style is drawn. */
  plus: boolean;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  /** The id being opened, so its button can say so while the page changes. */
  const [opening, setOpening] = useState<string | null>(null);
  /** The id whose delete is armed, or "account" for the whole account. */
  const [armed, setArmed] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/schedules");
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const data = await res.json();
      setItems(data.schedules ?? []);
    } catch {
      setError("Vi når inte dina scheman just nu. Kolla uppkopplingen och ladda om sidan.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  /** `share`: open it with the share dialog up, for the row's "Dela". */
  async function open(id: string, share = false) {
    // Whatever is in the editor is replaced without a word, a schedule that
    // was never saved too — see the note at the top.
    setBusy(id);
    setOpening(share ? `share:${id}` : id);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "");
      const stored: StoredSheet = { ...data.schedule.state, savedId: id };
      localStorage.setItem(SHEET_STORE, JSON.stringify(stored));
      window.location.href = share ? "/schema?dela=1" : "/schema";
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

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {/* Rows of the shape the list will have, so the page does not jump when
          it arrives. Said in words to whoever cannot see them. */}
      {items === null && !error && (
        <>
          <p className="visually-hidden" role="status">
            Hämtar dina scheman…
          </p>
          <ul className="saved-list" aria-hidden>
            {[0, 1].map((i) => (
              <li key={i} className="saved-item saved-ghost">
                <span className="saved-tile" />
                <div className="saved-text">
                  <span className="ghost-line" style={{ width: "34%" }} />
                  <span className="ghost-line" style={{ width: "52%" }} />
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
              <Tile
                look={item.look && !plus && isPlusTheme(item.look.theme) ? { ...item.look, theme: "" } : item.look}
              />
              <div className="saved-text">
                <p className="saved-title">
                  {item.title}
                  {/* Worth seeing at a glance: this one is visible to anyone
                      with its link, and saving it changes what they see. The
                      link itself is in the schedule's share dialog. */}
                  {item.linked && <span className="saved-linked">Delas med länk</span>}
                </p>
                {item.detail && <p className="hint">{item.detail}</p>}
              </div>
              {/* A column of its own where there is room, so the dates line up
                  down the list; under the name where there is not. */}
              <p className="saved-when hint">Ändrat {dateOf(item.updatedAt)}</p>

              {armed === item.id ? (
                <span className="confirm">
                  Ta bort för gott?
                  <button className="danger" onClick={() => remove(item.id)} disabled={busy === item.id}>
                    Ja, ta bort
                  </button>
                  <button className="quiet" onClick={() => setArmed(null)}>
                    Avbryt
                  </button>
                </span>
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
                    {opening === item.id ? "Öppnar…" : "Öppna"}
                  </button>
                  <button
                    className="with-icon"
                    onClick={() => open(item.id, true)}
                    disabled={busy !== null}
                    aria-label={`Dela ${item.title}`}
                  >
                    <ShareIcon />
                    {opening === `share:${item.id}` ? "Öppnar…" : "Dela"}
                  </button>
                  <button onClick={() => copy(item.id)} disabled={busy !== null}>
                    Kopiera
                  </button>
                  <button className="quiet" onClick={() => setArmed(item.id)} disabled={busy !== null}>
                    Ta bort
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* There was a "← Till schemat" link here. On a page that lists schedules,
          "the schedule" is nobody in particular; the strip at the top already
          has "Mitt schema" for the one that is open, and the logo for home. */}

      <section className="saved-account" aria-labelledby="saved-account-h">
        <h2 id="saved-account-h">Konto</h2>
        <dl className="saved-facts">
          <div>
            <dt>Inloggad som</dt>
            <dd>{email}</dd>
          </div>
          <div>
            <dt>Plan</dt>
            <dd>
              {planName}.{" "}
              {plus ? (
                <Link href="/plus">Abonnemang och vad som ingår</Link>
              ) : (
                <>
                  Gör du scheman åt andra? <Link href="/plus">Läs om Plus</Link>
                </>
              )}
            </dd>
          </div>
          <div>
            <dt>Ta bort kontot</dt>
            <dd className="saved-leave">
              <p className="hint">
                Tar bort kontot och alla scheman du har sparat här. Det går inte att ångra. Ett schema som
                ligger öppet i den här webbläsaren finns kvar där. Betalar du för Plus avslutas
                abonnemanget på en gång, utan återbetalning för tiden som är kvar. <Link href="/integritet">Vad vi sparar och varför</Link>
              </p>
              {armed === "account" ? (
                <span className="confirm">
                  Ta bort kontot och alla sparade scheman?
                  <button className="danger" onClick={removeAccount} disabled={busy === "account"}>
                    Ja, ta bort allt
                  </button>
                  <button className="quiet" onClick={() => setArmed(null)}>
                    Avbryt
                  </button>
                </span>
              ) : (
                <button className="danger" onClick={() => setArmed("account")}>
                  Ta bort mitt konto
                </button>
              )}
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}
