import type { Metadata } from "next";
import SchedulerApp from "@/components/SchedulerApp";

// Title and description are the site's own, from the layout. This says only
// which address is the start page's: the same page is also what answers on
// the old vercel.app name, and a search engine should file both under one.
export const metadata: Metadata = { alternates: { canonical: "/" } };

// The start page: what this is, and where a timetable is uploaded. The schedule
// itself is at /schema. See SchedulerApp for why they are two addresses and
// one component.
export default function StartPage() {
  return <SchedulerApp view="start" />;
}
