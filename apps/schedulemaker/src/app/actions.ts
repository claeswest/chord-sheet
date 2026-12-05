"use server";

// Server functions the client-side parts of the site call.
//
// In a file of their own because that is the only way a client component can
// have one: it cannot define a server function, only import it from a file
// marked like this one.

import { signOut } from "@/lib/auth";

/**
 * Sign out, and land on the start page.
 *
 * The header's "Logga ut", on every page. Nothing to check first: it ends the
 * session of whoever sent the request, and for someone not signed in it does
 * nothing at all.
 *
 * What happens to the schedule open in the browser is decided before this is
 * called, by the header (forgetSaved in SiteHeader.tsx): one saved in the
 * account is taken out of the browser, one never saved stays.
 */
export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
