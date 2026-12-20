import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getAttention, getOverview, recentActivity, recentUsers, type Person } from "@/lib/adminData";
import { kronor, postersEnabled } from "@/lib/posters";
import { attentionFor, getPosterSales } from "@/lib/posterAdmin";
import { getTrends, DAYS } from "@/lib/adminTrends";
import { OrderTable } from "./PosterOrders";
import { Trend } from "./Trend";
import { ago, billingLabel, day, eventDetail, eventLabel } from "@/lib/adminFormat";
import { plusPrice, priceInWords } from "@/lib/stripe";

// Read-only on purpose. This answers "what is happening" and offers no way to
// change anything — an admin panel that can edit accounts is a much larger
// thing to get right, and nothing here needs it yet.
//
// And it counts accounts, with one exception. Most schedules are made by
// someone who never signs in, and until 13 Dec 2026 nothing recorded those:
// the owner's wife made one and he could not see that anyone had. Since then
// each read writes one row — when, picture or text, how many lessons — with
// no account and no address, and "Schedules read" counts those rows. Still no
// measurement of visitors: who came, from where and to which page is recorded
// nowhere. "About these numbers" at the foot of the page says which is which.

/** A headline figure, with its last days as bars when there are any. */
function Kpi({
  label,
  value,
  hint,
  tone,
  children,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone: "people" | "reads" | "sales" | "saved";
  children?: React.ReactNode;
}) {
  return (
    <div className={`admin-kpi tone-${tone}`}>
      <p className="admin-label">{label}</p>
      <p className="admin-figure">{value}</p>
      {hint && <p className="admin-hint">{hint}</p>}
      {children}
    </div>
  );
}

/** A smaller figure, in a strip under the headline ones. */
function Mini({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="admin-mini">
      <span className="admin-mini-value">{value}</span>
      <span className="admin-mini-label">{label}</span>
      {hint && <span className="admin-mini-hint">{hint}</span>}
    </div>
  );
}

/** One of the attention lists. Draws nothing when the list is empty. */
function Group({
  title,
  why,
  people,
}: {
  title: string;
  /** What to do about it, in a line. */
  why: string;
  people: (Person & { detail: string })[];
}) {
  if (people.length === 0) return null;
  return (
    <div className="admin-card">
      <p className="admin-card-title">
        {title} <span className="admin-count">{people.length}</span>
      </p>
      <p className="admin-hint">{why}</p>
      <ul className="admin-rows">
        {people.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/users/${p.id}`}>{p.name || p.email}</Link>
            <span className="admin-aside">{p.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export default async function AdminOverview() {
  await requireAdmin();

  const [o, users, attention, price, posters, trends, activity] = await Promise.all([
    getOverview(),
    recentUsers(8),
    getAttention(),
    plusPrice(),
    getPosterSales(),
    getTrends(),
    recentActivity(8),
  ]);

  const attentionOrders = posters?.orders.filter((p) => attentionFor(p)) ?? [];
  // The rest, newest first: an order needing a look is in its own list above.
  const latestOrders = posters?.orders.filter((p) => !attentionOrders.includes(p)).slice(0, 5) ?? [];
  const nothingToDo =
    attention.paymentProblems.length +
      attention.leaving.length +
      attention.interested.length +
      attention.neverStarted.length +
      attentionOrders.length ===
    0;
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Stockholm",
  });
  const printsOn = postersEnabled();

  return (
    <>
      <header className="admin-top">
        <div>
          <h1>Overview</h1>
          <p className="admin-today">{today}</p>
        </div>
        <div className="admin-chips">
          <span className={`admin-chip ${printsOn ? "on" : "off"}`}>
            {printsOn ? "Prints on sale" : "Prints not on sale"}
          </span>
          <span className={`admin-chip ${price ? "on" : "off"}`}>
            {price ? `Plus ${priceInWords(price)}` : "Plus not on sale"}
          </span>
          {nothingToDo ? (
            <span className="admin-chip on">Nothing needs you</span>
          ) : (
            <a href="#attention" className="admin-chip warn">Something needs you ↓</a>
          )}
        </div>
      </header>

      <section className="admin-kpis">
        <Kpi tone="reads" label="Schedules read" value={o.reads.total} hint={`${o.reads.last7} in the last 7 days · anyone`}>
          {trends && <Trend days={trends.days} values={trends.reads} label="read" />}
        </Kpi>
        <Kpi tone="people" label="People" value={o.users.total} hint={`${o.users.last7} joined in the last 7 days`}>
          {trends && <Trend days={trends.days} values={trends.people} label="joined" />}
        </Kpi>
        <Kpi
          tone="sales"
          label="Print sales"
          value={posters ? kronor(posters.sales) : "–"}
          hint={posters ? `${posters.paid} orders · ${posters.paid7} in the last 7 days` : "the order table could not be read"}
        >
          {trends && <Trend days={trends.days} values={trends.sales} label="paid" format={kronor} />}
        </Kpi>
        <Kpi
          tone="saved"
          label="Saved schedules"
          value={o.schedules.total}
          hint={`${o.schedules.last7} in the last 7 days`}
        >
          {trends && <Trend days={trends.days} values={trends.saved} label="saved" />}
        </Kpi>
      </section>
      {trends && (
        <p className="admin-trend-note">
          Bars: each of the last {DAYS} days, today darkest. Hover a bar for its day.
          {sum(trends.reads) === 0 && sum(trends.people) === 0 ? " Quiet fortnight." : ""}
        </p>
      )}

      <section className="admin-strip">
        <Mini label="paying for Plus" value={o.plus.paying} hint={o.plus.given ? `${o.plus.given} given` : undefined} />
        <Mini label="asked about Plus" value={o.interested} />
        <Mini label="with a schedule" value={o.users.withSchedule} hint={o.users.total ? `of ${o.users.total} people` : undefined} />
        <Mini label="live links" value={o.schedules.linked} />
        <Mini label="joined this month" value={o.users.last30} />
        {o.plus.leaving + o.plus.failing > 0 && (
          <Mini label="Plus leaving or failing" value={o.plus.leaving + o.plus.failing}
            hint={`${o.plus.leaving} leaving · ${o.plus.failing} failing`} />
        )}
      </section>

      {!nothingToDo && (
        <>
          <h2 id="attention">Needs attention</h2>
          <div className="admin-groups">
            {attentionOrders.length > 0 && (
              <div className="admin-card admin-card-alert">
                <p className="admin-card-title">
                  Print orders <span className="admin-count">{attentionOrders.length}</span>
                </p>
                <p className="admin-hint">
                  Paid and not taken by Gelato, failed there, or cancelled without a refund.{" "}
                  <a href="#print-orders">See below ↓</a>
                </p>
              </div>
            )}
            <Group
              title="Payment failed"
              why="Stripe is retrying. A note from you often gets the card fixed."
              people={attention.paymentProblems.map((p) => ({ ...p, detail: p.status }))}
            />
            <Group
              title="Leaving"
              why="Cancelled, access still running. Worth asking why."
              people={attention.leaving.map((p) => ({ ...p, detail: `until ${day(p.at)}` }))}
            />
            <Group
              title="Asked about Plus"
              why="They pressed the button to be told when it can be bought, and are not on it."
              people={attention.interested.map((p) => ({ ...p, detail: ago(p.at) }))}
            />
            <Group
              title="Signed up, saved nothing"
              why="In the last two weeks. They may have printed and left, which is fine."
              people={attention.neverStarted.map((p) => ({ ...p, detail: `joined ${ago(p.joined)}` }))}
            />
          </div>
        </>
      )}

      <div className="admin-head" id="print-orders">
        <h2>Print orders</h2>
        <Link href="/admin/orders" className="admin-more">all orders →</Link>
      </div>
      {!posters ? (
        <p className="admin-empty">The poster table could not be read (is it in this database? npx prisma db push).</p>
      ) : (
        <>
          <section className="admin-strip admin-strip-tight">
            <Mini
              label="sales after refunds"
              value={kronor(posters.sales)}
              hint={posters.stripe
                ? `${kronor(Math.round(posters.sales * 0.8))} excl. VAT${posters.refunded ? ` · ${kronor(posters.refunded)} refunded` : ""}`
                : "refunds unknown: Stripe could not be asked"}
            />
            <Mini label="on the way" value={posters.open} hint="waiting, printing or shipped" />
            <Mini label="delivered" value={posters.delivered} />
            <Mini label="cancelled" value={posters.canceled} />
          </section>
          {attentionOrders.length > 0 && (
            <div className="admin-alert">
              <p className="admin-card-title">
                Needs a look <span className="admin-count">{attentionOrders.length}</span>
              </p>
              <OrderTable orders={attentionOrders} why />
            </div>
          )}
          {posters.orders.length === 0 ? (
            <p className="admin-empty admin-gap">No paid print orders yet.</p>
          ) : latestOrders.length > 0 && (
            <>
              <p className="admin-label admin-gap">Latest</p>
              <OrderTable orders={latestOrders} />
            </>
          )}
        </>
      )}

      <div className="admin-two-lists">
        <section>
          <div className="admin-head">
            <h2>Newest people</h2>
            <Link href="/admin/users" className="admin-more">all {o.users.total} →</Link>
          </div>
          {users.length === 0 ? (
            <p className="admin-empty">Nobody has signed up yet.</p>
          ) : (
            <ul className="admin-rows admin-rows-wide">
              {users.map((u) => (
                <li key={u.id}>
                  <span className="admin-who">
                    <span className="admin-avatar" aria-hidden>{(u.name || u.email).slice(0, 1).toUpperCase()}</span>
                    <Link href={`/admin/users/${u.id}`}>{u.name || u.email}</Link>
                  </span>
                  <span className="admin-aside">
                    {u.schedules} saved · {billingLabel(u)} · {ago(u.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="admin-head">
            <h2>Latest activity</h2>
            <Link href="/admin/activity" className="admin-more">all →</Link>
          </div>
          {activity.length === 0 ? (
            <p className="admin-empty">Nothing logged yet.</p>
          ) : (
            <ul className="admin-rows admin-rows-wide admin-feed">
              {activity.map((r) => {
                const detail = eventDetail(r.type, r.meta);
                return (
                  <li key={r.id}>
                    <span>
                      <span className={`admin-dot ev-${r.type.split("_")[0]}`} aria-hidden />
                      {eventLabel(r.type)}
                      {detail && <span className="admin-faint"> · {detail}</span>}
                    </span>
                    <span className="admin-aside">{ago(r.createdAt)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <details className="admin-about">
        <summary>About these numbers</summary>
        <p>
          The figures count accounts, except Schedules read: every schedule read from a picture or
          a text since 13 Dec 2026, whether or not its maker was signed in. A read is a row with the
          time, picture or text, and the number of lessons, and nothing about who. Visitors are
          still not measured. A schedule opened from a shared link is not a read and is counted
          nowhere. Print sales are what was paid less refunds, with VAT; refunds are asked of
          Stripe when the page is drawn.
        </p>
      </details>
    </>
  );
}
