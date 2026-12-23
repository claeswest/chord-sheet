"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { trackCtaTryFree } from "@/lib/analytics";
import { keepStartQuery } from "@/lib/startQuery";
import "./songSearch.css";

/**
 * The shortest way in: a title, Enter, and the editor opens already looking
 * the song up. Works as a plain form before the page is alive; then the editor
 * opens on an empty search field.
 */
export default function SongSearch({ from, id }: { from: string; id: string }) {
  const router = useRouter();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    keepStartQuery(String(new FormData(e.currentTarget).get("song") ?? ""));
    trackCtaTryFree(from);
    router.push("/editor/new?start=search");
  };
  return (
    <form action="/editor/new" onSubmit={submit} role="search" className="lp-search">
      <input type="hidden" name="start" value="search" />
      <label htmlFor={id} className="sr-only">Song title and artist</label>
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" />
      </svg>
      <input id={id} name="song" type="text" maxLength={200} autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder="Song title and artist" />
      <button type="submit">Make my chart</button>
    </form>
  );
}
