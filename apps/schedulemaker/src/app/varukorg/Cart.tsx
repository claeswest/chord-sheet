"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PosterPanel from "@/components/PosterPanel";
import { usePrintCart } from "@/components/PrintCart";
import type { Orientation, PosterOffer } from "@/lib/posters";

export default function Cart({ offer }: { offer: PosterOffer | null }) {
  const { cart, setCart, ready } = usePrintCart(offer);
  const [cover, setCover] = useState<Orientation>("portrait");
  const router = useRouter();
  if (!ready) return <p role="status">Hämtar varukorgen…</p>;
  if (!offer || !cart.length) return <>
    <h1>Din varukorg</h1>
    <p>{offer ? "Varukorgen är tom." : "Beställning är tillfälligt stängd."}</p>
    <Link href="/produkter">Se alla produkter →</Link>
  </>;
  return <PosterPanel standalone offer={offer} cart={cart} setCart={setCart}
    state={cart[0].state} cover={cover} setCover={setCover} triedStyle={null}
    onClose={() => router.push("/produkter")} />;
}
