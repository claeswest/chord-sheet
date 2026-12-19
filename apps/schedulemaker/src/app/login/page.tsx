import Link from "next/link";
import { redirect } from "next/navigation";
import { accountsEnabled, currentUserId, emailEnabled, googleEnabled, signIn } from "@/lib/auth";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

// `?next=save` is how the editor's "Spara schemat" arrives here. The schedule
// being worked on stays in the browser while its owner signs in, and `/schema?spara=1`
// on the way back is what tells the editor to save it without being asked twice.

export const metadata = {
  title: "Logga in – Fixa schemat",
  robots: { index: false, follow: false },
};

// Rendered for each request, never at build time: what it shows depends on
// who is signed in, and on settings that exist only where it runs.
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!accountsEnabled) redirect("/");
  const { next, error } = await searchParams;
  const after = next === "save" ? "/schema?spara=1" : next === "plus" ? "/plus" : "/scheman";
  if (await currentUserId()) redirect(after);

  const nothingConfigured = !googleEnabled && !emailEnabled;

  return (
    <>
      <SiteHeader current="login" />
      <main className="auth-page login-page">
        <div className="login-card">
          <svg className="login-sheet" viewBox="0 0 124 84" aria-hidden="true">
            <rect x="28" y="12" width="72" height="59" rx="10" fill="#e1d6ff" transform="rotate(10 64 42)" />
            <g transform="rotate(-7 60 42)">
              <rect x="23" y="12" width="74" height="59" rx="9" fill="white" stroke="#5728c7" strokeWidth="2" />
              <path d="M24 28v-7a8 8 0 0 1 8-8h56a8 8 0 0 1 8 8v7Z" fill="#7024e8" />
              <path d="M40 8v11m40-11v11" stroke="#33186c" strokeWidth="4" strokeLinecap="round" />
              {["#ffc65c", "#eae6fc", "#8ce2d2", "#eae6fc", "#fa99b7", "#eae6fc", "#eae6fc", "#b8a0fc"].map((fill, i) => (
                <rect key={i} x={30 + i % 4 * 16} y={34 + Math.floor(i / 4) * 16} width="12" height="12" rx="3" fill={fill} />
              ))}
            </g>
            <path d="M12 19q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9M111 45q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11" fill="#8752ed" />
          </svg>
          <h1>Logga in eller skapa konto</h1>
          <p className="auth-lead">
            {next === "plus"
              ? "Logga in för att koppla Plus till ditt konto. Du kommer sedan tillbaka till Plus-sidan."
              : next === "save"
                ? "Logga in så sparas ditt schema automatiskt under Mina scheman."
                : "Spara dina scheman och öppna dem igen på mobilen eller datorn."}
          </p>

          {error && (
            <p className="error" role="alert">
              Det gick inte att logga in. Försök igen.
            </p>
          )}

          {nothingConfigured && (
            // Only ever seen on a laptop before a sign-in method is set up — better
            // than a login page with no buttons and no explanation.
            <p className="auth-note">
              Inget sätt att logga in är inställt. Sätt <code>GOOGLE_CLIENT_ID</code> och{" "}
              <code>GOOGLE_CLIENT_SECRET</code>, eller <code>RESEND_API_KEY</code>, i{" "}
              <code>apps/schedulemaker/.env</code>.
            </p>
          )}

          {googleEnabled && (
            <form
              action={async () => {
                "use server";
                await signIn("google", { redirectTo: after });
              }}
            >
              <button type="submit" className="auth-button login-google">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
                  <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9Z" />
                  <path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z" />
                </svg>
                Fortsätt med Google
              </button>
            </form>
          )}

          {emailEnabled && (
            <form
              className="auth-email"
              action={async (formData: FormData) => {
                "use server";
                await signIn("resend", {
                  email: String(formData.get("email") ?? ""),
                  redirectTo: after,
                });
              }}
            >
              <label>
                <span>E-postadress</span>
                <input name="email" type="email" required autoComplete="email" placeholder="du@exempel.se" />
              </label>
              <button type="submit" className={googleEnabled ? "auth-button" : "primary auth-button"}>
                Mejla mig en inloggningslänk
              </button>
            </form>
          )}

          <p className="login-info">Första gången du loggar in skapas ett gratis konto.</p>
          {next !== "plus" && (
            <div className="login-guest">
              <Link href={next === "save" ? "/schema" : "/"}>
                {next === "save" ? "Tillbaka till mitt schema" : "Skapa och skriv ut utan konto"} →
              </Link>
            </div>
          )}
        </div>
        <p className="hint auth-foot">
          Du kan när som helst ta bort dina sparade scheman eller hela kontot.{" "}
          <Link href="/integritet">Läs mer om integritet</Link>
        </p>
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
