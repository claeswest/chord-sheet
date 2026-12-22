import { redirect } from "next/navigation";
import { accountsEnabled, currentAccount } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { postersEnabled } from "@/lib/posters";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SavedSchedules from "@/components/SavedSchedules";

// "Mina scheman" — everything the signed-in person has saved, and the way to
// delete the account with all of it. Signing out was here too; it is in the
// header now, on every page (SiteHeader).

export const metadata = {
  title: "Mina scheman – Fixa schemat",
  robots: { index: false, follow: false },
};

// Rendered for each request, never at build time: what it shows depends on
// who is signed in, and on settings that exist only where it runs.
export const dynamic = "force-dynamic";

export default async function MySchedulesPage() {
  if (!accountsEnabled) redirect("/");
  const user = await currentAccount();
  if (!user) redirect("/login");

  return (
    <>
      <SiteHeader current="saved" />
      <main className="app saved-page">
      {/* The heading, the list, and under it the account: who is signed in,
          which plan, and the way to delete it all. One component, because
          the first and the last of those share the list's own state. */}
      <SavedSchedules
        email={user.email}
        planName={PLANS[user.plan].name}
        plus={user.plan === "plus"}
        orders={postersEnabled()}
      />
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
