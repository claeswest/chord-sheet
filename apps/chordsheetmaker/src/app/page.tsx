import Image from "next/image";
import Link from "next/link";
import "@/components/landing/landing.css";
import ScrollToTop from "@/components/ui/ScrollToTop";
import CtaLink from "@/components/ui/CtaLink";
import FaqSection from "@/components/ui/FaqSection";
import TransformationSection from "@/components/ui/TransformationSection";
import BuildStamp from "@clavos/core/build-stamp";
import { exampleBySlug } from "@/data/exampleSongs";
import { auth } from "@/lib/auth";
import { PLANS, allowanceLabel, canUseFeature, getSongLimit, yearlySavingPercent, yearlyPerMonth } from "@/lib/plans";
import { songKey } from "@/lib/transpose";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { Chorded, Wordmark } from "@/components/landing/kit";
import { LOOKS, STAGE_ORDER } from "@/components/landing/looks";
import Stage, { type StageSong } from "@/components/landing/Stage";
import BandSection from "@/components/landing/BandSection";
import PlanPicker, { type PaidTerm } from "@/components/landing/PlanPicker";
import SongSearch from "@/components/landing/SongSearch";

// The page in one breath: the product working (Stage), your own paper turned
// into it (photo), the band reading it (band), the night itself (gig), what it
// costs, what people ask, and the search field once more.

const songs: StageSong[] = STAGE_ORDER.map((slug) => {
  const s = exampleBySlug(slug)!;
  return {
    slug, title: s.title, artist: s.artist.split(" · ")[0], lines: s.lines, style: s.style,
    picture: `/examples/${slug}-bg.jpg`, look: LOOKS[slug],
  };
});

/** The first chorus, for the three pages in the band section. */
function chorusOf(slug: string) {
  const lines = exampleBySlug(slug)!.lines;
  const from = lines.findIndex((l) => l.type === "section" && l.label === "Chorus");
  const next = lines.findIndex((l, i) => i > from && l.type === "section");
  return lines.slice(from, next === -1 ? undefined : next);
}

export default async function HomePage() {
  const session = await auth();
  const signedIn = !!session;
  // "Try it free" opens a finished demo song; the search field is for people
  // who have a song in mind.
  const start = signedIn
    ? { href: "/editor/new", label: "New chart" }
    : { href: "/editor/new?start=demo", label: "Try it free" };

  // Every number below is the plan's own (plans.ts).
  const free = PLANS.free.features;
  const freeSongs = getSongLimit("free");
  const checkout = (plan: string) => (signedIn ? `/pricing?plan=${plan}` : `/login?next=/pricing?plan=${plan}`);
  const terms: PaidTerm[] = [
    {
      key: "monthly", price: `$${PLANS.monthly.price}`, per: "a month",
      charge: `7 days free, then $${PLANS.monthly.price} every month.`,
      href: checkout("monthly"), extra: canUseFeature("monthly", "prioritySupport") ? ["Priority support"] : [],
    },
    {
      key: "yearly", price: `$${yearlyPerMonth()}`, per: "a month",
      charge: `7 days free, then $${PLANS.yearly.price} once a year.`,
      href: checkout("yearly"), extra: canUseFeature("yearly", "prioritySupport") ? ["Priority support"] : [],
    },
  ];
  const freeRows = [
    allowanceLabel("songLimit", free.songLimit) ?? "Songs",
    "Song search, photo import and AI styling",
    "Play mode, transposing and capo",
    "Setlists",
    allowanceLabel("sharing", free.sharing) ?? "Share links",
    allowanceLabel("pdfExport", free.pdfExport) ?? "PDF export",
  ];
  const shares = allowanceLabel("sharing", free.sharing);

  return (
    <div className={`${LANDING_FONTS} lp font-sans flex flex-col min-h-full bg-paper text-ink`}>
      <Stage songs={songs} signedIn={signedIn} start={start} freeOffer={freeSongs ? `Free for ${freeSongs} songs` : "Free to start"} />

      <main className="flex-1">
        <TransformationSection song={{ ...songs[2], artist: exampleBySlug("burning-gold")!.artist }} />

        <BandSection
          song={{ ...songs[0], lines: chorusOf(songs[0].slug) }}
          freeShares={shares ? `${shares} are free. Pro shares every song.` : "Share links come with Pro."}
        />

        {/* ── The night itself ─────────────────────────────────────────────── */}
        <section className="lp-gig">
          <div className="lp-wide lp-gig-grid">
            <div>
              <h2>On the night, you only play</h2>
              <dl>
                <div><dt>The next song is one tap away</dt><dd>Put the songs in order once. When one ends, the next is waiting at the bottom of the page.</dd></div>
                <div><dt>It ends when the song does</dt><dd>Give a song its length and the scroll keeps pace from first line to last. Or set the speed by feel.</dd></div>
                <div><dt>The screen stays awake</dt><dd>On a phone, a tablet or a laptop, in text as large as you need. Nothing to install.</dd></div>
                <div><dt>Paper, if you prefer it</dt><dd>Print the chart as a clean PDF, in the key you play it in.</dd></div>
              </dl>
            </div>
            <figure className="lp-setlist">
              <figcaption>
                <span className="font-display">Friday at the Harbour</span>
                <span>{songs.length} songs</span>
              </figcaption>
              <ol>
                {[1, 0, 3, 2].map((n) => songs[n]).map((s) => (
                  <li key={s.slug}>
                    <a href={`/examples/${s.slug}`} target="_blank" rel="noopener">
                      <span className="lp-set-picture"><Image src={s.picture} alt="" fill sizes="96px" className="object-cover" style={{ objectPosition: s.look.focus }} /></span>
                      <span className="lp-set-title" style={{ fontFamily: s.style.title.fontFamily }}>{s.title}<small>{s.artist}</small></span>
                      <span className="lp-set-key">{songKey(s.lines)}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </figure>
          </div>
        </section>

        {/* ── Pricing ──────────────────────────────────────────────────────── */}
        <section id="pricing" className="lp-pricing scroll-mt-16">
          <div className="lp-wide">
            <div className="lp-head">
              <h2>{freeSongs ? `Your first ${freeSongs} songs are free` : "Start free"}</h2>
              <p>The free plan has the whole editor and play mode. Go Pro when the songbook grows.</p>
            </div>
            <PlanPicker free={{ rows: freeRows, href: start.href, label: start.label }} terms={terms} saving={yearlySavingPercent()} />
            <p className="lp-foot-note">Payments go through Stripe. Cancel any time from your account page.</p>
          </div>
        </section>

        <FaqSection />

        {/* ── Closing ── */}
        <section id="get-started" className="lp-closing">
          <Image src="/examples/burning-gold-bg.jpg" alt="" fill sizes="100vw" className="object-cover" style={{ objectPosition: "50% 60%" }} />
          <div className="lp-wide">
            <h2 className="font-display">
              <Chorded chord="Am">What</Chorded> are you <Chorded chord="F">playing</Chorded> <Chorded chord="C">tonight?</Chorded>
            </h2>
            <SongSearch from="home-bottom-search" id="closing-song" />
            {!signedIn && (
              <p className="lp-ways">
                <span>No song in mind?</span>
                <CtaLink from="home-bottom" href={start.href}>Open a demo song</CtaLink>
              </p>
            )}
          </div>
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="bg-ink py-10 text-stone-400">
        <div className="lp-wide flex flex-col items-center justify-between gap-6 sm:flex-row">
          <Wordmark onInk className="text-lg" />
          <nav className="flex flex-wrap items-center justify-center gap-x-6 text-sm [&>a:hover]:text-white [&>a]:py-2 [&>a]:transition-colors">
            <Link href="#pricing">Pricing</Link>
            <Link href="#faq">Questions</Link>
            <Link href="/songs">My songs</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <a href="mailto:claes@clavos.se">Contact</a>
          </nav>
          <p className="text-sm">© {new Date().getFullYear()} ChordSheetMaker.ai</p>
        </div>
        <div className="lp-wide mt-4 text-center sm:text-right">
          <BuildStamp className="font-mono text-[10px] text-white/15" />
        </div>
      </footer>

      <ScrollToTop tone="ink" late />
    </div>
  );
}
