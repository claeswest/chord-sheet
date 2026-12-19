import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getAttention, getOverview, recentUsers, type Person } from "@/lib/adminData";
import { kronor, postersEnabled } from "@/lib/posters";
import { attentionFor, getPosterSales } from "@/lib/posterAdmin";
import { OrderTable } from "./PosterOrders";
import { ago, billingLabel, day } from "@/lib/adminFormat";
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
// nowhere. The line under the figures says which numbers are which.

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="admin-stat">
      <p className="admin-label">{label}</p>
      <p className="admin-figure">{value}</p>
      {hint && <p className="admin-hint">{hint}</p>}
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
        {title} <span className="admin-faint">{people.length}</span>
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

export default async function AdminOverview() {
  await requireAdmin();

  const [o, users, attention, price, posters] = await Promise.all([
    getOverview(),
    recentUsers(10),
    getAttention(),
    plusPrice(),
    getPosterSales(),
  ]);

  const attentionOrders = posters?.orders.filter(o => attentionFor(o)) ?? [];
  // The rest, newest first: an order needing a look is in its own list above.
  const latestOrders = posters?.orders.filter(o => !attentionOrders.includes(o)).slice(0, 5) ?? [];
  const nothingToDo =
    attention.paymentProblems.length +
      attention.leaving.length +
      attention.interested.length +
      attention.neverStarted.length +
      attentionOrders.length ===
    0;

  return (
    <>
      <section className="admin-stats">
        <Stat label="People" value={o.users.total} hint={`${o.users.last7} in the last 7 days`} />
        <Stat
          label="Saved schedules"
          value={o.schedules.total}
          hint={`${o.schedules.last7} in the last 7 days`}
        />
        <Stat
          label="Paying for Plus"
          value={o.plus.paying}
          // Only said when Stripe has a price to say: Plus is not on sale
          // until its three settings are there.
          hint={price ? priceInWords(price) : "Plus is not on sale yet"}
        />
        <Stat
          label="Asked about Plus"
          value={o.interested}
          hint="pressed the button to be told"
        />
      </section>

      <section className="admin-stats admin-stats-minor">
        <Stat
          label="With a schedule"
          value={o.users.withSchedule}
          hint={o.users.total > 0 ? `of ${o.users.total} people` : undefined}
        />
        <Stat label="Live links" value={o.schedules.linked} />
        <Stat label="New this month" value={o.users.last30} />
        <Stat
          label="Schedules read"
          value={o.reads.total}
          hint={`${o.reads.last7} in the last 7 days · anyone`}
        />
        <Stat
          label="Plus, given"
          value={o.plus.given}
          hint={o.plus.leaving + o.plus.failing > 0 ? `${o.plus.leaving} leaving · ${o.plus.failing} failing` : "through PLUS_EMAILS"}
        />
      </section>

      <p className="admin-note">
        These are accounts, except Schedules read: every schedule read from a picture or a text
        since 13 Dec 2026, whether or not its maker was signed in. A read is a row with the time,
        picture or text, and the number of lessons, and nothing about who. Visitors are still not
        measured. A schedule opened from a shared link is not a read and is counted nowhere.
      </p>

      <h2>Needs attention</h2>
      {nothingToDo ? (
        <p className="admin-empty">
          Nobody right now: no failed payment, nobody leaving, nobody waiting to hear about Plus,
          nobody stuck at the start, no print order stuck.
        </p>
      ) : (
        <div className="admin-groups">
          {attentionOrders.length > 0 && (
            <div className="admin-card admin-card-alert">
              <p className="admin-card-title">
                Print orders <span className="admin-faint">{attentionOrders.length}</span>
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
      )}

      <div className="admin-head" id="print-orders">
        <h2>Print orders</h2>
        <Link href="/admin/orders" className="admin-more">all orders →</Link>
      </div>
      {!posters ? (
        <p className="admin-empty">The poster table could not be read (is it in this database? npx prisma db push).</p>
      ) : (
        <>
          <section className="admin-stats admin-stats-tight">
            <Stat label="Orders" value={posters.paid} hint={`${posters.paid7} in the last 7 days`} />
            <Stat
              label="Sales"
              value={kronor(posters.sales)}
              hint={posters.stripe
                ? `${kronor(Math.round(posters.sales * 0.8))} excl. VAT${posters.refunded ? ` · ${kronor(posters.refunded)} refunded` : ""}`
                : "refunds unknown: Stripe could not be asked"}
            />
            <Stat label="On the way" value={posters.open} hint="waiting, printing or shipped" />
            <Stat
              label="Delivered"
              value={posters.delivered}
              hint={`${posters.canceled} cancelled · ${postersEnabled() ? "on sale" : "not on sale: a setting is missing"}`}
            />
          </section>
          {attentionOrders.length > 0 && (
            <div className="admin-alert">
              <p className="admin-card-title">
                Needs a look <span className="admin-faint">{attentionOrders.length}</span>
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

      <h2>
        Newest people{" "}
        <Link href="/admin/users" className="admin-more">
          all {o.users.total} →
        </Link>
      </h2>
      {users.length === 0 ? (
        <p className="admin-empty">Nobody has signed up yet.</p>
      ) : (
        <ul className="admin-rows admin-rows-wide">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`}>{u.name || u.email}</Link>
              <span className="admin-aside">
                {u.schedules} saved · {billingLabel(u)} · joined {ago(u.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
