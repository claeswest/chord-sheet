import { redirect } from "next/navigation";
import Link from "next/link";
import { accountsEnabled, currentAccount } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import SiteHeader from "@/components/SiteHeader";
import SavedSchedules from "@/components/SavedSchedules";

// "Mina scheman" — everything the signed-in person has saved, and the way to
// delete the account with all of it. Signing out was here too, with the
// address; both are in the header now, on every page (SiteHeader).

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
      <header className="saved-head">
        <h1>Mina scheman</h1>
        {/* On a phone the header has no room for the address; here it has. */}
        <span className="saved-who hint">{user.email}</span>
      </header>

      <SavedSchedules />

      {/* Said quietly, under the list: which plan this is, and that there is
          another. Not above it — the schedules are what this page is for. */}
      <p className="saved-plan hint">
        Du har {PLANS[user.plan].name}.{" "}
        {user.plan === "plus" ? (
          <Link href="/plus">Vad som ingår</Link>
        ) : (
          <>
            Gör du scheman åt andra? <Link href="/plus">Läs om Plus</Link>
          </>
        )}
      </p>
      </main>
    </>
  );
}
