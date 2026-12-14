# Implementation Plan — Laporan Kas Terbuka (Transparansi Keuangan Publik)

| Field | Value |
|---|---|
| **Doc ID** | `PLAN-LKT-2026-11-30` |
| **Dibuat** | 2026-11-30 18:26 WIB |
| **Induk** | `docs/IDEAS-RFM-2026-11-30-1826-roadmap-fitur.md` ide #1 |
| **Target executor** | Junior programmer / AI model tier rendah |
| **Stack** | Next.js 15 App Router · Drizzle · PostgreSQL · Tailwind v4 · node:test |
| **Status** | Ready to implement (setelah `PLAN-SEC` merge) |
| **Estimasi** | 1 hari |
| **Branch** | `feat/laporan-kas-terbuka` |
| **Migrasi DB** | Tidak ada |

---

## 1. Ringkasan

Halaman publik `/laporan-kas` yang menampilkan kondisi kas masjid dari data akuntansi yang sudah diisi admin:

- Saldo kas saat ini (total + per akun kas, mis. "Kotak Amal", "Rekening Infaq").
- Pemasukan & pengeluaran bulan terpilih.
- Progres pemasukan bulan terpilih terhadap kebutuhan operasional bulanan (`target_operasional_bulanan`).
- Pie chart per kategori (pemasukan / pengeluaran) bulan terpilih.
- Grafik batang 12 bulan pada tahun dari bulan terpilih.

Grafik **dipakai ulang** dari halaman admin `/admin/akuntansi` (dipindah ke komponen bersama). Query agregat **dipakai ulang** dari route admin `ringkasan` & `statistik` (dipindah ke `lib/akuntansi.ts`).

## 2. Aturan privasi (WAJIB)

Respons `/api/laporan-kas` **hanya** boleh berisi angka agregat, nama akun kas, dan nama kategori. **Dilarang** mengirim:

- `keterangan` transaksi (bisa memuat nama donatur/penerima),
- `buktiUrl` (foto nota/transfer),
- nama/ID admin (`createdById`, `updatedById`, `createdByName`, ...),
- baris transaksi individual dalam bentuk apa pun.

Test di Langkah 6 memeriksa aturan ini.

## 3. In scope / out of scope

**In scope:** lib agregat bersama, refactor 2 route admin (tanpa perubahan perilaku), endpoint publik, komponen grafik bersama, halaman publik, link navigasi, test API.

**Out of scope:** toggle on/off laporan publik, unduh PDF/Excel, rincian transaksi publik, perbaikan zona waktu batas bulan (lihat §9).

## 4. Daftar file

| Aksi | File | Isi |
|---|---|---|
| Create | `lib/akuntansi.ts` | `parseBulanRange`, `getRingkasan`, `getStatistik` |
| Modify | `app/api/akuntansi/ringkasan/route.ts` | Pakai `lib/akuntansi.ts` |
| Modify | `app/api/akuntansi/statistik/route.ts` | Pakai `lib/akuntansi.ts` |
| Create | `app/api/laporan-kas/route.ts` | GET publik |
| Create | `components/akuntansi-charts.tsx` | Grafik dipindah dari halaman admin |
| Modify | `app/admin/(protected)/akuntansi/page.tsx` | Import grafik dari komponen |
| Create | `app/(site)/laporan-kas/page.tsx` | Halaman publik |
| Modify | `components/layout-header.tsx` | Link "Laporan Kas" di menu Donasi |
| Create | `test/api/laporan-kas.test.ts` | Test endpoint publik |

---

## 5. Langkah implementasi

### Langkah 1 — `lib/akuntansi.ts` (pindahkan query, perilaku sama persis)

Isi file baru ini adalah logika yang **sudah ada** di `app/api/akuntansi/ringkasan/route.ts` dan `app/api/akuntansi/statistik/route.ts`, hanya dibungkus fungsi.

```ts
import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { akunKas, akuntansiKategori, akuntansiTransaksi } from "@/lib/db/schema";

const BULAN_REGEX = /^\d{4}-\d{2}$/;

export type BulanRange = { start: Date; end: Date };

/** Parse "YYYY-MM" menjadi rentang [awal bulan, awal bulan berikutnya). */
export function parseBulanRange(bulan: string): BulanRange | null {
  if (!BULAN_REGEX.test(bulan)) return null;
  const [y, m] = bulan.split("-").map(Number);
  if (m < 1 || m > 12) return null;
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
}

/** Pemasukan/pengeluaran/saldo per akun kas aktif + total. range = null → sepanjang waktu. */
export async function getRingkasan(range: BulanRange | null) {
  const dateConditions = range
    ? [gte(akuntansiTransaksi.tanggal, range.start), lt(akuntansiTransaksi.tanggal, range.end)]
    : [];

  const akunRows = await db
    .select()
    .from(akunKas)
    .where(eq(akunKas.aktif, true))
    .orderBy(asc(akunKas.urutan), asc(akunKas.id));

  const agg = await db
    .select({
      akunKasId: akuntansiTransaksi.akunKasId,
      pemasukan: sql<string>`coalesce(sum(case when ${akuntansiTransaksi.jenis} = 'pemasukan' then ${akuntansiTransaksi.jumlah} else 0 end), 0)`,
      pengeluaran: sql<string>`coalesce(sum(case when ${akuntansiTransaksi.jenis} = 'pengeluaran' then ${akuntansiTransaksi.jumlah} else 0 end), 0)`,
    })
    .from(akuntansiTransaksi)
    .where(dateConditions.length ? and(...dateConditions) : undefined)
    .groupBy(akuntansiTransaksi.akunKasId);

  const aggByAkun = new Map(agg.map((a) => [a.akunKasId, a]));
  const perAkun = akunRows.map((akun) => {
    const a = aggByAkun.get(akun.id);
    const pemasukan = a ? Number(a.pemasukan) : 0;
    const pengeluaran = a ? Number(a.pengeluaran) : 0;
    return { akunKasId: akun.id, akunKasNama: akun.nama, pemasukan, pengeluaran, saldo: pemasukan - pengeluaran };
  });

  const total = perAkun.reduce(
    (acc, r) => ({
      pemasukan: acc.pemasukan + r.pemasukan,
      pengeluaran: acc.pengeluaran + r.pengeluaran,
      saldo: acc.saldo + r.saldo,
    }),
    { pemasukan: 0, pengeluaran: 0, saldo: 0 }
  );

  return { perAkun, total };
}

/** Breakdown per kategori (bulan terpilih) + total per bulan (tahun terpilih). */
export async function getStatistik(range: BulanRange, tahun: number) {
  // ↓↓↓ SALIN apa adanya dari app/api/akuntansi/statistik/route.ts:
  //     mulai dari `const kategoriRows = await db` sampai sebelum `return NextResponse.json(...)`.
  //     Variabel yang dipakai di sana: `range`, `tahun` — sudah tersedia sebagai parameter.
  // ↑↑↑
  return { kategori, bulanan, tahun };
}
```

> Bagian `getStatistik` sengaja ditulis "salin apa adanya" supaya tidak ada perbedaan logika. Hasil akhirnya harus mendeklarasikan `kategori` dan `bulanan` persis seperti di route lama.

### Langkah 2 — Refactor 2 route admin (tanpa perubahan perilaku)

`app/api/akuntansi/ringkasan/route.ts` menjadi:

```ts
import { NextResponse } from "next/server";
import { getActor } from "@/lib/audit";
import { parseBulanRange, getRingkasan, type BulanRange } from "@/lib/akuntansi";

export const dynamic = "force-dynamic";

/** GET ?bulan=YYYY-MM — ringkasan pemasukan/pengeluaran/saldo per akun kas aktif + total keseluruhan. */
export async function GET(request: Request) {
  try {
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const bulan = new URL(request.url).searchParams.get("bulan");
    let range: BulanRange | null = null;
    if (bulan) {
      range = parseBulanRange(bulan);
      if (!range) return NextResponse.json({ error: "Format bulan tidak valid (YYYY-MM)" }, { status: 400 });
    }
    return NextResponse.json(await getRingkasan(range));
  } catch (error: any) {
    console.error("Error fetching ringkasan:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
```

`app/api/akuntansi/statistik/route.ts`: pertahankan semua validasi parameter (`bulan` wajib, format, `tahun` integer) persis seperti sekarang; hapus fungsi lokal `parseBulanRange` & `BULAN_REGEX` (import dari lib); ganti seluruh blok query dengan:

```ts
    return NextResponse.json(await getStatistik(range, tahun));
```

Cek: buka `/admin/akuntansi` sebagai admin — angka & grafik harus **sama persis** dengan sebelum refactor. Ambil screenshot sebelum & sesudah.

### Langkah 3 — Endpoint publik `app/api/laporan-kas/route.ts`

```ts
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { akuntansiTransaksi } from "@/lib/db/schema";
import { parseBulanRange, getRingkasan, getStatistik } from "@/lib/akuntansi";

export const dynamic = "force-dynamic";

/** "YYYY-MM" bulan berjalan menurut WIB (server Dokku berjalan di UTC). */
function bulanSekarangWib(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date());
}

/**
 * GET publik ?bulan=YYYY-MM (default bulan berjalan).
 * PRIVASI: hanya angka agregat + nama akun/kategori. Jangan tambahkan keterangan,
 * bukti, atau data admin ke respons ini (lihat docs/PLAN-LKT-2026-11-30 §2).
 */
export async function GET(request: Request) {
  try {
    const bulan = new URL(request.url).searchParams.get("bulan") || bulanSekarangWib();
    const range = parseBulanRange(bulan);
    if (!range) return NextResponse.json({ error: "Format bulan tidak valid (YYYY-MM)" }, { status: 400 });
    const tahun = Number(bulan.slice(0, 4));

    const [semua, bulanIni, statistik, terakhir] = await Promise.all([
      getRingkasan(null),
      getRingkasan(range),
      getStatistik(range, tahun),
      db.select({ t: sql<Date | null>`max(${akuntansiTransaksi.updatedAt})` }).from(akuntansiTransaksi),
    ]);

    return NextResponse.json({
      bulan,
      saldoAkhir: semua.total.saldo,
      perAkun: semua.perAkun.map((a) => ({ nama: a.akunKasNama, saldo: a.saldo })),
      bulanIni: { pemasukan: bulanIni.total.pemasukan, pengeluaran: bulanIni.total.pengeluaran },
      kategori: statistik.kategori,
      bulanan: statistik.bulanan,
      tahun: statistik.tahun,
      diperbaruiPada: terakhir[0]?.t ?? null,
    });
  } catch (error: any) {
    console.error("Error fetching laporan kas:", error);
    return NextResponse.json({ error: "Gagal memuat laporan kas" }, { status: 500 });
  }
}
```

Catatan: pesan error 500 sengaja generik (jangan bocorkan `error.message` ke publik).

Bentuk respons (kontrak untuk halaman):

```ts
type LaporanKas = {
  bulan: string;                                   // "2026-11"
  saldoAkhir: number;                              // saldo semua akun aktif sampai saat ini
  perAkun: Array<{ nama: string; saldo: number }>;
  bulanIni: { pemasukan: number; pengeluaran: number };
  kategori: Array<{ kategoriId: number | null; kategoriNama: string; jenis: "pemasukan" | "pengeluaran"; total: number }>;
  bulanan: Array<{ bulan: number; pemasukan: number; pengeluaran: number; saldo: number }>; // 12 item
  tahun: number;
  diperbaruiPada: string | null;                   // ISO
};
```

### Langkah 4 — Komponen grafik bersama `components/akuntansi-charts.tsx`

**Pindahkan (cut-paste, jangan tulis ulang)** dari `app/admin/(protected)/akuntansi/page.tsx` ke file baru:

- type `Jenis`, `KategoriStat`, `BulananStat`
- const `CATEGORICAL`, `OTHER_COLOR`, `rupiah`, `compact`, `BULAN_LABEL`
- function `KategoriPieChart`
- function `StatusBulananChart`

File baru diawali `"use client";` dan import yang dibutuhkan (`React`, `useMemo`, `useState`). Tambahkan `export` pada: `KategoriStat`, `BulananStat`, `rupiah`, `BULAN_LABEL`, `KategoriPieChart`, `StatusBulananChart`.

Di halaman admin, tambahkan:

```ts
import { KategoriPieChart, StatusBulananChart, rupiah, type KategoriStat, type BulananStat } from "@/components/akuntansi-charts";
```

Hapus import yang jadi tidak terpakai. Jalankan `npx tsc --noEmit` — perbaiki import yang hilang sampai bersih. Tampilan admin **tidak boleh berubah**.

### Langkah 5 — Halaman publik `app/(site)/laporan-kas/page.tsx`

Kerangka (lengkapi styling mengikuti hero `app/(site)/jadwal-sholat/page.tsx`):

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { KategoriPieChart, StatusBulananChart, rupiah, type KategoriStat, type BulananStat } from "@/components/akuntansi-charts";

type LaporanKas = {
  bulan: string;
  saldoAkhir: number;
  perAkun: Array<{ nama: string; saldo: number }>;
  bulanIni: { pemasukan: number; pengeluaran: number };
  kategori: KategoriStat[];
  bulanan: BulananStat[];
  tahun: number;
  diperbaruiPada: string | null;
};

function bulanSekarang(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function labelBulan(bulan: string): string {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

/** Halaman publik transparansi kas masjid (angka agregat saja). */
export default function LaporanKasPage() {
  const [bulan, setBulan] = useState(bulanSekarang());
  const [data, setData] = useState<LaporanKas | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let batal = false;
    setError(false);
    fetch(`/api/laporan-kas?bulan=${bulan}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: LaporanKas) => { if (!batal) setData(d); })
      .catch(() => { if (!batal) setError(true); });
    return () => { batal = true; };
  }, [bulan]);

  // Target operasional sudah tersedia publik di /api/donatur-tetap (field `target`).
  useEffect(() => {
    fetch("/api/donatur-tetap")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setTarget(typeof d?.target === "number" ? d.target : null))
      .catch(() => {});
  }, []);

  const persen = data && target ? Math.min(100, Math.round((data.bulanIni.pemasukan / target) * 100)) : 0;

  return (
    <div className="pb-16">
      {/* HERO: salin pola hero dari jadwal-sholat. Judul "Laporan Kas Masjid", sub "Transparansi pengelolaan dana umat" */}

      <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
        {/* Pilih bulan */}
        <label className="flex items-center gap-3 text-sm font-semibold text-emerald-950">
          Bulan
          <input
            type="month"
            value={bulan}
            max={bulanSekarang()}
            onChange={(e) => e.target.value && setBulan(e.target.value)}
            className="border border-gold-200 rounded-lg px-3 py-2 bg-white"
          />
        </label>

        {error && <p role="alert" className="text-red-600">Laporan belum bisa dimuat. Coba muat ulang halaman.</p>}
        {!data && !error && <p className="text-gray-500">Memuat laporan…</p>}

        {data && (
          <>
            {/* 3 kartu: Saldo kas saat ini | Pemasukan {labelBulan} | Pengeluaran {labelBulan} — pakai rupiah() */}
            {/* Daftar saldo per akun: data.perAkun */}
            {/* Progres: pemasukan bulan ini vs kebutuhan operasional (tampilkan hanya bila target != null):
                bar lebar {persen}%, teks "{rupiah(pemasukan)} dari {rupiah(target)} ({persen}%)",
                role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} */}
            <KategoriPieChart data={data.kategori} />
            <StatusBulananChart data={data.bulanan} tahun={data.tahun} />
            <p className="text-xs text-gray-500">
              Disusun dari buku kas pengurus DKM.
              {data.diperbaruiPada && <> Data terakhir diperbarui {new Date(data.diperbaruiPada).toLocaleString("id-ID")}.</>}
              {" "}Rincian transaksi dapat dilihat di sekretariat masjid.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
```

Ketentuan UI:
- Mobile-first: kartu 1 kolom di HP, 3 kolom di `md:`.
- Angka negatif (saldo minus) tampil merah (`text-red-600`).
- Bila semua angka 0 (belum ada transaksi), tampilkan "Belum ada transaksi tercatat untuk bulan ini." di atas grafik.

### Langkah 6 — Test `test/api/laporan-kas.test.ts`

> ⚠️ Test memakai DB dev yang sama dan **menghapus** isi tabel akuntansi (konvensi test project ini). Backup data dev bila perlu.

Helper `call()` di `test/helpers/request.ts` tidak mendukung query string, jadi panggil handler langsung:

```ts
import assert from 'node:assert/strict';
import { test, after, beforeEach } from 'node:test';
import { GET } from '../../app/api/laporan-kas/route';
import { reset, closeDb, db } from '../helpers/db';
import { akunKas, akuntansiKategori, akuntansiTransaksi } from '../../lib/db/schema';

after(closeDb);

async function get(query = '') {
  const res = await GET(new Request(`http://localhost/api/laporan-kas${query}`));
  const raw = await res.text();
  return { status: res.status, raw, body: raw ? JSON.parse(raw) : undefined };
}

beforeEach(async () => {
  await reset(akuntansiTransaksi, akuntansiKategori, akunKas); // urutan penting (FK)
  const [kas] = await db.insert(akunKas).values({ nama: 'Kotak Amal' }).returning();
  const [infaq] = await db.insert(akuntansiKategori).values({ nama: 'Infaq Jumat', jenis: 'pemasukan' }).returning();
  const [listrik] = await db.insert(akuntansiKategori).values({ nama: 'Listrik', jenis: 'pengeluaran' }).returning();
  await db.insert(akuntansiTransaksi).values([
    { tanggal: new Date('2026-10-15T05:00:00Z'), akunKasId: kas.id, kategoriId: infaq.id, jenis: 'pemasukan', jumlah: 1_000_000, keterangan: 'RAHASIA-OKT' },
    { tanggal: new Date('2026-11-10T05:00:00Z'), akunKasId: kas.id, kategoriId: infaq.id, jenis: 'pemasukan', jumlah: 500_000, keterangan: 'RAHASIA-NOV', buktiUrl: '/uploads/bukti-rahasia.jpg' },
    { tanggal: new Date('2026-11-12T05:00:00Z'), akunKasId: kas.id, kategoriId: listrik.id, jenis: 'pengeluaran', jumlah: 200_000, keterangan: 'RAHASIA-LISTRIK' },
  ]);
});

test('GET /api/laporan-kas tanpa login -> 200 angka agregat', async () => {
  const { status, body } = await get('?bulan=2026-11');
  assert.equal(status, 200);
  assert.equal(body.saldoAkhir, 1_300_000);
  assert.deepEqual(body.bulanIni, { pemasukan: 500_000, pengeluaran: 200_000 });
  assert.deepEqual(body.perAkun, [{ nama: 'Kotak Amal', saldo: 1_300_000 }]);
  assert.equal(body.bulanan.length, 12);
  assert.equal(body.bulanan[9].pemasukan, 1_000_000); // Oktober
  assert.equal(body.bulanan[10].saldo, 300_000);      // November
  assert.equal(body.tahun, 2026);
});

test('GET /api/laporan-kas tidak membocorkan keterangan/bukti/admin', async () => {
  const { raw } = await get('?bulan=2026-11');
  assert.ok(!raw.includes('RAHASIA'), 'keterangan bocor');
  assert.ok(!raw.includes('bukti'), 'bukti bocor');
  assert.ok(!raw.includes('createdBy') && !raw.includes('updatedBy'), 'data admin bocor');
});

test('GET /api/laporan-kas format bulan salah -> 400', async () => {
  assert.equal((await get('?bulan=2026-13')).status, 400);
  assert.equal((await get('?bulan=abc')).status, 400);
});

test('GET /api/laporan-kas tanpa parameter -> bulan berjalan', async () => {
  const { status, body } = await get();
  assert.equal(status, 200);
  assert.match(body.bulan, /^\d{4}-\d{2}$/);
});
```

### Langkah 7 — Link navigasi

`components/layout-header.tsx`, array `navLinks`, grup `donasi` → `children`, tambahkan setelah `tabungan-qurban`:

```ts
        { id: "laporan-kas", label: "Laporan Kas" },
```

Routing otomatis (`AppShell.handleNav` → `router.push('/laporan-kas')`).

---

## 6. Verifikasi

| # | Aksi | Hasil yang diharapkan |
|---|---|---|
| 1 | `npm test` | Semua lulus (4 test baru) |
| 2 | `npx tsc --noEmit` dan `npm run lint` | Bersih |
| 3 | `/admin/akuntansi` sebelum vs sesudah | Angka & grafik identik |
| 4 | Buka `/laporan-kas` di jendela incognito (tanpa login) | Tampil saldo, kartu, grafik |
| 5 | Ganti bulan | Kartu bulan & pie berubah; saldo kas saat ini tetap |
| 6 | DevTools → Network → respons `/api/laporan-kas` | Tidak ada `keterangan`, `buktiUrl`, nama admin |
| 7 | Lebar layar 375px | Tidak ada scroll horizontal di luar grafik |
| 8 | Menu Donasi → Laporan Kas (desktop & mobile) | Navigasi benar, menu Donasi ter-highlight |

## 7. Acceptance criteria

- [ ] Jamaah tanpa login bisa melihat saldo, pemasukan, pengeluaran, grafik per kategori & per bulan.
- [ ] Respons publik lolos aturan privasi §2.
- [ ] Halaman admin akuntansi tidak berubah perilaku/tampilannya.
- [ ] Test, tsc, lint bersih.

## 8. Keputusan desain

| Keputusan | Alasan |
|---|---|
| Query dipindah ke `lib/akuntansi.ts`, bukan diduplikasi | Satu sumber angka untuk admin & publik; file `route.ts` Next.js tidak boleh mengekspor fungsi selain handler |
| Target operasional diambil dari `/api/donatur-tetap` | Endpoint publik sudah ada, tidak perlu field baru |
| Tidak ada toggle on/off | YAGNI; DKM sudah memutuskan transparansi. Bila nanti dibutuhkan: key `pengaturan.laporan_kas_publik` + 404 saat off |
| Error 500 generik | Jangan bocorkan detail DB ke publik |

## 9. Batasan yang diketahui

- `parseBulanRange` memakai batas bulan **UTC**, bukan WIB. Transaksi bertanggal tgl 1 pukul 00:00–06:59 WIB masuk bulan sebelumnya. Perilaku ini sama dengan admin; perbaikannya (pakai offset +07:00) sebaiknya plan terpisah agar admin & publik berubah bersamaan.
- Saldo hanya menghitung akun kas `aktif = true` (sama dengan admin).
