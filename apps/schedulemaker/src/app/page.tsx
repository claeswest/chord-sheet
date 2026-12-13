import type { Metadata } from "next";
import SchedulerApp from "@/components/SchedulerApp";
import { accountsEnabled, googleEnabled } from "@/lib/auth";

// Title and description are the site's own, from the layout. This says only
// which address is the start page's: the same page is also what answers on
// the old vercel.app name, and a search engine should file both under one.
export const metadata: Metadata = { alternates: { canonical: "/" } };

// The start page: what this is, and where a timetable is uploaded. The schedule
// itself is at /schema. See SchedulerApp for why they are two addresses and
// one component.
//
// Whether the site has accounts is said here, where the page is made, so that
// the Plus styles are in the page as it arrives. The app also asks /api/me,
// but that answer comes a moment later, and until 6 Dec 2026 the page first
// showed the free styles and then grew by a row when it came.
export default function StartPage() {
  return <SchedulerApp view="start" accounts={accountsEnabled} google={googleEnabled} />;
}
