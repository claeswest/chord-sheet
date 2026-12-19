import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { kronor } from "@/lib/posters";
import { attentionFor, getPosterSales, stageOf, type Stage } from "@/lib/posterAdmin";
import { OrderTable } from "../PosterOrders";

// Every paid print order, newest first, filtered by where it is. The filter
// lives in the URL, as on the People page.

const SHOWS = ["all", "attention", "open", "done"] as const;
type Show = typeof SHOWS[number];
const SHOW_LABELS: Record<Show, string> = {
  all: "All",
  attention: "Needs a look",
  open: "On the way",
  done: "Delivered or cancelled",
};
const OPEN: Stage[] = ["waiting", "printer", "shipped"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const show: Show = SHOWS.find(s => s === params.show) ?? "all";
  const data = await getPosterSales(200);

  if (!data) return <p className="admin-empty admin-gap">The order table could not be read.</p>;

  const pick = {
    all: data.orders,
    attention: data.orders.filter(o => attentionFor(o)),
    open: data.orders.filter(o => OPEN.includes(stageOf(o.status))),
    done: data.orders.filter(o => !OPEN.includes(stageOf(o.status))),
  };
  const rows = pick[show];

  return (
    <>
      <div className="admin-head">
        <h2>Print orders</h2>
        <span className="admin-faint">
          {data.paid} paid · {kronor(data.sales)} after refunds
          {!data.stripe && " · refunds unknown: Stripe could not be asked"}
        </span>
      </div>
      <div className="admin-pills">
        {SHOWS.map(s => (
          <Link key={s} href={s === "all" ? "/admin/orders" : `/admin/orders?show=${s}`}
            aria-current={s === show ? "page" : undefined}>
            {SHOW_LABELS[s]} <strong>{pick[s].length}</strong>
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="admin-empty">No orders here.</p>
      ) : (
        <OrderTable orders={rows} why />
      )}
      <p className="admin-note">
        Statuses come from Gelato&apos;s webhook; refunds are asked of Stripe when this page is
        drawn. Refunds are made in Stripe and cancellations in Gelato, each from the order&apos;s link.
      </p>
    </>
  );
}
