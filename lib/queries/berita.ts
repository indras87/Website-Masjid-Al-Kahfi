import { cache } from "react";
import { db } from "@/lib/db";
import { berita } from "@/lib/db/schema";
import { asc, desc, eq, isNotNull } from "drizzle-orm";
import { generateSlug } from "@/lib/slug";
import { withActorNames } from "@/lib/audit";

/**
 * Mencari satu baris berita dari nilai route. Mencoba numeric id lebih dulu,
 * lalu slug eksak, lalu slug bentuk lama yang berakhiran `-id`.
 */
async function resolveBerita(id: string) {
  const numericId = parseInt(id, 10);
  if (!isNaN(numericId) && String(numericId) === id) {
    return db.select().from(berita).where(eq(berita.id, numericId)).limit(1);
  }

  // slug eksak
  const bySlug = await db.select().from(berita).where(eq(berita.slug, id)).limit(1);
  if (bySlug.length > 0) return bySlug;

  // kompatibilitas slug lama: "judul-123"
  const trailing = id.match(/-(\d+)$/);
  if (trailing) {
    const oldId = parseInt(trailing[1], 10);
    return db.select().from(berita).where(eq(berita.id, oldId)).limit(1);
  }

  return [];
}

export const getBeritaDetail = cache(async (idOrSlug: string) => {
  const result = await resolveBerita(idOrSlug);
  if (result.length === 0) return null;
  const enriched = await withActorNames(result);
  const item = enriched[0];
  const slug = item.slug || generateSlug(item.title, item.id);
  return { ...item, title: item.title.trim(), slug }; // data lama bisa berakhiran spasi
});

export async function getBeritaSitemapEntries(): Promise<{ slug: string; updatedAt: Date }[]> {
  return db
    .select({ slug: berita.slug, updatedAt: berita.updatedAt })
    .from(berita)
    .where(isNotNull(berita.slug))
    .orderBy(asc(berita.id)) as Promise<{ slug: string; updatedAt: Date }[]>;
}

export async function getLatestBeritaForFeed(limit: number) {
  const rows = await db.select().from(berita).orderBy(desc(berita.createdAt)).limit(limit);
  return rows.map((row) => ({
    title: row.title.trim(),
    slug: row.slug ?? generateSlug(row.title, row.id),
    desc: row.desc,
    createdAt: row.createdAt,
  }));
}
