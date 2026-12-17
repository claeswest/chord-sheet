import type { Metadata } from "next";
import SchedulerApp from "@/components/SchedulerApp";
import { posterOffer } from "@/lib/posters";

// The editor: steps two and three, for the schedule this browser has open.
// With none, it sends the visitor to the start page. Not for search engines:
// to anyone else it is an empty page.
export const metadata: Metadata = {
  title: "Ditt schema – Fixa schemat",
  robots: { index: false, follow: false },
};

// Asked per request, not when the site is built: whether posters are for sale
// is a setting on the server, and turning it on should not need a new build.
export const dynamic = "force-dynamic";

export default function EditorPage() {
  return <SchedulerApp view="editor" posters={posterOffer()} />;
}
