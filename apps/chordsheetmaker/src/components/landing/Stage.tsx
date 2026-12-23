"use client";

// The top of the start page: the headline and a working play mode, standing in
// the picture of the song that is playing. Pick another song and the whole
// scene changes, which is the product's best argument made without a word.
//
// Everything on the player's bar works, with the app's own code for it: the
// key goes through transposeSong and the sheet wears the song's real style.
// Nothing here is a picture of a control.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { SongLine } from "@/types/song";
import { hexToRgba, loadStyleFonts, type SongStyle } from "@/lib/songStyle";
import { songKey, transposeSong } from "@/lib/transpose";
import CtaLink from "@/components/ui/CtaLink";
import { Chorded } from "./kit";
import SheetLines from "./SheetLines";
import SongSearch from "./SongSearch";
import type { Look } from "./looks";

export interface StageSong {
  slug: string;
  title: string;
  artist: string;
  lines: SongLine[];
  style: SongStyle;
  picture: string;
  look: Look;
}

const MAX_SPEED = 10;
/** Pixels a second at each step of the slider. 3 is a comfortable ballad. */
const pace = (speed: number) => 5 * speed;
/** How long the title stands still before the sheet moves, and the last line before it starts over. */
const REST_MS = 2600;

const stageVars = (l: Look) => ({
  "--s-ground": l.ground, "--s-ink": l.ink, "--s-soft": l.soft, "--s-accent": l.accent,
  "--s-button": l.button, "--s-button-ink": l.buttonInk, "--s-bar": l.bar, "--s-bar-ink": l.barInk,
}) as CSSProperties;

export default function Stage({ songs, signedIn, start, freeOffer }: {
  songs: StageSong[];
  signedIn: boolean;
  start: { href: string; label: string };
  freeOffer: string;
}) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [shift, setShift] = useState(0);
  const [words, setWords] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // The other songs' pictures wait until the page has settled, then load so a
  // change of song is a change of scene and not a wait for one.
  const [warm, setWarm] = useState(false);

  const song = songs[at];
  const lines = useMemo(() => transposeSong(song.lines, shift), [song, shift]);
  const key = songKey(song.lines, shift);

  const frame = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const rest = useRef(REST_MS);

  useEffect(() => {
    // It plays by itself, except for someone who has asked for less motion.
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const timer = setTimeout(() => setWarm(true), 1800);
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  }, []);

  useEffect(() => { loadStyleFonts(song.style); }, [song]);
  useEffect(() => { if (warm) songs.forEach((s) => loadStyleFonts(s.style)); }, [warm, songs]);

  const place = (y: number) => {
    pos.current = y;
    if (sheet.current) sheet.current.style.transform = `translate3d(0, ${-y}px, 0)`;
  };

  // The scroll. Stands still while the player is off screen.
  useEffect(() => {
    if (!playing || !frame.current) return;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; last = 0; });
    seen.observe(frame.current);
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!onScreen || !sheet.current || !frame.current) return;
      const end = sheet.current.offsetHeight - frame.current.clientHeight;
      if (rest.current > 0) {
        rest.current -= dt;
        if (rest.current <= 0 && pos.current >= end - 1) { place(0); rest.current = REST_MS; }
        return;
      }
      place(Math.min(end, pos.current + (pace(speed) * dt) / 1000));
      if (pos.current >= end - 1) rest.current = REST_MS;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); seen.disconnect(); };
  }, [playing, speed, at]);

  const pick = (i: number) => {
    if (i === at) return;
    setAt(i);
    setShift(0);
    place(0);
    rest.current = REST_MS;
  };

  const toggle = () => {
    // Pressed by hand it answers at once; the pause at the top is for the arrival.
    if (!playing && pos.current < 1) rest.current = 0;
    setPlaying(!playing);
  };

  return (
    <div className="lp-stage" data-dark={song.look.dark || undefined} style={stageVars(song.look)}>
      {/* ── Header, in the scene's colours until the page moves on ── */}
      <header className="lp-header" data-scrolled={scrolled || undefined}>
        <div className="lp-wide flex h-16 items-center justify-between gap-3">
          <Link href="/" aria-label="ChordSheetMaker — home" className="whitespace-nowrap font-display text-[1.2rem] font-semibold tracking-[-0.015em] sm:text-2xl">
            ChordSheet<em className="lp-accent">Maker</em>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium sm:gap-7">
            <Link href="#photo" className="lp-nav hidden md:block">Photo import</Link>
            <Link href="#band" className="lp-nav hidden md:block">For bands</Link>
            <Link href="#pricing" className="lp-nav hidden sm:block">Pricing</Link>
            {signedIn ? (
              <Link href="/songs" className="lp-button lp-button-small">My songs</Link>
            ) : (
              <>
                <Link href="/login" className="lp-nav whitespace-nowrap py-2">Sign in</Link>
                <CtaLink from="home-header" href={start.href} className="lp-button lp-button-small">{start.label}</CtaLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="lp-hero">
        {/* ── The scene ── */}
        <div aria-hidden className="lp-picture absolute inset-0 overflow-hidden">
          {songs.map((s, i) => (i === 0 || i === at || warm) && (
            <Image
              key={s.slug}
              src={s.picture}
              alt=""
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 73vw, 200vw"
              className="lp-scene"
              data-on={i === at || undefined}
              style={{ objectPosition: s.look.focus }}
            />
          ))}
          <div className="lp-veil" />
        </div>

        <div className="lp-wide lp-hero-grid">
          <div className="lp-pitch">
            {/* Set like a line on a chart: the chords are the page's ornament. */}
            <h1 className="font-display font-medium">
              <Chorded chord="G">Turn</Chorded> any <Chorded chord="D">song</Chorded> into a{" "}
              <Chorded chord="Em"><em>stunning</em></Chorded>{" "}
              <span className="whitespace-nowrap">chord <Chorded chord="C">chart</Chorded></span>
            </h1>
            <p className="lp-lead">
              Type a title and the AI writes the chart. Give it a look of its own, press play, and
              it scrolls while both hands stay on the instrument.
            </p>
            <SongSearch from="home-hero-search" id="hero-song" />
            <p className="lp-ways">
              <span>Or</span>
              <CtaLink from="home-hero-photo" href="/editor/new?start=photo">snap a photo</CtaLink>
              <CtaLink from="home-hero-paste" href="/editor/new?start=import">paste your chords</CtaLink>
              {!signedIn && <CtaLink from="home-hero" href={start.href}>open a demo song</CtaLink>}
            </p>
            {!signedIn && <p className="lp-offer">{freeOffer}. No account, no card.</p>}
          </div>

          {/* ── Play mode ── */}
          <div className="lp-player-side">
            <div className="lp-player" role="group" aria-label={`Play mode, showing ${song.title}`}>
              <div ref={frame} className="lp-sheet" style={{ background: hexToRgba(song.style.background ?? "#ffffff", song.look.dark ? 0.66 : 0.74) }}>
                <div key={song.slug} ref={sheet} aria-hidden className="lp-sheet-inner">
                  <div style={{ textAlign: song.style.titleAlign }} className="pb-7">
                    <p style={{ fontFamily: song.style.title.fontFamily, color: song.style.title.color, fontStyle: song.style.title.italic ? "italic" : undefined }} className="text-[1.9rem] font-bold leading-tight">{song.title}</p>
                    <p style={{ fontFamily: song.style.artist?.fontFamily, color: song.style.artist?.color, fontStyle: song.style.artist?.italic ? "italic" : undefined }} className="mt-1 text-sm">{song.artist}</p>
                  </div>
                  <SheetLines lines={lines} style={song.style} words={words} />
                </div>
              </div>

              <div className="lp-bar">
                <button type="button" onClick={toggle} className="lp-play" aria-label={playing ? "Pause" : "Play"}>
                  {playing ? (
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden><rect x="5" y="4" width="3.2" height="12" rx="1" /><rect x="11.8" y="4" width="3.2" height="12" rx="1" /></svg>
                  ) : (
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden><path d="M6.5 3.9v12.2a.9.9 0 0 0 1.4.75l9-6.1a.9.9 0 0 0 0-1.5l-9-6.1a.9.9 0 0 0-1.4.75z" /></svg>
                  )}
                </button>
                <label className="lp-speed">
                  <span>Speed</span>
                  <input type="range" min={1} max={MAX_SPEED} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Scroll speed" />
                </label>
                <div className="lp-stepper" role="group" aria-label="Key">
                  <button type="button" onClick={() => setShift((s) => Math.max(-11, s - 1))} disabled={words} aria-label="Down a semitone">−</button>
                  <output aria-live="polite">{key}</output>
                  <button type="button" onClick={() => setShift((s) => Math.min(11, s + 1))} disabled={words} aria-label="Up a semitone">+</button>
                </div>
                <button type="button" className="lp-toggle" aria-pressed={!words} onClick={() => setWords((w) => !w)}>Chords</button>
              </div>
            </div>

            <div className="lp-songs" role="group" aria-label="Choose an example song">
              {songs.map((s, i) => (
                <button key={s.slug} type="button" aria-pressed={i === at} onClick={() => pick(i)}>
                  <span className="lp-thumb"><Image src={s.picture} alt="" fill sizes="120px" className="object-cover" style={{ objectPosition: s.look.focus }} /></span>
                  <span className="lp-song-name">{s.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
