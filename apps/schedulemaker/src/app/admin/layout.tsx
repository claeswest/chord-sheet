import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { isAdmin } from "@/lib/admin";

// The admin chrome, and the first of two gates.
//
// notFound() rather than a redirect or a 403: someone who isn't an admin
// should not learn that there is an admin section. A redirect confirms the
// route exists; a 404 says nothing.
//
// THIS GATE IS NOT ENOUGH ON ITS OWN. Next renders a page without its layout
// when the request says the browser already has that layout — which is how
// moving between two admin pages works, and which anyone can say in a request
// header, signed in or not. So every page under /admin starts with `await
// requireAdmin()` (lib/admin.ts), and a new page must too: the check here
// keeps the nav from being drawn for a stranger, the check in the page is
// what protects the data.
//
// In English, like the other two apps' admin sections, and unlike everything
// else in this app.

export const metadata: Metadata = {
  title: "Admin – Fixa schemat",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) notFound();

  return (
    <>
      <SiteHeader current="admin" />
      <main className="admin">
      <nav className="admin-nav" aria-label="Admin">
        <span className="admin-mark">Admin</span>
        <Link href="/admin">Overview</Link>
        <Link href="/admin/users">People</Link>
        <Link href="/admin/orders">Orders</Link>
        <Link href="/admin/activity">Activity</Link>
      </nav>
      {children}
      </main>
    </>
  );
}
