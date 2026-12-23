import Image from "next/image";
import Link from "next/link";
import SongSearch from "@/components/landing/SongSearch";
import { LOOKS } from "@/components/landing/looks";

const look = LOOKS["salt-and-clover"];

/**
 * A library with nothing in it yet. It used to be a full-screen dialog on top
 * of a page that said the same thing; now the page itself is the way to start.
 */
export default function EmptyLibrary({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative isolate mt-6 overflow-hidden rounded-3xl px-6 py-14 sm:px-12 sm:py-24" style={{ background: look.ground, color: look.ink, ["--s-button" as string]: look.button, ["--s-button-ink" as string]: look.buttonInk, ["--s-accent" as string]: look.accent }}>
      <Image src="/examples/salt-and-clover-bg.jpg" alt="" fill sizes="100vw" priority className="-z-10 object-cover" style={{ objectPosition: look.focus }} />
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(100deg, ${look.ground} 25%, ${look.ground}d9 55%, ${look.ground}33)` }} />
      <h1 className="max-w-xl font-display text-[2.4rem] font-medium leading-[1.06] tracking-[-0.022em] sm:text-6xl">What do you want to play first?</h1>
      <p className="mb-7 mt-4 max-w-md text-lg leading-relaxed" style={{ color: look.soft }}>
        Type a title and the AI writes the chart. It lands here, in your library, ready to play.
      </p>
      <SongSearch from="library-empty-search" id="first-song" />
      <p className="lp-ways">
        <span>Or</span>
        <Link href="/editor/new?start=photo">snap a photo</Link>
        <Link href="/editor/new?start=import">paste your chords</Link>
        <Link href="/editor/new?start=write">write it yourself</Link>
        <Link href="/editor/new?start=demo">open a demo song</Link>
      </p>
      {!signedIn && (
        <p className="mt-6" style={{ color: look.soft }}>
          Have an account? <Link href="/login?next=/songs" className="font-semibold underline underline-offset-4" style={{ color: look.ink }}>Sign in</Link> and your songs are here.
        </p>
      )}
    </section>
  );
}
