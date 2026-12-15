import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/site";
import { getBeritaSitemapEntries } from "@/lib/queries/berita";
import { getCampaignSitemapEntries } from "@/lib/queries/campaign";

export const dynamic = "force-dynamic";

const STATIS: {
  path: string;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}[] = [
  { path: "/beranda", changeFrequency: "daily", priority: 1.0 },
  { path: "/jadwal-sholat", changeFrequency: "daily", priority: 0.9 },
  { path: "/berita", changeFrequency: "daily", priority: 0.9 },
  { path: "/kegiatan", changeFrequency: "weekly", priority: 0.8 },
  { path: "/campaign", changeFrequency: "weekly", priority: 0.8 },
  { path: "/donasi", changeFrequency: "monthly", priority: 0.8 },
  { path: "/tentang", changeFrequency: "monthly", priority: 0.7 },
  { path: "/galeri", changeFrequency: "weekly", priority: 0.7 },
  { path: "/kontak", changeFrequency: "monthly", priority: 0.7 },
  { path: "/donatur-tetap", changeFrequency: "monthly", priority: 0.6 },
  { path: "/tabungan-qurban", changeFrequency: "monthly", priority: 0.6 },
  { path: "/alquran", changeFrequency: "monthly", priority: 0.6 },
  { path: "/games", changeFrequency: "monthly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [berita, campaign] = await Promise.all([
    getBeritaSitemapEntries(),
    getCampaignSitemapEntries(),
  ]);
  return [
    ...STATIS.map((s) => ({
      url: absoluteUrl(s.path),
      lastModified: now,
      changeFrequency: s.changeFrequency,
      priority: s.priority,
    })),
    ...berita.map((b) => ({
      url: absoluteUrl(`/berita/${b.slug}`),
      lastModified: b.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...campaign.map((c) => ({
      url: absoluteUrl(`/campaign/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
