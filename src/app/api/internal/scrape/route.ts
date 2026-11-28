import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { runScrape } from "@/scraper/run";

export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  return !!secret && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const result = await runScrape();
  if (result.status === "ok") revalidateTag("formasi", "max");
  return Response.json(result, { status: result.status === "error" ? 502 : 200 });
}
