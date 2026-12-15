import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { campaign, campaignDonasi } from "@/lib/db/schema";
import { desc, eq, and, sql, inArray } from "drizzle-orm";
import { computeUniqueSlug } from "@/lib/slug";
import { withActorNames, getActor } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  getCampaignProgress,
  withPersentase,
  PUBLIK_STATUS,
  getCampaignDetail,
} from "@/lib/queries/campaign";

export const dynamic = "force-dynamic";

/** GET dual-mode: publik → list aktif/tercapai + filter kategori; admin → semua. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const kategori = searchParams.get("kategori");
    const adminParam = searchParams.get("admin") === "1";

    const session = await auth.api.getSession({ headers: await headers() });
    const isAdmin = !!session;

    // Detail campaign by slug
    if (slug) {
      const detail = await getCampaignDetail(slug, isAdmin);
      if (!detail) {
        return NextResponse.json({ error: "Campaign tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(detail);
    }

    // List campaign
    const lihatSemua = adminParam && isAdmin;
    if (lihatSemua) {
      // Admin (via ?admin=1 + session): semua campaign
      const rows = await db.select().from(campaign).orderBy(desc(campaign.createdAt));
      const enriched = await withActorNames(rows);

      // Hitung progress untuk setiap campaign
      const withProgress = await Promise.all(
        enriched.map(async (c) => {
          const { terkumpul, jumlahDonatur } = await getCampaignProgress(c.id);
          const persentase = withPersentase(c.targetNominal, terkumpul);
          return { ...c, progres: { terkumpul, jumlahDonatur, persentase } };
        })
      );

      return NextResponse.json(withProgress);
    }

    // Publik: hanya status tayang (aktif/tercapai/berakhir), abaikan session.
    // draft & dibatalkan disembunyikan; tercapai/berakhir tampil sebagai arsip.
    const conditions = [inArray(campaign.status, [...PUBLIK_STATUS])];
    if (kategori) {
      conditions.push(eq(campaign.kategori, kategori as any));
    }

    const rows = await db
      .select()
      .from(campaign)
      .where(and(...conditions))
      .orderBy(
        desc(campaign.featured),
        // aktif di atas, lalu tercapai, lalu berakhir
        sql`case ${campaign.status} when 'aktif' then 0 when 'tercapai' then 1 when 'berakhir' then 2 else 3 end`,
        desc(campaign.createdAt)
      );

    // Hitung progress untuk setiap campaign
    const withProgress = await Promise.all(
      rows.map(async (c) => {
        const { terkumpul, jumlahDonatur } = await getCampaignProgress(c.id);
        const persentase = withPersentase(c.targetNominal, terkumpul);
        return { ...c, progres: { terkumpul, jumlahDonatur, persentase } };
      })
    );

    return NextResponse.json(withProgress);
  } catch (error: any) {
    console.error("Error fetching campaigns:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

/** POST admin: buat campaign baru. */
export async function POST(request: Request) {
  try {
    const actor = await getActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const judul = String(body?.judul ?? "").trim();
    const kategori = String(body?.kategori ?? "");
    const deskripsiSingkat = String(body?.deskripsiSingkat ?? "").trim();
    const cerita = body?.cerita ? String(body.cerita).trim() : null;
    const img = String(body?.img ?? "").trim();
    const targetNominal = Number(body?.targetNominal);
    const tanggalBerakhirRaw = body?.tanggalBerakhir;
    const status = String(body?.status ?? "draft");
    const featured = !!body?.featured;

    // Validasi
    if (judul.length < 5 || judul.length > 120) {
      return NextResponse.json({ error: "Judul wajib 5–120 karakter" }, { status: 400 });
    }
    if (!kategori) {
      return NextResponse.json({ error: "Kategori wajib diisi" }, { status: 400 });
    }
    if (deskripsiSingkat.length < 10 || deskripsiSingkat.length > 160) {
      return NextResponse.json({ error: "Deskripsi singkat wajib 10–160 karakter" }, { status: 400 });
    }
    if (cerita && cerita.length > 5000) {
      return NextResponse.json({ error: "Cerita maksimal 5000 karakter" }, { status: 400 });
    }
    if (!img) {
      return NextResponse.json({ error: "Foto sampul wajib diisi" }, { status: 400 });
    }
    if (!Number.isInteger(targetNominal) || targetNominal <= 0) {
      return NextResponse.json({ error: "Target nominal tidak valid" }, { status: 400 });
    }

    let tanggalBerakhir: Date | null = null;
    if (tanggalBerakhirRaw && typeof tanggalBerakhirRaw === "string" && tanggalBerakhirRaw.trim()) {
      const parsed = new Date(tanggalBerakhirRaw);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Format tanggal berakhir tidak valid (YYYY-MM-DD)" }, { status: 400 });
      }
      tanggalBerakhir = parsed;
    }

    // Generate slug unik
    const slug = await computeUniqueSlug(judul, "campaign");

    const [created] = await db
      .insert(campaign)
      .values({
        judul,
        slug,
        kategori: kategori as any,
        deskripsiSingkat,
        cerita,
        img,
        targetNominal,
        tanggalBerakhir,
        status: status as any,
        featured,
        createdById: actor.id,
        updatedById: actor.id,
      })
      .returning();

    return NextResponse.json({ ok: true, id: created.id, slug: created.slug });
  } catch (error: any) {
    console.error("Error creating campaign:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
