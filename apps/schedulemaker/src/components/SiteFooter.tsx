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
// Not in the editor, where the page is a work surface with its own bar along
// the bottom, not on the page the PDF is printed from, and not in /admin.
// Rendered outside <main>, like SiteHeader, so that it is as wide as the
// window; `no-print` because a page of this site that is printed is a
// schedule.

import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";
import { GUIDE_LINKS } from "@/lib/guideLinks";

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
        </div>

        <nav aria-label="Sajten">
          <h2>Fixa schemat</h2>
          <ul>
            <li>
              <Link href="/">Gör ett schema</Link>
            </li>
            <li><Link href="/produkter">Produkter</Link></li>
            <li><Link href="/affisch#villkor">Kontakt och köpvillkor</Link></li>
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
            <li>
              <Link href="/integritet">Integritet</Link>
            </li>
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
      </div>
    </footer>
  );
}
