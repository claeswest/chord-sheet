"use client";

// The share dialog's "Med familjen": a link that always shows the latest saved
// version. See lib/linkDb.ts for what it is, and SharePanel for why it is
// reached by saying who it is for.
//
// It has four states, and says which one it is in rather than showing a button
// that does not work:
//
// - link on: the address, and the way to turn it off. This comes first and
//   does not ask about the plan: someone who made a link and is no longer on
//   Plus must still be able to see that it exists and close it.
// - not on Plus: what it is, and where to read about Plus
// - on Plus, schedule not saved: save first — there is nothing for a link to
//   point at until then
// - saved, no link: make one
//
// Two things are said plainly because getting them wrong would hurt. The link
// shows the schedule as it is *saved*, heading and all — unlike the copy
// above, which leaves the child's name out. And it shows the saved version,
// so changes made here are invisible to everyone else until Spara is pressed.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { copyText } from "@/lib/clipboard";

export default function LiveLink({
  plan,
  signedIn,
  savedId,
  unsaved,
  saving,
  onSave,
  onFound,
}: {
  plan: "free" | "plus" | undefined;
  signedIn: boolean;
  /** The saved schedule the one on screen is, if it has been saved. */
  savedId: string | undefined;
  /** Changes here that have not been saved, and so are not in the link. */
  unsaved: boolean;
  saving: boolean;
  onSave: () => void;
  /** Told once it is known whether the schedule already has a page. */
  onFound?: (has: boolean) => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<null | "yes" | "by-hand">(null);
  /** "Stäng av länken" is armed before it fires: it breaks the link for everyone holding it. */
  const [closing, setClosing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  // As in SharePanel: a share sheet is only known once the page runs in one.
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  const onPlus = signedIn && plan === "plus";

  useEffect(() => {
    // Asked for every signed-in owner of a saved schedule, Plus or not — see
    // the first state above.
    if (!signedIn || !savedId) {
      setToken(null);
      return;
    }
    let live = true;
    setLoading(true);
    fetch(`/api/schedules/${savedId}/link`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (!live) return;
        const t = typeof d.token === "string" ? d.token : null;
        setToken(t);
        onFound?.(Boolean(t));
      })
      .catch(() => live && setError("Det gick inte att se om schemat har en länk. Stäng och öppna rutan igen."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
    // onFound is read when the answer comes; a new one each render is no reason to ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, savedId]);

  const url = token ? `${window.location.origin}/s/${token}` : null;

  async function turnOn() {
    if (!savedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${savedId}/link`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "");
      setToken(data.token);
    } catch (e) {
      setError((e instanceof Error && e.message) || "Det gick inte att skapa sidan. Försök igen.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    if (!savedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${savedId}/link`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setToken(null);
      setCopied(null);
    } catch {
      setError("Det gick inte att stänga av länken. Försök igen.");
    } finally {
      setBusy(false);
      setClosing(false);
    }
  }

  async function send() {
    if (!url) return;
    try {
      await navigator.share({ title: "Schemat", url });
    } catch {
      /* closed the share sheet without choosing — not an error */
    }
  }

  async function copy() {
    if (!url) return;
    setCopied((await copyText(url, field.current)) ? "yes" : "by-hand");
  }

  return (
    <section className="live-link" aria-labelledby="live-link-title">
      {/* Who it is for first: that is what the tab above asked. */}
      <p className="live-for" id="live-link-title">
        För dem som ska se just ert schema – den andra föräldern, mor- och farföräldrar eller
        fritids.
        {/* No Plus mark here: where Plus is missing the text under this says
            "Det ingår i Plus", and a mark of its own ended up alone on a line. */}
      </p>

      {loading ? (
        <p className="hint">Ser efter om schemat har en länk…</p>
      ) : !url && !onPlus ? (
        <>
          <p className="share-lead">
            Schemat får en egen sida, med rubriken, som du skickar länken till. Där kan de skriva ut
            det eller ladda ner det som PDF. Ändrar du schemat ser de det nya, utan att du skickar
            något igen. Det ingår i Plus.
          </p>
          <Link href="/plus" className="btn">
            Läs om Plus →
          </Link>
        </>
      ) : !savedId ? (
        <>
          <p className="share-lead">
            Spara schemat först. Länken visar det som är sparat, så det måste finnas något att visa.
          </p>
          <button onClick={onSave} disabled={saving}>
            {saving ? "Sparar…" : "Spara schemat"}
          </button>
        </>
      ) : url ? (
        <>
          <p className="share-lead">
            De ser schemat som det är sparat, med rubriken, och kan skriva ut det. Ändrar du och
            sparar ser de det nya – samma länk hela terminen. De behöver inget konto.
          </p>
          <input
            ref={field}
            className="share-link"
            readOnly
            value={url}
            aria-label="Länk till schemats webbsida"
            onFocus={(e) => e.target.select()}
          />
          {copied === "by-hand" && (
            <p className="error" role="status" style={{ margin: "8px 0 0" }}>
              Webbläsaren lät oss inte kopiera. Länken är markerad – kopiera den själv.
            </p>
          )}
          {unsaved && (
            <p className="live-warning" role="status">
              Du har ändringar som inte är sparade. Länken visar den sparade versionen tills du
              sparar.{" "}
              <button className="linky" style={{ marginTop: 0 }} onClick={onSave} disabled={saving}>
                {saving ? "Sparar…" : "Spara nu"}
              </button>
            </p>
          )}
          <div className="controls" style={{ marginTop: 12, marginBottom: 0 }}>
            {canShare && (
              <button className="primary" onClick={send}>
                Skicka länken
              </button>
            )}
            <button className={canShare ? "" : "primary"} onClick={copy}>
              {copied === "yes" ? "Kopierad!" : "Kopiera länken"}
            </button>
            {closing ? (
              <span className="confirm">
                Länken slutar fungera för alla som har den.
                <button className="danger" onClick={turnOff} disabled={busy}>
                  Ja, stäng av
                </button>
                <button className="quiet" onClick={() => setClosing(false)}>
                  Avbryt
                </button>
              </span>
            ) : (
              <button className="quiet" onClick={() => setClosing(true)}>
                Stäng av länken
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="share-lead">
            Schemat får en egen sida. De som har länken ser det som det är sparat, med rubriken,
            och kan skriva ut det eller ladda ner det som PDF. Ändrar du och sparar ser de det nya –
            ingen behöver få en ny länk. Du kan stänga av sidan när du vill.
          </p>
          <button className="primary" onClick={turnOn} disabled={busy}>
            {busy ? "Skapar…" : "Skapa sidan"}
          </button>
        </>
      )}

      {error && (
        <p className="error" role="alert" style={{ margin: "10px 0 0" }}>
          {error}
        </p>
      )}
    </section>
  );
}
