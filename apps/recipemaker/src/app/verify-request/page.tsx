import Link from "next/link";

export const metadata = { title: "Check your email", robots: { index: false } };

// Where NextAuth sends someone after "Email me a sign-in link" (see
// pages.verifyRequest in lib/auth.ts).
export default function VerifyRequestPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <Link href="/" className="font-display mb-8 text-lg font-extrabold">
        Recipe<span className="text-accent">Book</span>Maker
      </Link>
      <h1 className="font-display text-4xl font-extrabold leading-tight">Check your email</h1>
      <p className="font-body mt-3 text-lg leading-relaxed text-ink-muted">
        A sign-in link is on its way. Open it on this device, in this browser, and you&apos;re in. It works once, for 24 hours.
      </p>
      <p className="font-body mt-4 text-lg leading-relaxed text-ink-muted">
        Nothing after a few minutes? Look in the spam folder, or{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">ask for a new one</Link>.
      </p>
    </main>
  );
}
