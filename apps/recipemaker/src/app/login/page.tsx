import Link from "next/link";
import { signIn, googleEnabled, emailEnabled } from "@/lib/auth";
import SignInIntro from "@/components/marketing/SignInIntro";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  const nothingConfigured = !googleEnabled && !emailEnabled;

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-16">
      <Link href="/" className="font-display mb-8 text-lg font-extrabold">
        Recipe<span className="text-accent">Book</span>Maker
      </Link>
      <SignInIntro />

      {nothingConfigured && (
        // Visible only in local development before OAuth is set up — better than
        // a login page with no buttons and no explanation.
        <p className="mt-8 rounded-xl bg-accent-soft p-4 text-sm text-accent-ink">
          No sign-in method is configured. Set <code>GOOGLE_CLIENT_ID</code> and{" "}
          <code>GOOGLE_CLIENT_SECRET</code>, or <code>RESEND_API_KEY</code>, in{" "}
          <code>apps/recipemaker/.env</code>.
        </p>
      )}

      {googleEnabled && (
        <form
          className="mt-8"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/recipes" });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-full bg-ink px-6 py-3 cursor-pointer font-semibold text-paper-raised"
          >
            Continue with Google
          </button>
        </form>
      )}

      {emailEnabled && (
        <form
          className="mt-3 space-y-3"
          action={async (formData: FormData) => {
            "use server";
            await signIn("resend", {
              email: String(formData.get("email") ?? ""),
              redirectTo: "/recipes",
            });
          }}
        >
          <input
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            aria-label="Your email address"
            autoComplete="email"
            className="w-full rounded-full border border-rule bg-paper-raised px-5 py-3 text-base"
          />
          <button
            type="submit"
            className="w-full rounded-full border border-rule px-6 py-3 cursor-pointer font-semibold"
          >
            Email me a sign-in link
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-ink-muted">New here? Signing in makes your account too. It is free, and no card is needed.</p>
    </main>
  );
}
