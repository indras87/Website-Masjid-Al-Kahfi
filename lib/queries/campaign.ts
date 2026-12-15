import { cache } from "react";
import { db } from "@/lib/db";
import { campaign, campaignDonasi, campaignUpdate } from "@/lib/db/schema";
import { desc, eq, and, sql, inArray, isNotNull } from "drizzle-orm";
import { withActorNames } from "@/lib/audit";

/** Hitung progres campaign: terkumpul dari donasi terverifikasi. */
export async function getCampaignProgress(campaignId: number) {
  const rows = await db
    .select({
      total: sql<string | null>`coalesce(sum(${campaignDonasi.nominal}), 0)`,
      jumlah: sql<number>`count(*)`,
    })
    .from(campaignDonasi)
    .where(
      and(
        eq(campaignDonasi.campaignId, campaignId),
        eq(campaignDonasi.status, "terverifikasi")
      )
    );
  const terkumpul = parseInt(rows[0]?.total ?? "0", 10) || 0;
  const jumlahDonatur = Number(rows[0]?.jumlah ?? 0);
  return { terkumpul, jumlahDonatur };
}

/** Persentase progress untuk TAMPILAN bar. */
export function withPersentase(target: number, terkumpul: number) {
  return target > 0 ? Math.min(100, Math.round((terkumpul / target) * 100)) : 0;
}

// Status yang boleh tayang di publik (abaikan session admin di halaman publik).
// draft & dibatalkan disembunyikan total; tercapai/berakhir tetap tampil sebagai arsip.
export const PUBLIK_STATUS = ["aktif", "tercapai", "berakhir"] as const;

export const getCampaignDetail = cache(async (slug: string, isAdmin: boolean) => {
  const rows = await db.select().from(campaign).where(eq(campaign.slug, slug)).limit(1);
  if (!rows[0]) return null;
  const c = rows[0];
  if (!isAdmin && !PUBLIK_STATUS.includes(c.status as (typeof PUBLIK_STATUS)[number])) {
    return null;
  }

  const { terkumpul, jumlahDonatur } = await getCampaignProgress(c.id);
  const persentase = withPersentase(c.targetNominal, terkumpul);

  const updates = await db
    .select()
    .from(campaignUpdate)
    .where(eq(campaignUpdate.campaignId, c.id))
    .orderBy(desc(campaignUpdate.createdAt));

  const donatur = await db
    .select({
      id: campaignDonasi.id,
      namaDonatur: campaignDonasi.namaDonatur,
      anonim: campaignDonasi.anonim,
      pesan: campaignDonasi.pesan,
      nominal: campaignDonasi.nominal,
      createdAt: campaignDonasi.createdAt,
    })
    .from(campaignDonasi)
    .where(and(eq(campaignDonasi.campaignId, c.id), eq(campaignDonasi.status, "terverifikasi")))
    .orderBy(desc(campaignDonasi.createdAt))
    .limit(50);

  const donaturMasked = donatur.map((d) => ({
    namaTampilan: d.anonim ? "Hamba Allah" : d.namaDonatur,
    pesan: d.pesan,
    nominal: d.nominal,
    createdAt: d.createdAt,
  }));

  return {
    campaign: c,
    progres: { terkumpul, jumlahDonatur, persentase },
    updates: await withActorNames(updates),
    donatur: donaturMasked,
  };
});

export async function getCampaignSitemapEntries(): Promise<{ slug: string; updatedAt: Date }[]> {
  return db
    .select({ slug: campaign.slug, updatedAt: campaign.updatedAt })
    .from(campaign)
    .where(and(inArray(campaign.status, [...PUBLIK_STATUS]), isNotNull(campaign.slug))) as Promise<
    { slug: string; updatedAt: Date }[]
  >;
}
