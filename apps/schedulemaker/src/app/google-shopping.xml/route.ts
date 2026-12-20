import { shoppingFeed } from "@/lib/merchant";
import { postersEnabled } from "@/lib/posters";

export function GET() {
  return new Response(shoppingFeed(postersEnabled()), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
