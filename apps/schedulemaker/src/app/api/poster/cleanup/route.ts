import { forgetOld } from "@/lib/posterOrders";
import { postersEnabled } from "@/lib/posters";

export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }
  if (postersEnabled()) await forgetOld();
  return new Response(null, { status: 204 });
}
