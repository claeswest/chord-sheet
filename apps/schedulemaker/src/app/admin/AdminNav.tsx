"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The admin tabs, with the page you are on marked. A client component only
// for that: the layout is not drawn again when moving between admin pages, so
// it cannot know which one is open.

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "People" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/activity", label: "Activity" },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin">
      <span className="admin-mark">Admin</span>
      <div className="admin-tabs">
        {TABS.map((t) => {
          const on = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
