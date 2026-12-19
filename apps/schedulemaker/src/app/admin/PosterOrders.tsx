import { readCart, kronor } from "@/lib/posters";
import { when } from "@/lib/adminFormat";
import { attentionFor, stageOf, STAGE_LABELS, type PosterRow } from "@/lib/posterAdmin";

// The print orders' table, for the overview and for /admin/orders. Not a
// route: only page.tsx files are.

export function orderLines(size: string, paper: string): string[] {
  const cart = readCart(size);
  if (!cart) return [size];
  const orientation = paper.endsWith("portrait") ? "stående" : "liggande";
  return cart.items.map(({ product, quantity, orientation: layout }) =>
    quantity + " × " + product.label + (product.cover ? "" : " · " + (layout ? layout === "portrait" ? "stående" : "liggande" : orientation)));
}

export function StatusBadge({ order }: { order: PosterRow }) {
  const stage = stageOf(order);
  const refund = order.refunded >= order.amount ? "Refunded" : order.refunded > 0 ? `Refunded ${kronor(order.refunded)}` : null;
  return (
    <span className="admin-badges">
      <span className={`admin-badge stage-${stage}`} title={order.status}>{STAGE_LABELS[stage]}</span>
      {refund && <span className="admin-badge stage-refunded">{refund}</span>}
    </span>
  );
}

function OrderLinks({ order }: { order: PosterRow }) {
  return (
    <span className="admin-links">
      {order.gelatoOrderId && (
        <a href={`https://dashboard.gelato.com/orders/view/${order.gelatoOrderId}`} target="_blank" rel="noreferrer">Gelato ↗</a>
      )}
      {order.paymentIntent && (
        <a href={`https://dashboard.stripe.com/payments/${order.paymentIntent}`} target="_blank" rel="noreferrer">Stripe ↗</a>
      )}
      {order.trackingUrl && <a href={order.trackingUrl} target="_blank" rel="noreferrer">Tracking ↗</a>}
    </span>
  );
}

/** One table of orders. With `why`, each row says what to do about it. */
export function OrderTable({ orders, why }: { orders: PosterRow[]; why?: boolean }) {
  return (
    <div className="admin-scroll">
      <table className="admin-table admin-orders">
        <thead>
          <tr>
            <th>Paid</th>
            <th>Order</th>
            <th className="admin-num">Amount</th>
            <th>Status</th>
            <th>Links</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => {
            const note = why ? attentionFor(o) : null;
            return (
              <tr key={o.id}>
                <td className="admin-nowrap">
                  {when(o.paidAt ?? o.createdAt)}
                  <span className="admin-sub">#{o.id.slice(-8)}</span>
                </td>
                <td>
                  {orderLines(o.size, o.paper).map((line, index) => <span key={index} className="admin-line">{line}</span>)}
                </td>
                <td className="admin-num">{kronor(o.amount)}</td>
                <td>
                  <StatusBadge order={o} />
                  {note && <span className="admin-sub admin-why">{note}</span>}
                  {o.error && stageOf(o) === "waiting" && (
                    <span className="admin-sub admin-error">{o.error.slice(0, 240)}</span>
                  )}
                </td>
                <td><OrderLinks order={o} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
