import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { findUsers, SHOWS, SORTS, type Show, type Sort } from "@/lib/adminData";
import { ago, billingLabel, day } from "@/lib/adminFormat";

// Search, filter, order and paging all live in the URL rather than in client
// state: /admin/users?show=plus&sort=active can be sent to yourself, survives
// a reload, and needs no JavaScript. Each row is a link to the person's own
// page.

const SHOW_LABELS: Record<Show, string> = {
  all: "Everyone",
  plus: "On Plus",
  interested: "Asked about Plus",
  empty: "Nothing saved",
};

export default async function AdminUsers({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; sort?: string; show?: string }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const q = params.q ?? "";
  // Anything not on the list is the default, so a mistyped address still
  // shows a page rather than an error.
  const sort: Sort = SORTS.find((s) => s === params.sort) ?? "joined";
  const show: Show = SHOWS.find((s) => s === params.show) ?? "all";
  const data = await findUsers({ query: q, page: Number(params.page) || 1, sort, show });

  /** This page's address with some of it changed; defaults are left out. */
  const link = (change: { q?: string; page?: number; sort?: Sort; show?: Show }) => {
    const next = { q, sort, show, page: 1, ...change };
    const query = new URLSearchParams({
      ...(next.q ? { q: next.q } : {}),
      ...(next.show !== "all" ? { show: next.show } : {}),
      ...(next.sort !== "joined" ? { sort: next.sort } : {}),
      ...(next.page > 1 ? { page: String(next.page) } : {}),
    }).toString();
    return query ? `/admin/users?${query}` : "/admin/users";
  };

  /** A column heading that sorts by its column. All three sort newest or most first. */
  const sortHead = (label: string, by: Sort) =>
    sort === by ? (
      <span className="admin-sorted" aria-sort="descending">
        {label} ↓
      </span>
    ) : (
      <Link href={link({ sort: by })}>{label}</Link>
    );

  return (
    <>
      <div className="admin-head">
        <h2>
          People <span className="admin-faint">{data.total}</span>
        </h2>

        {/* A plain GET form: no client component, and the result is a URL.
            The hidden fields carry the filter and the order through a search. */}
        <form className="admin-search">
          {show !== "all" && <input type="hidden" name="show" value={show} />}
          {sort !== "joined" && <input type="hidden" name="sort" value={sort} />}
          <input name="q" defaultValue={q} placeholder="Search name or email…" aria-label="Search" />
          <button>Search</button>
          {q && (
            <Link href={link({ q: "" })} className="admin-clear">
              Clear
            </Link>
          )}
        </form>
      </div>

      <div className="admin-pills">
        {SHOWS.map((s) => (
          <Link key={s} href={link({ show: s })} aria-current={show === s ? "true" : undefined}>
            {SHOW_LABELS[s]}
          </Link>
        ))}
      </div>

      <div className="admin-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Person</th>
              <th>{sortHead("Saved", "schedules")}</th>
              <th>{sortHead("Last active", "active")}</th>
              <th>{sortHead("Joined", "joined")}</th>
              <th>Plan</th>
            </tr>
          </thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link href={`/admin/users/${u.id}`} className="admin-name">
                    {u.name || u.email}
                  </Link>
                  {u.name && <span className="admin-sub">{u.email}</span>}
                </td>
                {/* Nought is not a failure here the way it is in the other
                    apps: a schedule can be made, printed and never saved. */}
                <td className={u.schedules === 0 ? "admin-faint" : undefined}>{u.schedules}</td>
                <td>{u.lastActive ? ago(u.lastActive) : "—"}</td>
                <td>{day(u.createdAt)}</td>
                <td>{billingLabel(u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.users.length === 0 && (
        <p className="admin-empty">
          {q
            ? `Nobody matches “${q}”${show !== "all" ? " under this filter" : ""}.`
            : show !== "all"
              ? "Nobody here right now."
              : "Nobody has signed up yet."}
        </p>
      )}

      {data.pages > 1 && (
        <div className="admin-pages">
          {data.page > 1 ? (
            <Link href={link({ page: data.page - 1 })}>← Previous</Link>
          ) : (
            <span className="admin-faint">← Previous</span>
          )}
          <span className="admin-faint">
            Page {data.page} of {data.pages}
          </span>
          {data.page < data.pages ? (
            <Link href={link({ page: data.page + 1 })}>Next →</Link>
          ) : (
            <span className="admin-faint">Next →</span>
          )}
        </div>
      )}
    </>
  );
}
