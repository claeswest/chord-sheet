import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getAdminUser } from "@/lib/adminData";
import { ago, billingLabel, day, eventDetail, eventLabel, when } from "@/lib/adminFormat";

// One person: who they are, what plan they are on, how many schedules they
// have saved and when, and what the activity log says they have done.
//
// Not their schedules. The recipe app's admin opens a person's recipes; here
// the equivalent would be a child's name, class, school and teachers, and the
// privacy page says a stored schedule is shown to nobody but its owner. So a
// schedule appears as two dates and whether it has a live link, and nothing
// here leads any further in. See the note at the top of lib/adminData.ts.

export const metadata: Metadata = { title: "Admin · person – Fixa schemat" };

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="admin-label">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const SIGN_IN: Record<string, string> = { google: "Google", resend: "Email link", email: "Email link" };

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();

  const { id } = await params;
  const user = await getAdminUser(id);
  if (!user) notFound();

  const signIn = user.providers.length
    ? [...new Set(user.providers.map((p) => SIGN_IN[p] ?? p))].join(", ")
    : "Email link";

  return (
    <>
      <p className="admin-back">
        <Link href="/admin/users">← All people</Link>
      </p>

      <header className="admin-person">
        <h2>{user.name || user.email}</h2>
        <p>
          <a href={`mailto:${user.email}`}>{user.email}</a>
          <span>{billingLabel(user)}</span>
          {!user.hasStripeCustomer && <span className="admin-faint">never been through checkout</span>}
        </p>
      </header>

      <dl className="admin-facts">
        <Fact label="Joined">{day(user.createdAt)}</Fact>
        <Fact label="Last active">
          {user.lastActive ? <span title={when(user.lastActive)}>{ago(user.lastActive)}</span> : "—"}
        </Fact>
        <Fact label="Saved schedules">{user.schedules}</Fact>
        <Fact label="Live links">{user.links}</Fact>
        <Fact label="Signs in with">{signIn}</Fact>
      </dl>

      <div className="admin-two">
        <section>
          <h3>
            Saved schedules <span className="admin-faint">{user.schedules}</span>
          </h3>
          {user.scheduleList.length === 0 ? (
            <p className="admin-empty">Nothing saved. They may still have made and printed one.</p>
          ) : (
            <>
              <ul className="admin-rows admin-rows-wide">
                {user.scheduleList.map((s, i) => (
                  <li key={i}>
                    <span>Saved {day(s.createdAt)}</span>
                    <span className="admin-aside">
                      {s.updatedAt.getTime() - s.createdAt.getTime() > 60_000
                        ? `changed ${ago(s.updatedAt)}`
                        : "not changed since"}
                      {s.linked ? " · live link" : ""}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="admin-hint">
                Dates only. What is on a schedule is the family&apos;s, and is not shown here.
              </p>
            </>
          )}
        </section>

        <section>
          <h3>What they have done</h3>
          {user.timeline.length === 0 ? (
            <p className="admin-empty">Nothing logged.</p>
          ) : (
            <ul className="admin-rows admin-rows-wide">
              {user.timeline.map((r) => {
                const detail = eventDetail(r.type, r.meta);
                return (
                  <li key={r.id}>
                    <span>
                      {eventLabel(r.type)}
                      {detail && <span className="admin-faint"> · {detail}</span>}
                    </span>
                    <span className="admin-aside">{when(r.createdAt)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
