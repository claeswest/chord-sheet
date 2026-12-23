"use client";

// Reading a pasted recipe for someone without an account. Shared by the paste
// box on the search pages and the start page's own.

import { useState } from "react";
import type { ImportedRecipe } from "@/lib/recipeImport";

/** As short as /api/try accepts. */
const MIN_CHARS = 20;

export function useTryRecipe() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportedRecipe | null>(null);

  async function run() {
    if (busy) return;
    if (text.trim().length < MIN_CHARS) {
      setError("Paste a whole recipe first: what goes in it, and what you do.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/try", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again in a moment.");
        return;
      }
      setResult(data.imported);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setText("");
    setError(null);
  }

  return { text, setText, busy, error, result, run, reset };
}
