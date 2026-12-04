import { notFound } from "next/navigation";
import { connection } from "next/server";
import { currentUserId } from "./auth";
import { prisma } from "./prisma";

/**
 * Whether the signed-in person runs this product.
 *
 * ADMIN_EMAILS, a comma-separated setting on the server, as in the other two
 * apps. With it unset nobody is an admin and /admin does not exist, which is
 * the right answer for a deployment nobody has decided to look into.
 *
 * A near-copy of the other apps' rather than shared code: it reads the
 * session, and packages/core is forbidden from importing auth.
 *
 * It asks through currentUserId, like everything else here, so a deployment
 * without a database answers "nobody" instead of throwing.
 */
export async function isAdmin(): Promise<boolean> {
  // First, before anything can return: who is asking is only known when
  // someone asks. Without it, and with ADMIN_EMAILS unset while building, the
  // early return below answered without ever needing a request — and the
  // build wrote /admin, /admin/users and /admin/activity out as three fixed
  // pages, to be served to everyone as they were on the day of the build. The
  // build's own list of routes showed it (○ where it should say ƒ). The same
  // trap is described at currentUserId in lib/auth.ts.
  await connection();

  if (adminEmails().length === 0) return false;

  const id = await currentUserId();
  if (!id) return false;
  const user = await prisma.user.findUnique({ where: { id }, select: { email: true } });
  return isAdminEmail(user?.email);
}

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Whether an address is on the list — for a caller that already knows whose
 * address it is, having looked the account up for its own reasons.
 *
 * /api/me uses it to tell the header to draw a link to /admin. That link is a
 * convenience and nothing else: the pages check for themselves, with isAdmin.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && adminEmails().includes(email.trim().toLowerCase()));
}

/**
 * The same check, for a page: anyone who isn't an admin gets a 404.
 *
 * Every page under /admin starts with this, as well as the layout above them.
 * The layout alone is not enough: Next leaves a layout out when the request
 * says the browser already has it, and then only the page runs. The recipe
 * app found that out the hard way on 26 Nov 2026 — its admin pages answered a
 * signed-out request made that way — and the note in its app/admin/layout.tsx
 * tells the story. The pages are what read other people's data, so the pages
 * ask.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) notFound();
}
