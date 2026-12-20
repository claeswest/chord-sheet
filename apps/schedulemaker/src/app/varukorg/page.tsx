import SiteHeader from "@/components/SiteHeader";
import { posterOffer } from "@/lib/posters";
import Cart from "./Cart";

export const dynamic = "force-dynamic";
export const metadata = { title: "Din varukorg – Fixa schemat", robots: { index: false } };

export default function CartPage() {
  return <>
    <SiteHeader current="other" />
    <main className="cart-page"><Cart offer={posterOffer()} /></main>
  </>;
}
