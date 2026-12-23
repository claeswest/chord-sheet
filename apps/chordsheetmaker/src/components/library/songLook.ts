import type { DbCategory } from "@/lib/categoryDb";
import type { DbSong } from "@/lib/songDb";
import { encodeSong } from "@/lib/songUrl";

export type LibrarySong = Omit<DbSong, "categoryIds"> & { source: "db" | "local"; categoryIds: string[] };

/** Relative luminance of a #rgb or #rrggbb colour; null for anything else. */
function luminance(color: string | null | undefined): number | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((color ?? "").trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * `wanted` if it can be read on `background`, else ink or paper, whichever
 * can. A song's colours are chosen for its page, often over a picture; here
 * they may sit on the bare page colour, where a white title may be on white.
 */
export function readableOn(background: string, wanted: string | null | undefined, min = 3): string {
  const bg = luminance(background) ?? 1;
  const ratio = (l: number) => (Math.max(bg, l) + 0.05) / (Math.min(bg, l) + 0.05);
  const fg = luminance(wanted);
  if (wanted && fg !== null && ratio(fg) >= min) return wanted;
  return ratio(0.955) > ratio(0.011) ? "#faf6ee" : "#1c1917"; // paper, ink
}

/** Where the song's picture is, small enough for a card. null when it has none. */
export function songPicture(song: LibrarySong): string | null {
  // A guest's song holds its own picture; a bundled one is a path either way.
  if (song.style?.backgroundImage) return song.style.backgroundImage;
  if (song.source === "db" && song.hasPicture) return `/api/songs/${song.id}/background?v=${encodeURIComponent(song.updatedAt)}`;
  return null;
}

const encoded = (s: LibrarySong) =>
  encodeSong({ id: s.id, title: s.title, artist: s.artist, lines: s.lines, style: s.style, semitones: s.semitones || undefined });
export const playUrl = (s: LibrarySong) => `/view?song=${encoded(s)}`;
export const editUrl = (s: LibrarySong) => `/editor/new?song=${encoded(s)}`;

/** "Today", "3 days ago", "12 Nov" — when a song was last changed. */
export function editedLabel(iso: string): string {
  const then = new Date(iso);
  if (isNaN(then.getTime())) return "";
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(then)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  const sameYear = then.getFullYear() === new Date().getFullYear();
  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

// One tone per setlist slot, muted enough to sit on paper. A setlist shows as a
// dot in its tone, in the sidebar and on every song that is in it.
const TONES = ["#5b7393", "#6f8a5b", "#c29a3e", "#b5675a", "#4f8f8b", "#8a6a93", "#c07a43"]; // slate moss ochre clay teal plum rust
export function setlistTone(id: string, all: DbCategory[]): string {
  return TONES[Math.max(0, all.findIndex((c) => c.id === id)) % TONES.length];
}
