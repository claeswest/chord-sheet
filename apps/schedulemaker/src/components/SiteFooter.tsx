// The foot of every page that is read rather than worked in: the mark, one
// sentence about what this is, and the places there are to go.
//
// Since 6 Dec 2026. The owner asked for the start page to be laid out in
// blocks with a colour each, and for a foot that goes with it on the whole
// site. Until then a page simply ended where its text did, and the links to
// the guides were a row of small grey words at the very bottom of the start
// page ("Läs mer"). They are here now, so a guide leads to the other guides
// and to the start, and a crawler finds them from any page.
//
// Dark, in the site's own colour taken almost to black: it is the one place
// on a page of pale blocks that says the page has ended.
//
// Along its top edge runs a school day in the mark's own colours, and it ends
// in a line of its own: who runs the site, and the two pages that are terms
// rather than places to go (22 Dec 2026). No year there: these pages are built
// once and would go on saying the year they were built in.
//
// Not in the editor, where the page is a work surface with its own bar along
// the bottom, not on the page the PDF is printed from, and not in /admin.
// Rendered outside <main>, like SiteHeader, so that it is as wide as the
// window; `no-print` because a page of this site that is printed is a
// schedule.

import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";
import { GUIDE_LINKS } from "@/lib/guideLinks";
import { CONTACT } from "@/lib/site";

export default function SiteFooter({
  accounts = false,
}: {
  /** Whether this site has accounts: "Mina scheman" and Plus exist only then. */
  accounts?: boolean;
}) {
  return (
    <footer className="site-footer no-print">
      <div className="site-footer-in">
        <div className="site-footer-about">
          <Link href="/" className="site-footer-home">
            <LogoMark size={30} />
            <Wordmark />
          </Link>
          <p>
            Fota schemat som kom hem från skolan och få ett tydligt, färgglatt schema som barnen
            faktiskt kan läsa.
          </p>
          <a href={`mailto:${CONTACT}`} className="site-footer-mail">
            <svg viewBox="0 0 24 24" aria-hidden focusable="false">
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <path d="m4 7.5 8 6 8-6" />
            </svg>
            {CONTACT}
          </a>
        </div>

        <nav aria-label="Sajten" className="site-footer-places">
          <h2>På sajten</h2>
          <ul>
            <li>
              <Link href="/">Gör ett schema</Link>
            </li>
            <li><Link href="/produkter">Produkter</Link></li>
            <li><Link href="/inspiration">Inspiration</Link></li>
            {accounts && (
              <li>
                <Link href="/scheman">Mina scheman</Link>
              </li>
            )}
            {accounts && (
              <li>
                <Link href="/plus">Plus</Link>
              </li>
            )}
          </ul>
        </nav>

        <nav aria-label="Guider" className="site-footer-guides">
          <h2>Guider</h2>
          <ul>
            {GUIDE_LINKS.map((g) => (
              <li key={g.slug}>
                <Link href={`/${g.slug}`}>{g.linkText}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-footer-end">
          <p>Fixa schemat drivs av HB Clavos</p>
          <nav aria-label="Villkor">
            <ul>
              <li><Link href="/affisch#villkor">Kontakt och köpvillkor</Link></li>
              <li><Link href="/integritet">Integritet</Link></li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
