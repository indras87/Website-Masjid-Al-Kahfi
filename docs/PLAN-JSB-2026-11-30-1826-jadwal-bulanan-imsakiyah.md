# Implementation Plan — Jadwal Sholat Sebulan, Imsakiyah Ramadhan & Tanggal Hijriah

| Field | Value |
|---|---|
| **Doc ID** | `PLAN-JSB-2026-11-30` |
| **Dibuat** | 2026-11-30 18:26 WIB |
| **Induk** | `docs/IDEAS-RFM-2026-11-30-1826-roadmap-fitur.md` ide #5 |
| **Target executor** | Junior programmer / AI model tier rendah |
| **Stack** | Next.js 15 App Router (client) · Tailwind v4 (`print:` variant) · Aladhan API · node:test |
| **Status** | ✅ IMPLEMENTED 2026-12-14 (commit `eb71743`) — **dengan deviasi dari rencana, lihat §9** |
| **Estimasi** | 1 hari |
| **Branch** | `feat/jadwal-bulanan-imsakiyah` |
| **Migrasi DB / API internal baru** | Tidak ada |
| **Dependency baru** | Rencana: tidak ada. **Realisasi: `exceljs`** (unduh Excel, lihat §9) |

---

## 1. Ringkasan

Dua halaman baru di bawah `/jadwal-sholat`:

| Halaman | Isi | Sumber data |
|---|---|---|
| `/jadwal-sholat/bulanan` | Tabel jadwal 1 bulan Masehi (28–31 baris), pilih bulan | Aladhan `GET /v1/calendar/{tahun}/{bulan}` |
| `/jadwal-sholat/imsakiyah` | Tabel 29/30 hari Ramadhan, pilih tahun Hijriah | Aladhan `GET /v1/hijriCalendar/{tahunHijriah}/9` |

Kolom tabel: Hari & tanggal Masehi · Tanggal Hijriah · Imsak · Subuh · Terbit · Dzuhur · Ashar · Maghrib · Isya. Imsakiyah menambah kolom "Ramadhan ke-".

Tombol **"Cetak / Simpan PDF"** memanggil `window.print()`. CSS cetak menyembunyikan navbar/footer dan memuat tabel di satu halaman A4.

Semua jadwal memakai **koordinat masjid** (`MASJID_COORDS`), metode Kemenag (20), mazhab Syafi'i (0) — konstanta yang sudah ada. Jadwal cetak harus untuk lokasi masjid, bukan GPS pengunjung.

### Respons Aladhan yang dipakai (sudah dicek 2026-11-30)

`data[]`, satu entri per hari:

```json
{
  "timings": { "Imsak": "03:49 (WIB)", "Fajr": "03:59 (WIB)", "Sunrise": "05:23 (WIB)", "Dhuhr": "11:38 (WIB)",
               "Asr": "15:04 (WIB)", "Maghrib": "17:53 (WIB)", "Isha": "19:09 (WIB)", "...": "..." },
  "date": { "gregorian": { "date": "01-12-2026", "...": "..." }, "hijri": { "...": "..." } }
}
```

- Imsak = Subuh − 10 menit (sudah dihitung Aladhan).
- `hijriCalendar/1448/9` mengembalikan 29 entri: 08-02-2027 s.d. 08-03-2027.
- Tanggal Hijriah **tidak** diambil dari `date.hijri` (nama bulan berbahasa Inggris/Arab); pakai `formatHijri()` dari `lib/prayer-times.ts` agar sama dengan Mode TV dan berbahasa Indonesia.

## 2. Out of scope

- Generate file PDF di server / library PDF.
- Jadwal untuk lokasi selain masjid.
- Cache jadwal bulanan di localStorage.
- Kalender hari besar Islam.

## 3. Daftar file

| Aksi | File | Isi |
|---|---|---|
| Modify | `lib/prayer-times.ts` | `JadwalHarian`, `mapAladhanCalendarDay`, URL builder, `hijriParts`, `tahunRamadhan` |
| Modify | `test/lib/prayer-times.test.ts` | Test fungsi baru |
| Create | `components/jadwal-tabel.tsx` | Tabel bersama + header cetak + tombol cetak |
| Create | `app/(site)/jadwal-sholat/bulanan/page.tsx` | Halaman bulanan |
| Create | `app/(site)/jadwal-sholat/imsakiyah/page.tsx` | Halaman imsakiyah |
| Modify | `app/(site)/jadwal-sholat/page.tsx` | Tanggal Hijriah hari ini + 2 tombol link |
| Modify | `app/globals.css` | `@page` A4 |
| Modify | `components/layout-header.tsx` | `print:hidden` di top banner & `<header>` |
| Modify | `components/layout-footer.tsx` | `print:hidden` di `<footer>` |
| Modify | `components/layout-theme.tsx` | `print:hidden` di div tombol tema |

---

## 4. Langkah implementasi

### Langkah 1 — Fungsi murni di `lib/prayer-times.ts`

Tambahkan di akhir file (setelah blok Mode TV dari `PLAN-TVM`):

```ts
// === Jadwal bulanan & imsakiyah ===

export type JadwalHarian = PrayerTimes & {
  tanggal: string; // "YYYY-MM-DD" (Masehi)
  imsak: string;   // "HH:MM"
};

/** Memetakan satu entri data[] dari endpoint calendar / hijriCalendar Aladhan. */
export function mapAladhanCalendarDay(entry: any): JadwalHarian {
  const [dd, mm, yyyy] = String(entry?.date?.gregorian?.date ?? "").split("-");
  return {
    tanggal: `${yyyy}-${mm}-${dd}`,
    imsak: extractHHMM(entry?.timings?.Imsak),
    ...mapAladhanToPrayers(entry?.timings ?? {}),
  };
}

const aladhanQuery = () =>
  `latitude=${MASJID_COORDS.lat}&longitude=${MASJID_COORDS.lng}&method=${ALADHAN_METHOD}&school=${ALADHAN_SCHOOL}`;

/** URL jadwal 1 bulan Masehi (month 1-12) untuk lokasi masjid. */
export function aladhanBulananUrl(year: number, month: number): string {
  return `https://api.aladhan.com/v1/calendar/${year}/${month}?${aladhanQuery()}`;
}

/** URL jadwal bulan Ramadhan (bulan Hijriah ke-9) untuk lokasi masjid. */
export function aladhanRamadhanUrl(hijriYear: number): string {
  return `https://api.aladhan.com/v1/hijriCalendar/${hijriYear}/9?${aladhanQuery()}`;
}

/** Angka tanggal Hijriah (Umm al-Qura) — { day, month 1-12, year }. */
export function hijriParts(date: Date, offsetDays: number = HIJRI_OFFSET_DAYS): { day: number; month: number; year: number } {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date(date.getTime() + offsetDays * 86_400_000));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { day: get("day"), month: get("month"), year: get("year") };
}

/** Tahun Hijriah Ramadhan yang relevan: tahun ini bila Ramadhan belum lewat (bulan ≤ 9), selain itu tahun depan. */
export function tahunRamadhan(today: Date): number {
  const h = hijriParts(today);
  return h.month <= 9 ? h.year : h.year + 1;
}

/** "YYYY-MM-DD" → Date tengah hari WIB (aman dari geser hari akibat zona waktu). */
export function tanggalKeDate(tanggal: string): Date {
  return new Date(`${tanggal}T12:00:00+07:00`);
}
```

`extractHHMM` sudah ada (tidak diekspor) di file yang sama — jangan buat ulang.

### Langkah 2 — Test (`test/lib/prayer-times.test.ts`)

Tambahkan ke import lalu tambahkan test. Nilai sudah diverifikasi terhadap API & `Intl` Node 26.

```ts
test('mapAladhanCalendarDay memetakan tanggal, imsak, dan 6 waktu', () => {
  const entry = {
    timings: { Imsak: '04:22 (WIB)', Fajr: '04:32 (WIB)', Sunrise: '05:47 (WIB)', Dhuhr: '12:02 (WIB)', Asr: '15:17 (WIB)', Maghrib: '18:15 (WIB)', Isha: '19:27 (WIB)' },
    date: { gregorian: { date: '08-02-2027' } },
  };
  assert.deepEqual(mapAladhanCalendarDay(entry), {
    tanggal: '2027-02-08', imsak: '04:22',
    subuh: '04:32', terbit: '05:47', dzuhur: '12:02', ashar: '15:17', maghrib: '18:15', isya: '19:27',
  });
});

test('aladhanBulananUrl memakai koordinat masjid & metode Kemenag', () => {
  assert.equal(
    aladhanBulananUrl(2026, 12),
    'https://api.aladhan.com/v1/calendar/2026/12?latitude=-6.9856&longitude=107.6589&method=20&school=0',
  );
});

test('aladhanRamadhanUrl meminta bulan Hijriah ke-9', () => {
  assert.match(aladhanRamadhanUrl(1448), /\/v1\/hijriCalendar\/1448\/9\?/);
});

test('hijriParts: 30 Nov 2026 = 20/6/1448', () => {
  assert.deepEqual(hijriParts(new Date('2026-11-30T12:00:00+07:00')), { day: 20, month: 6, year: 1448 });
});

test('tahunRamadhan: sebelum & saat Ramadhan -> tahun ini, sesudahnya -> tahun depan', () => {
  assert.equal(tahunRamadhan(new Date('2026-11-30T12:00:00+07:00')), 1448); // Jumadil Akhir 1448
  assert.equal(tahunRamadhan(new Date('2027-03-08T12:00:00+07:00')), 1448); // 29 Ramadhan 1448
  assert.equal(tahunRamadhan(new Date('2027-03-12T12:00:00+07:00')), 1449); // 4 Syawal 1448
});

test('tanggalKeDate tidak bergeser hari', () => {
  assert.equal(tanggalKeDate('2027-02-08').toISOString(), '2027-02-08T05:00:00.000Z');
});
```

> Catatan: nilai Imsak/Fajr dll di `entry` di atas hanya contoh input untuk pemetaan; yang diuji adalah pemetaannya.

### Langkah 3 — Komponen tabel `components/jadwal-tabel.tsx`

```tsx
"use client";

import React from "react";
import { formatHijri, tanggalKeDate, type JadwalHarian } from "@/lib/prayer-times";

type Props = {
  judul: string;          // mis. "Jadwal Sholat Desember 2026"
  subjudul: string;       // mis. "21 Jumadilakhir 1448 H – 21 Rajab 1448 H"
  rows: JadwalHarian[];
  ramadhan?: boolean;     // true → tambah kolom "Ramadhan ke-"
};

const KOLOM = ["imsak", "subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"] as const;
const LABEL: Record<(typeof KOLOM)[number], string> = {
  imsak: "Imsak", subuh: "Subuh", terbit: "Terbit", dzuhur: "Dzuhur", ashar: "Ashar", maghrib: "Maghrib", isya: "Isya",
};

function hariIni(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()); // YYYY-MM-DD
}

/** Tabel jadwal sholat harian (bulanan/imsakiyah), siap dicetak A4. */
export function JadwalTabel({ judul, subjudul, rows, ramadhan }: Props) {
  const today = hariIni();
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Masjid Al-Kahfi Cikoneng</p>
          <h2 className="font-serif text-2xl font-bold text-emerald-950">{judul}</h2>
          <p className="text-sm text-gray-600">{subjudul}</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="print:hidden bg-emerald-900 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-emerald-800"
        >
          Cetak / Simpan PDF
        </button>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full text-sm print:text-[9pt] border-collapse">
          <thead>
            <tr className="bg-emerald-900 text-white print:bg-transparent print:text-black print:border-b-2 print:border-black">
              {ramadhan && <th scope="col" className="px-2 py-2 text-left">Ramadhan</th>}
              <th scope="col" className="px-2 py-2 text-left">Tanggal</th>
              <th scope="col" className="px-2 py-2 text-left">Hijriah</th>
              {KOLOM.map((k) => (
                <th key={k} scope="col" className="px-2 py-2 text-center">{LABEL[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const d = tanggalKeDate(r.tanggal);
              const jumat = d.getUTCDay() === 5;
              const isToday = r.tanggal === today;
              return (
                <tr
                  key={r.tanggal}
                  aria-current={isToday ? "date" : undefined}
                  className={`border-b border-gray-200 print:border-gray-400 ${isToday ? "bg-gold-100 font-bold" : i % 2 ? "bg-white" : "bg-emerald-50/40"} ${jumat ? "font-semibold" : ""}`}
                >
                  {ramadhan && <td className="px-2 py-1.5">{i + 1}</td>}
                  <td className="px-2 py-1.5 whitespace-nowrap">
                    {d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Jakarta" })}
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap">{formatHijri(d)}</td>
                  {KOLOM.map((k) => (
                    <td key={k} className="px-2 py-1.5 text-center font-mono tabular-nums">{r[k]}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Lokasi Masjid Al-Kahfi Cikoneng, Kab. Bandung (−6,9856; 107,6589) · Metode Kemenag RI · Mazhab Syafi&apos;i · Sumber: aladhan.com.
        Imsak = Subuh − 10 menit. Tanggal Hijriah perkiraan (Umm al-Qura); awal Ramadhan, Syawal, dan Dzulhijjah mengikuti sidang isbat Kemenag.
      </p>
    </section>
  );
}
```

Catatan `getUTCDay()`: `tanggalKeDate` menghasilkan 05:00 UTC di hari yang sama, jadi `getUTCDay()` = hari Masehi yang benar di semua zona waktu.

### Langkah 4 — Halaman bulanan `app/(site)/jadwal-sholat/bulanan/page.tsx`

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { JadwalTabel } from "@/components/jadwal-tabel";
import { aladhanBulananUrl, mapAladhanCalendarDay, formatHijri, tanggalKeDate, type JadwalHarian } from "@/lib/prayer-times";

function bulanSekarang(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date());
}

function geserBulan(bulan: string, delta: number): string {
  const [y, m] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Halaman jadwal sholat satu bulan Masehi, bisa dicetak. */
export default function JadwalBulananPage() {
  const [bulan, setBulan] = useState(bulanSekarang());
  const [rows, setRows] = useState<JadwalHarian[] | null>(null);
  const [error, setError] = useState(false);
  const [coba, setCoba] = useState(0);

  useEffect(() => {
    let batal = false;
    setRows(null);
    setError(false);
    const [y, m] = bulan.split("-").map(Number);
    fetch(aladhanBulananUrl(y, m))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((json) => { if (!batal) setRows((json?.data ?? []).map(mapAladhanCalendarDay)); })
      .catch(() => { if (!batal) setError(true); });
    return () => { batal = true; };
  }, [bulan, coba]);

  const [y, m] = bulan.split("-").map(Number);
  const judul = `Jadwal Sholat ${new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })}`;
  const subjudul = rows?.length
    ? `${formatHijri(tanggalKeDate(rows[0].tanggal))} – ${formatHijri(tanggalKeDate(rows[rows.length - 1].tanggal))}`
    : "";

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 print:p-0 print:max-w-none">
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-6">
        <Link href="/jadwal-sholat" className="text-sm text-emerald-800 hover:underline mr-auto">← Jadwal hari ini</Link>
        <button type="button" onClick={() => setBulan(geserBulan(bulan, -1))} aria-label="Bulan sebelumnya" className="px-3 py-2 rounded border">‹</button>
        <input type="month" value={bulan} onChange={(e) => e.target.value && setBulan(e.target.value)} aria-label="Pilih bulan" className="border rounded px-3 py-2" />
        <button type="button" onClick={() => setBulan(geserBulan(bulan, 1))} aria-label="Bulan berikutnya" className="px-3 py-2 rounded border">›</button>
      </div>

      {error && (
        <p role="alert" className="text-red-600">
          Jadwal belum bisa dimuat. Periksa koneksi internet.{" "}
          <button type="button" onClick={() => setCoba((n) => n + 1)} className="underline font-semibold">Coba lagi</button>
        </p>
      )}
      {!rows && !error && <p className="text-gray-500">Memuat jadwal…</p>}
      {rows && <JadwalTabel judul={judul} subjudul={subjudul} rows={rows} />}
    </div>
  );
}
```

Jangan pakai `FALLBACK_PRAYERS` di sini: lebih baik tampil error daripada jadwal sebulan yang salah dicetak.

### Langkah 5 — Halaman imsakiyah `app/(site)/jadwal-sholat/imsakiyah/page.tsx`

Salin pola halaman bulanan dengan perbedaan:

| Bagian | Isi |
|---|---|
| State awal | `const [tahun, setTahun] = useState(() => tahunRamadhan(new Date()));` |
| Fetch | `fetch(aladhanRamadhanUrl(tahun))` → `json.data.map(mapAladhanCalendarDay)` |
| Kontrol | Tombol ‹ / › mengubah `tahun` ±1, label tengah `Ramadhan {tahun} H` (tanpa `<input type="month">`) |
| Judul | `` `Jadwal Imsakiyah Ramadhan ${tahun} H` `` |
| Subjudul | Rentang Masehi: tanggal baris pertama – baris terakhir, format `toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })` dari `tanggalKeDate(...)` |
| Tabel | `<JadwalTabel ... ramadhan />` |

### Langkah 6 — Halaman `/jadwal-sholat`

1. Di hero, di bawah judul, tampilkan tanggal hari ini Masehi + Hijriah:
   ```tsx
   const [hijri, setHijri] = useState("");
   useEffect(() => setHijri(formatHijri(new Date())), []); // client-only, hindari hydration mismatch
   ```
   Teks: `{tanggal Masehi} · {hijri}`. (Jika `PLAN-TVM` sudah menambah state `now`, pakai `now` itu saja, tidak perlu state baru.)
2. Tambahkan dua tombol di bawah grid 6 waktu sholat:
   ```tsx
   <div className="flex flex-wrap gap-3 justify-center">
     <Link href="/jadwal-sholat/bulanan" className="...">Jadwal Sebulan</Link>
     <Link href="/jadwal-sholat/imsakiyah" className="...">Imsakiyah Ramadhan</Link>
   </div>
   ```
   Styling mengikuti tombol emas di `components/layout-header.tsx` (tombol "Donasi").

Navigasi header otomatis menandai "Jadwal Sholat" aktif untuk `/jadwal-sholat/*` (AppShell memakai segmen URL pertama).

### Langkah 7 — CSS cetak

`app/globals.css`, tambahkan di akhir:

```css
@media print {
  @page { size: A4 portrait; margin: 10mm; }
}
```

Tambahkan class `print:hidden` (Tailwind v4 bawaan) pada:

| File | Elemen |
|---|---|
| `components/layout-header.tsx` | `<div>` "Top Banner" (`className="bg-emerald-950 text-gold-100 py-2 ..."`) dan `<header ...>` |
| `components/layout-footer.tsx` | `<footer ...>` |
| `components/layout-theme.tsx` | `<div className="fixed bottom-6 right-6 z-50 ...">` |

Jangan ubah class lain.

---

## 5. Verifikasi

| # | Aksi | Hasil yang diharapkan |
|---|---|---|
| 1 | `npm test`, `npx tsc --noEmit`, `npm run lint` | Bersih |
| 2 | `/jadwal-sholat/bulanan` | Tabel bulan berjalan, baris hari ini ter-highlight, Jum'at tebal |
| 3 | Bandingkan 3 tanggal acak dengan jadwal resmi Kemenag (bimasislam.kemenag.go.id) untuk Kab. Bandung | Selisih ≤ 2 menit (Aladhan memakai koordinat masjid, Kemenag per kabupaten) |
| 4 | Tombol ‹ › dan input bulan | Data berganti; Februari 28/29 baris |
| 5 | `/jadwal-sholat/imsakiyah` | Ramadhan 1448 H: 29 baris, 8 Feb – 8 Mar 2027 |
| 6 | Klik "Cetak / Simpan PDF" → Simpan sebagai PDF (Chrome & Safari) | 1 halaman A4, tanpa navbar/footer/tombol tema/tombol kontrol, semua kolom terbaca |
| 7 | Matikan internet lalu ganti bulan | Pesan error + "Coba lagi" berfungsi setelah internet nyala |
| 8 | Lebar 375px | Tabel bisa digeser horizontal, halaman tidak melebar |
| 9 | `/jadwal-sholat` | Tanggal Hijriah tampil; 2 tombol menuju halaman baru |

## 6. Acceptance criteria

- [ ] Jadwal sebulan dan imsakiyah tampil untuk lokasi masjid dengan metode Kemenag.
- [ ] Setiap baris punya tanggal Masehi + Hijriah berbahasa Indonesia.
- [ ] Cetak/PDF menghasilkan 1 halaman A4 yang bersih.
- [ ] Gagal fetch menampilkan pesan + coba lagi, bukan jadwal palsu.
- [ ] Test, tsc, lint bersih.

## 7. Keputusan desain

| Keputusan | Alasan |
|---|---|
| PDF via `window.print()` | Tanpa dependency; semua browser modern punya "Simpan sebagai PDF" |
| Hijriah dari `Intl` (Umm al-Qura), bukan `date.hijri` Aladhan | Nama bulan langsung bahasa Indonesia, sama persis dengan Mode TV; offset ±1 lewat `HIJRI_OFFSET_DAYS` |
| Fetch langsung dari browser ke Aladhan | Konsisten dengan `hooks/use-prayer-times.ts` yang sudah ada; Aladhan mengizinkan CORS |
| Selalu koordinat masjid | Jadwal cetak dipakai jamaah masjid; GPS pengunjung tidak relevan |

## 8. Batasan yang diketahui

- Bila browser tidak mendukung kalender `islamic-umalqura`, kolom Hijriah kosong (`formatHijri` mengembalikan `""`). Chrome, Edge, Safari, Firefox modern mendukung.
- Imsakiyah memakai kalender Hijriah Aladhan (HJCoSA) untuk menentukan 29/30 hari Ramadhan; hasil sidang isbat bisa berbeda 1 hari. Disclaimer sudah ada di bawah tabel.

---

## 9. Catatan implementasi & deviasi (diperbarui 2026-12-14)

Fitur selesai dan lulus verifikasi otomatis (`npm test` 193/193, `tsc` bersih untuk kode aplikasi, `npm run build` sukses). Beberapa hal berbeda dari rencana di atas — **bagian 1–8 adalah rencana awal, bagian ini yang berlaku untuk kode saat ini.**

### 9.1 Deviasi dari rencana

| Rencana | Realisasi | Dampak |
|---|---|---|
| Dua halaman baru `/jadwal-sholat/bulanan` dan `/jadwal-sholat/imsakiyah` | Keduanya **tab di dalam `/jadwal-sholat`** ("Sebulan" default, "Imsakiyah Ramadhan"), tanpa pindah halaman | Tidak ada route baru; link/tombol "Jadwal Sebulan" dan "Imsakiyah Ramadhan" (Langkah 6) diganti tab |
| Halaman `bulanan/page.tsx` & `imsakiyah/page.tsx` | Komponen `components/jadwal-bulanan-view.tsx` dan `components/jadwal-imsakiyah-view.tsx` (isi sama dengan rancangan halaman, `"use client"`) | Daftar file §3 berubah (lihat 9.2) |
| Tombol "Cetak / Simpan PDF" (`window.print()`) di tabel | Tombol **"Unduh Excel (.xlsx)"** (`lib/jadwal-excel.ts`, `exceljs` dimuat lewat `import()` dinamis) yang menghasilkan file A4 satu halaman, bisa diedit. CSS cetak (`@page` A4, `print:hidden`) **tetap ada** sehingga Ctrl/Cmd+P tetap bisa dipakai | Dependency baru `exceljs`; kriteria "Cetak/PDF 1 halaman" kini dipenuhi lewat Excel, cetak browser belum diverifikasi manual |
| `formatHijri` & `HIJRI_OFFSET_DAYS` berasal dari `PLAN-TVM` | Ditambahkan **di commit ini** karena `PLAN-TVM` belum dikerjakan (kode persis sama dengan spesifikasi TVM) | Saat mengerjakan `PLAN-TVM`, **lewati** Langkah 1 bagian Hijriah dan test `formatHijri` (sudah ada) |
| Tanggal Hijriah di hero `/jadwal-sholat` (Langkah 6.1) | Ada, memakai state `hijri` + `useEffect` | Sesuai rencana |
| Format kolom tanggal singkat (`weekday: "short"`) | Nama hari dan bulan penuh (`weekday: "long"`, `month: "long"`) | Hanya tampilan |

### 9.2 Daftar file realisasi

| Aksi | File |
|---|---|
| Modify | `lib/prayer-times.ts` — `HIJRI_OFFSET_DAYS`, `formatHijri`, `JadwalHarian`, `mapAladhanCalendarDay`, `aladhanBulananUrl`, `aladhanRamadhanUrl`, `hijriParts`, `tahunRamadhan`, `tanggalKeDate` |
| Modify | `test/lib/prayer-times.test.ts` — 7 test baru (nilai seperti Langkah 2 + `formatHijri`) |
| Create | `components/jadwal-tabel.tsx` — tabel bersama + tombol unduh Excel + gaya cetak |
| Create | `components/jadwal-bulanan-view.tsx`, `components/jadwal-imsakiyah-view.tsx` |
| Create | `lib/jadwal-excel.ts` — pembuat file `.xlsx` |
| Modify | `app/(site)/jadwal-sholat/page.tsx` — tanggal Hijriah, bagian "Jadwal Lengkap" dengan tab; kartu jadwal harian diberi `print:hidden` |
| Modify | `app/globals.css` (`@page` A4, margin 8 mm), `components/layout-header.tsx`, `layout-footer.tsx`, `layout-theme.tsx` (`print:hidden`) |
| Modify | `package.json`, `package-lock.json` — `exceljs` |

### 9.3 Batasan yang diketahui / belum diverifikasi

- Hero hijau `/jadwal-sholat` belum diberi `print:hidden`; saat Ctrl/Cmd+P ia kemungkinan ikut tercetak dan bisa membuat tabel melewati satu halaman A4. **Belum dicek manual di Chrome/Safari.**
- Verifikasi manual #3 (bandingkan dengan jadwal resmi Kemenag), #6 (cetak PDF), #7 (mode offline) dan #8 (375 px) dari §5 belum dijalankan.
- `package-lock.json` berubah cukup besar saat `exceljs` ditambahkan (beberapa paket transitif ikut bergeser); jalankan `npm ci` untuk memastikan build Docker tetap konsisten.
- Batasan §8 (kalender `islamic-umalqura`, selisih sidang isbat 1 hari) tetap berlaku.
