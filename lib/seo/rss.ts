import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from "./site";
import { ringkas } from "./metadata";

export type RssItem = { title: string; slug: string; desc: string; createdAt: Date };

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildRssXml(items: RssItem[]): string {
  const itemXml = items
    .map((it) => {
      const link = absoluteUrl(`/berita/${it.slug}`);
      return [
        "    <item>",
        `      <title>${esc(it.title)}</title>`,
        `      <link>${esc(link)}</link>`,
        `      <guid isPermaLink="true">${esc(link)}</guid>`,
        `      <pubDate>${it.createdAt.toUTCString()}</pubDate>`,
        `      <description>${esc(ringkas(it.desc, 300))}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    `    <title>${esc(SITE_NAME)}</title>`,
    `    <link>${esc(absoluteUrl("/berita"))}</link>`,
    `    <description>${esc(SITE_DESCRIPTION)}</description>`,
    "    <language>id</language>",
    ...(itemXml ? [itemXml] : []),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
