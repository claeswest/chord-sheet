import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { activityTotals, recentActivity } from "@/lib/adminData";
import { eventDetail, eventLabel, when } from "@/lib/adminFormat";

// What the log already knows. Every row here was written by a feature doing
// its job, and each holds numbers and labels, never what is on a schedule
// (lib/activity.ts). One kind of row has no account behind it and never had:
// "Read a schedule", which is written for everyone.

export default async function AdminActivity({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  await requireAdmin();

  const { type } = await searchParams;
  const [rows, totals] = await Promise.all([recentActivity(100, type), activityTotals()]);

  return (
    <>
      <h2>What gets used</h2>
      <div className="admin-pills">
        {/* The counts double as the filter — the thing you want after seeing
            "Saved a schedule 41" is those 41 rows. */}
        <Link href="/admin/activity" aria-current={!type ? "true" : undefined}>
          All
        </Link>
        {totals.map((t) => (
          <Link
            key={t.type}
            href={`/admin/activity?type=${encodeURIComponent(t.type)}`}
            aria-current={type === t.type ? "true" : undefined}
          >
            {eventLabel(t.type)} <strong>{t.count}</strong>
          </Link>
        ))}
      </div>
      {totals.length === 0 && <p className="admin-empty">Nothing logged yet.</p>}

      <h2>Latest</h2>
      <ul className="admin-rows admin-rows-wide">
        {rows.map((r) => {
          const detail = eventDetail(r.type, r.meta);
          return (
            <li key={r.id}>
              <span>
                <span className="admin-when">{when(r.createdAt)}</span>
                {eventLabel(r.type)}
                {detail && <span className="admin-faint"> · {detail}</span>}
              </span>
              {r.userId ? (
                <Link href={`/admin/users/${r.userId}`} className="admin-aside">
                  {r.email}
                </Link>
              ) : (
                <span className="admin-aside">{r.type === "schedule_read" ? "anyone" : "account removed"}</span>
              )}
            </li>
          );
        })}
      </ul>

      {rows.length === 0 && totals.length > 0 && <p className="admin-empty">Nothing of that kind.</p>}
    </>
  );
}
