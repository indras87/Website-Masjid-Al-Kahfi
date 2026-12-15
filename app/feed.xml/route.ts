import { buildRssXml } from "@/lib/seo/rss";
import { getLatestBeritaForFeed } from "@/lib/queries/berita";

export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(buildRssXml(await getLatestBeritaForFeed(20)), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
