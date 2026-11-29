import { revalidateTag } from "next/cache";
import { createHash, timingSafeEqual } from "node:crypto";
import { runScrape } from "@/scraper/run";

export const maxDuration = 300;

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const got = req.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(got), digest(`Bearer ${secret}`));
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const result = await runScrape();
  if (result.status === "ok") revalidateTag("formasi", "max");
  return Response.json(result, { status: result.status === "error" ? 502 : 200 });
}
