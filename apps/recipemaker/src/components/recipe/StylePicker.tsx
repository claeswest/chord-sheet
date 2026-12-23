"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { type CanvasStyle, PRESETS, sameStyle } from "@/lib/canvasStyle";

// Choosing how a recipe looks. The presets as swatches, plus one button which generates one from what the recipe actually is.
//
// It sits under the finished recipe as well as in the editor because you judge a style
// by looking at the finished page, not at a form.

export default function StylePicker({ recipeId, current }: { recipeId: string; current: CanvasStyle }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function apply(body: Record<string, unknown>, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/ai/style", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Couldn't apply that style.");
        return;
      }
      // The page is a server component reading Recipe.style — refresh rather
      // than mirroring the style in client state, so what you see is what was
      // actually saved.
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2.5" role="group" aria-label="Look">
      {Object.entries(PRESETS).map(([key, s]) => {
        const name = key[0] + key.slice(1).toLowerCase();
        const on = sameStyle(s, current);
        return (
          <button
            key={key}
            type="button"
            onClick={() => apply({ preset: key }, key)}
            disabled={busy !== null}
            aria-pressed={on}
            className={`w-[5.4rem] cursor-pointer rounded-lg pb-1.5 pt-1.5 text-center transition-shadow disabled:cursor-wait ${busy === key ? "opacity-50" : ""} ${on ? "ring-3 ring-ink" : "ring-1 ring-ink/20 hover:ring-ink/50"}`}
            style={{ background: s.bg, color: s.accent }}
          >
            <span aria-hidden className="block text-2xl font-bold leading-tight" style={{ fontFamily: s.display }}>Aa</span>
            <span className="block text-[11px] font-medium text-ink">{name}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => apply({}, "ai")}
        disabled={busy !== null}
        className="cursor-pointer rounded-full border border-ink/25 px-5 py-2.5 text-sm font-semibold transition-colors hover:border-ink disabled:cursor-wait disabled:opacity-50"
      >
        {busy === "ai" ? "Reading the recipe…" : "Let the AI choose"}
      </button>

      {error && <span role="alert" className="rounded-lg bg-paper-raised px-3 py-1.5 text-sm font-medium text-danger">{error}</span>}
    </div>
  );
}
