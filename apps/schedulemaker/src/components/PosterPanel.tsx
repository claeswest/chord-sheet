"use client";

// Ordering the finished schedule as a printed poster (17 Dec 2026).
//
// Two sizes and one button. The poster is the sheet as it stands on step
// three — its style, its choices, its orientation — laid out again at the
// chosen paper, as the PDF would be. The press stores it with the order and
// goes to Stripe to pay; the rest happens without the buyer (see
// lib/posterOrders.ts).
//
// What it costs, where it goes, and that a printed-to-order thing cannot be
// sent back are said here, before the payment page, and in full on /affisch.

import { useEffect, useState } from "react";
import Link from "next/link";
import { kronor, type PosterOffer, type PosterSize } from "@/lib/posters";
import type { SheetState } from "@/lib/sheetState";

export default function PosterPanel({
  offer,
  state,
  triedStyle,
  onClose,
}: {
  offer: PosterOffer;
  state: SheetState;
  /** A Plus style someone not on Plus is trying. It is included on a poster, and the dialog says so. */
  triedStyle: string | null;
  onClose: () => void;
}) {
  const landscape = !state.paper.endsWith("portrait");
  const [size, setSize] = useState<PosterSize>(offer.some((o) => o.size === "a3") ? "a3" : offer[0].size);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  async function order() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/poster/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, size }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error || "Det gick inte att öppna betalningen.");
      window.location.href = body.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Det gick inte att öppna betalningen.");
      setBusy(false);
    }
  }

  return (
    <div className="overlay no-print" onClick={() => !busy && onClose()}>
      <div
        className="dialog poster"
        role="dialog"
        aria-modal="true"
        aria-labelledby="poster-title"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="panel-title" id="poster-title">
          Beställ schemat som affisch
        </p>
        <p className="share-lead">
          Vi trycker schemat precis som du ser det, på tjockt affischpapper, och skickar hem det.
          Snyggt på kylskåpet eller väggen – och det håller hela terminen.
        </p>

        <div className="poster-sizes-pick" role="radiogroup" aria-label="Storlek">
          {offer.map((o) => (
            <button
              key={o.size}
              type="button"
              role="radio"
              aria-checked={size === o.size}
              className="poster-size"
              onClick={() => setSize(o.size)}
            >
              <span className={`poster-shape ${o.size}${landscape ? " landscape" : ""}`} aria-hidden />
              <span className="poster-size-name">{o.name}</span>
              <span className="poster-size-dim">
                {o.size === "a3" ? "30 × 42 cm" : "21 × 30 cm"}
                {landscape ? ", liggande" : ", stående"}
              </span>
              <span className="poster-size-price">{kronor(o.price)}</span>
            </button>
          ))}
        </div>

        <p className="hint" style={{ margin: "12px 0 0" }}>
          Priset gäller med moms och frakt inom Sverige, och affischen kommer fram inom cirka 2–3
          veckor. Du anger adressen och betalar med kort på nästa sida. Affischen trycks efter ditt schema, så ångerrätt gäller inte – men blir något
          fel trycker vi en ny. <Link href="/affisch#villkor">Villkor</Link>
        </p>
        {triedStyle && (
          <p className="hint" style={{ margin: "8px 0 0" }}>
            Stilen {triedStyle} ingår när du beställer en affisch.
          </p>
        )}
        {error && (
          <p className="error" role="alert" style={{ margin: "10px 0 0" }}>
            {error}
          </p>
        )}

        <div className="controls" style={{ marginTop: 16, marginBottom: 0 }}>
          <button className="primary" onClick={order} disabled={busy}>
            {busy ? "Öppnar betalningen…" : `Till betalning – ${kronor(offer.find((o) => o.size === size)?.price ?? 0)}`}
          </button>
          <button onClick={onClose} disabled={busy} style={{ marginLeft: "auto" }}>
            Avbryt
          </button>
        </div>
      </div>
    </div>
  );
}
