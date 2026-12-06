import type { Metadata } from "next";
import { Lexend, Lora, Caveat, Shrikhand, Bebas_Neue, Pixelify_Sans, Oxanium, Inter } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });
// Retro's heading, and nothing else. One weight, which is all the face has,
// and not preloaded: it is fetched by the sheet that asks for it, not by
// every visitor to every page on the chance that one of them will.
const shrikhand = Shrikhand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-shrikhand",
  display: "swap",
  preload: false,
});
// One face each for Sport, TV-spel and Robot, on the same terms: fetched by
// the sheet that asks for it and by nobody else.
const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
  display: "swap",
  preload: false,
});
const pixelify = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixelify", display: "swap", preload: false });
const oxanium = Oxanium({ subsets: ["latin"], variable: "--font-oxanium", display: "swap", preload: false });
// Kontor, Business and Minimal: the styles for work. On the same terms as the
// four above. Without it they would be set in whatever sans-serif the
// computer has, which on Windows is Arial — and Grafit is that already.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });

const DESCRIPTION =
  "Fota schemat som kom hem från skolan och få ett tydligt, färgglatt schema med riktiga namn – redo för kylskåpet. Gratis och utan konto.";
const TITLE = "Fixa schemat – ett skolschema som barnen faktiskt kan läsa";

// The favicon and the iPhone home-screen icon are files next to this one
// (icon.svg, apple-icon.png), which Next links on its own.
export const metadata: Metadata = {
  // What the short addresses in each page's metadata are short for: a page
  // that says its canonical address is "/veckoschema-for-barn" means this
  // site's. Without it those are built against the address of whichever
  // deployment happened to render the page.
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Fixa schemat",
  // What a link shows when it is pasted into a chat — which, for a thing
  // parents tell each other about, is how most people will first see it.
  openGraph: {
    type: "website",
    locale: "sv_SE",
    siteName: "Fixa schemat",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <body className={`${lexend.variable} ${lora.variable} ${caveat.variable} ${shrikhand.variable} ${bebas.variable} ${pixelify.variable} ${oxanium.variable} ${inter.variable}`}>{children}</body>
    </html>
  );
}
