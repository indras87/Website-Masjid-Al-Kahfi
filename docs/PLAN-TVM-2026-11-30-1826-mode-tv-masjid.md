# Implementation Plan — Mode TV Masjid (`/tv`)

| Field | Value |
|---|---|
| **Doc ID** | `PLAN-TVM-2026-11-30` |
| **Dibuat** | 2026-11-30 18:26 WIB |
| **Induk** | `docs/IDEAS-RFM-2026-11-30-1826-roadmap-fitur.md` ide #2 |
| **Target executor** | Junior programmer / AI model tier rendah |
| **Stack** | Next.js 15 App Router (client component) · Tailwind v4 · motion · node:test |
| **Status** | ✅ IMPLEMENTED 2026-12-14 (branch `feat/mode-tv`) — dikerjakan **sebelum** `PLAN-SEC`; verifikasi manual sebagian belum dijalankan, lihat §10 |
| **Estimasi** | 1–1,5 hari |
| **Branch** | `feat/mode-tv` |
| **Migrasi DB** | Tidak ada |
| **API baru** | Tidak ada (memakai `/api/kegiatan`, `/api/campaign`, `/api/pengaturan` yang sudah publik) |

---

## 1. Ringkasan

Halaman layar penuh untuk TV/monitor di dalam masjid. Dibuka sekali di browser perangkat TV, lalu berjalan terus 24 jam.

Isi layar:
1. **Jam besar** (HH:MM:SS), tanggal Masehi, tanggal Hijriah.
2. **Panel fase** yang berubah otomatis:
   - `menunggu` → "Menuju Dzuhur — 01:23:45"
   - `iqomah` → "Iqomah Dzuhur — 08:12" (latar emas, mencolok)
   - `sholat` → seluruh layar gelap: "Sholat sedang berlangsung. Luruskan dan rapatkan shaf. Mohon nonaktifkan HP."
   - `jumat` → (Jum'at, mulai waktu Dzuhur, 45 menit) "Khutbah Jum'at — mohon tidak berbicara"
3. **6 kotak waktu sholat** (Subuh, Terbit, Dzuhur, Ashar, Maghrib, Isya), waktu yang sedang berjalan di-highlight.
4. **Slide berputar** tiap 12 detik: kegiatan aktif & campaign aktif (dengan progress bar).
5. **Running text** di bawah (dari pengaturan admin).

Sekaligus: kartu **"Simulasi Timer Iqomah"** palsu di `/jadwal-sholat` diganti hitung mundur sungguhan memakai logika yang sama.

## 2. Out of scope

- Bunyi beep/adzan otomatis (masjid memakai muadzin/pengeras suara sendiri).
- Pengaturan durasi iqomah lewat admin (konstanta di kode; lihat §8).
- Slide laporan kas (boleh ditambah setelah `PLAN-LKT` selesai, lihat §9).
- Mode portrait.

## 3. Daftar file

| Aksi | File | Isi |
|---|---|---|
| Modify | `lib/prayer-times.ts` | Konstanta iqomah, `computeTvPhase`, ~~`formatHijri`~~ (sudah ada, lihat catatan Langkah 1), `formatCountdown` |
| Modify | `hooks/use-prayer-times.ts` | Opsi `{ gps: false }` |
| Create | `app/tv/page.tsx` | Halaman TV (di luar grup `(site)` → tanpa header/footer) |
| Modify | `app/(site)/jadwal-sholat/page.tsx` | Ganti simulasi iqomah + tombol "Buka Mode TV" |
| Modify | `test/lib/prayer-times.test.ts` | Test logika fase & Hijriah |

---

## 4. Langkah implementasi

### Langkah 1 — Logika murni di `lib/prayer-times.ts`

> **Pembaruan 2026-12-14:** `HIJRI_OFFSET_DAYS` dan `formatHijri` **sudah ada** di `lib/prayer-times.ts` (ditambahkan saat `PLAN-JSB` dikerjakan lebih dulu, commit `eb71743`; kode sama dengan blok di bawah). **Jangan menambahkannya lagi** — cukup tambahkan `computeTvPhase`, konstanta iqomah, dan `formatCountdown`. Halaman `app/(site)/jadwal-sholat/page.tsx` juga sudah berubah: sudah punya state `hijri` dan bagian "Jadwal Lengkap" (tab sebulan/imsakiyah); pakai state `now` dari plan ini untuk tanggal Hijriah bila sudah ada, tanpa menduplikasi.

Tambahkan di **akhir** file (file ini sengaja tanpa React/browser agar bisa di-unit-test):

```ts
// === Mode TV & hitung mundur iqomah ===

/** Jeda adzan → iqomah per waktu sholat (menit). Konfirmasi ke DKM; ubah di sini bila berbeda. */
export const IQOMAH_MINUTES = { subuh: 10, dzuhur: 10, ashar: 10, maghrib: 7, isya: 10 } as const;
/** Lama layar "sholat sedang berlangsung" setelah iqomah (menit). */
export const SHOLAT_MINUTES = 10;
/** Lama layar "Khutbah Jum'at" dihitung dari waktu Dzuhur pada hari Jum'at (menit). */
export const JUMAT_MINUTES = 45;

export type WajibKey = keyof typeof IQOMAH_MINUTES;

const WAJIB_ORDER: Array<{ name: string; key: WajibKey }> = [
  { name: "Subuh", key: "subuh" },
  { name: "Dzuhur", key: "dzuhur" },
  { name: "Ashar", key: "ashar" },
  { name: "Maghrib", key: "maghrib" },
  { name: "Isya", key: "isya" },
];

export type TvPhase =
  | { kind: "menunggu"; name: string; key: keyof PrayerTimes; secondsLeft: number }
  | { kind: "iqomah"; name: string; key: WajibKey; secondsLeft: number }
  | { kind: "sholat"; name: string; key: WajibKey; secondsLeft: number }
  | { kind: "jumat"; name: string; key: "dzuhur"; secondsLeft: number };

/**
 * Fase layar TV pada detik `now` (waktu lokal perangkat, harus WIB).
 * adzan → [iqomah countdown] → [sholat] → menunggu waktu berikutnya.
 * Jum'at: Dzuhur diganti fase "jumat" selama JUMAT_MINUTES, tanpa iqomah.
 */
export function computeTvPhase(times: PrayerTimes, now: Date): TvPhase {
  const mins = prayerTimesToMinutes(times);
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const isJumat = now.getDay() === 5;

  for (const p of WAJIB_ORDER) {
    const adzan = mins[p.key] * 60;
    if (isJumat && p.key === "dzuhur") {
      const end = adzan + JUMAT_MINUTES * 60;
      if (nowSec >= adzan && nowSec < end) return { kind: "jumat", name: "Jum'at", key: "dzuhur", secondsLeft: end - nowSec };
      continue;
    }
    const iqomah = adzan + IQOMAH_MINUTES[p.key] * 60;
    const selesai = iqomah + SHOLAT_MINUTES * 60;
    if (nowSec >= adzan && nowSec < iqomah) return { kind: "iqomah", name: p.name, key: p.key, secondsLeft: iqomah - nowSec };
    if (nowSec >= iqomah && nowSec < selesai) return { kind: "sholat", name: p.name, key: p.key, secondsLeft: selesai - nowSec };
  }

  const next = computeNextPrayer(times, now);
  return { kind: "menunggu", name: next.name, key: next.key, secondsLeft: next.minutes * 60 - nowSec };
}

/** 3725 → "01:02:05"; di bawah 1 jam → "MM:SS". */
export function formatCountdown(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/** Geser tanggal Hijriah (hari) agar sama dengan hasil sidang isbat Kemenag, mis. -1 atau 1. */
export const HIJRI_OFFSET_DAYS = 0;

/** "20 Jumadilakhir 1448 H" dari kalender Umm al-Qura bawaan browser; "" bila tidak didukung. */
export function formatHijri(date: Date, offsetDays: number = HIJRI_OFFSET_DAYS): string {
  const fmt = new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  if (fmt.resolvedOptions().calendar !== "islamic-umalqura") return "";
  return fmt.format(new Date(date.getTime() + offsetDays * 86_400_000));
}
```

### Langkah 2 — Test logika (`test/lib/prayer-times.test.ts`)

Tambahkan import `computeTvPhase`, `formatCountdown` (dan `formatHijri` **hanya jika belum ada** — sudah diimpor oleh test `formatHijri` dari PLAN-JSB) ke import yang sudah ada, lalu tambahkan test berikut. Test `formatHijri` pertama dari blok ini sudah ada di `test/lib/prayer-times.test.ts`; lewati agar tidak duplikat. Semua nilai sudah dihitung manual dan diverifikasi.

```ts
const T = { subuh: '04:00', terbit: '05:20', dzuhur: '11:40', ashar: '15:00', maghrib: '17:50', isya: '19:05' };
// 1 Des 2026 = Selasa, 4 Des 2026 = Jum'at. Pakai konstruktor lokal agar tidak tergantung TZ mesin.
const selasa = (h: number, m: number, s = 0) => new Date(2026, 11, 1, h, m, s);
const jumat = (h: number, m: number, s = 0) => new Date(2026, 11, 4, h, m, s);

test('computeTvPhase: 30 detik sebelum adzan Dzuhur -> menunggu', () => {
  assert.deepEqual(computeTvPhase(T, selasa(11, 39, 30)), { kind: 'menunggu', name: 'Dzuhur', key: 'dzuhur', secondsLeft: 30 });
});
test('computeTvPhase: tepat adzan -> iqomah 10 menit', () => {
  assert.deepEqual(computeTvPhase(T, selasa(11, 40, 0)), { kind: 'iqomah', name: 'Dzuhur', key: 'dzuhur', secondsLeft: 600 });
});
test('computeTvPhase: 1 detik sebelum iqomah', () => {
  assert.equal(computeTvPhase(T, selasa(11, 49, 59)).secondsLeft, 1);
});
test('computeTvPhase: tepat iqomah -> sholat 10 menit', () => {
  assert.deepEqual(computeTvPhase(T, selasa(11, 50, 0)), { kind: 'sholat', name: 'Dzuhur', key: 'dzuhur', secondsLeft: 600 });
});
test('computeTvPhase: setelah sholat -> menunggu Ashar', () => {
  assert.deepEqual(computeTvPhase(T, selasa(12, 0, 0)), { kind: 'menunggu', name: 'Ashar', key: 'ashar', secondsLeft: 3 * 3600 });
});
test('computeTvPhase: Maghrib iqomah 7 menit', () => {
  assert.deepEqual(computeTvPhase(T, selasa(17, 56, 0)), { kind: 'iqomah', name: 'Maghrib', key: 'maghrib', secondsLeft: 60 });
});
test("computeTvPhase: Jum'at saat Dzuhur -> jumat 45 menit", () => {
  assert.deepEqual(computeTvPhase(T, jumat(11, 45, 0)), { kind: 'jumat', name: "Jum'at", key: 'dzuhur', secondsLeft: 40 * 60 });
});
test("computeTvPhase: Jum'at setelah 45 menit -> menunggu Ashar", () => {
  assert.equal(computeTvPhase(T, jumat(12, 25, 0)).kind, 'menunggu');
});
test('computeTvPhase: setelah Isya -> menunggu Subuh besok', () => {
  assert.deepEqual(computeTvPhase(T, selasa(22, 0, 0)), { kind: 'menunggu', name: 'Subuh', key: 'subuh', secondsLeft: 6 * 3600 });
});
test('formatCountdown', () => {
  assert.equal(formatCountdown(3725), '01:02:05');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(-5), '00:00');
});
test('formatHijri: 30 Nov 2026 = 20 Jumadilakhir 1448 H', () => {
  assert.equal(formatHijri(new Date('2026-11-30T12:00:00+07:00')), '20 Jumadilakhir 1448 H');
  assert.equal(formatHijri(new Date('2026-11-30T12:00:00+07:00'), 1), '21 Jumadilakhir 1448 H');
});
```

Jalankan `npm test` — harus lulus sebelum lanjut.

### Langkah 3 — Hook: opsi tanpa GPS (`hooks/use-prayer-times.ts`)

TV harus **selalu** memakai koordinat masjid, bukan GPS perangkat.

1. Ubah signature:
   ```ts
   export function usePrayerTimes(opts: { gps?: boolean } = {}): {
   ```
2. Di awal fungsi: `const useGps = opts.gps !== false;`
3. Ubah kondisi sebelum `navigator.geolocation.getCurrentPosition`:
   ```ts
   if (!useGps || typeof navigator === "undefined" || !navigator.geolocation) {
     load(MASJID_COORDS.lat, MASJID_COORDS.lng, "default");
   ```
4. Dependency `useEffect`: `[]` → `[useGps]`.

Pemanggil lama (`usePrayerTimes()`) tidak berubah perilaku.

### Langkah 4 — Halaman `app/tv/page.tsx`

Taruh di `app/tv/` (bukan `app/(site)/tv/`) supaya tidak dibungkus `AppShell` (navbar/footer/tombol tema).

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { usePrayerTimes } from "@/hooks/use-prayer-times";
import {
  computeTvPhase,
  computeCurrentPrayer,
  formatCountdown,
  formatHijri,
  type PrayerTimes,
} from "@/lib/prayer-times";
import { DEFAULT_RUNNING_TEXT } from "@/lib/cms/settings";

const LABEL: Record<keyof PrayerTimes, string> = {
  subuh: "Subuh", terbit: "Terbit", dzuhur: "Dzuhur", ashar: "Ashar", maghrib: "Maghrib", isya: "Isya",
};
const SLIDE_MS = 12_000;
const REFRESH_MS = 10 * 60_000;

type Slide = { judul: string; isi: string; img?: string | null; progres?: number };

/** Layar informasi masjid untuk TV: jam, fase adzan/iqomah, jadwal, slide, running text. */
export default function TvPage() {
  const { times } = usePrayerTimes({ gps: false });
  const [now, setNow] = useState<Date | null>(null); // null sampai mount → hindari hydration mismatch
  const [slides, setSlides] = useState<Slide[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [runningText, setRunningText] = useState(DEFAULT_RUNNING_TEXT);
  const [fullscreen, setFullscreen] = useState(false);

  // Detak jam
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Muat ulang tiap 00:05 → jadwal hari baru + versi deploy terbaru
  useEffect(() => {
    const n = new Date();
    const besok = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 5, 0);
    const t = setTimeout(() => window.location.reload(), besok.getTime() - n.getTime());
    return () => clearTimeout(t);
  }, []);

  // Cegah layar tidur (didukung Chrome/Edge; diabaikan bila tidak didukung)
  useEffect(() => {
    let lock: any = null;
    const minta = async () => {
      try { lock = await (navigator as any).wakeLock?.request("screen"); } catch { /* abaikan */ }
    };
    minta();
    const onVis = () => { if (document.visibilityState === "visible") minta(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock?.release?.(); };
  }, []);

  // Konten slide & running text, refresh tiap 10 menit
  useEffect(() => {
    const muat = async () => {
      const ambil = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const [keg, camp, peng] = await Promise.all([ambil("/api/kegiatan"), ambil("/api/campaign"), ambil("/api/pengaturan")]);
      const s: Slide[] = [
        ...(Array.isArray(keg) ? keg : [])
          .filter((k: any) => k.status === "Aktif")
          .map((k: any) => ({ judul: k.title, isi: `${k.time} · ${k.ust}`, img: k.img })),
        ...(Array.isArray(camp) ? camp : [])
          .filter((c: any) => c.status === "aktif")
          .map((c: any) => ({ judul: c.judul, isi: c.deskripsiSingkat, img: c.img, progres: c.progres?.persentase ?? 0 })),
      ];
      setSlides(s);
      if (typeof peng?.running_text === "string" && peng.running_text.trim()) setRunningText(peng.running_text);
    };
    muat();
    const t = setInterval(muat, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  // Putar slide
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(t);
  }, [slides.length]);

  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  if (!now) return <div className="h-screen bg-emerald-950" />;

  const phase = computeTvPhase(times, now);
  const current = computeCurrentPrayer(times, now);
  const slide = slides.length ? slides[slideIdx % slides.length] : null;
  const isJumat = now.getDay() === 5;

  if (phase.kind === "sholat") {
    return (
      <main className="h-screen w-screen bg-black text-white flex flex-col items-center justify-center text-center cursor-none">
        {/* Teks besar: "Sholat {phase.name} sedang berlangsung" + "Luruskan dan rapatkan shaf · Mohon nonaktifkan HP" */}
      </main>
    );
  }

  return (
    <main className="h-screen w-screen overflow-hidden bg-emerald-950 text-white flex flex-col cursor-none select-none">
      {/* BARIS ATAS: logo /logo.png + "Masjid Al-Kahfi Cikoneng" | tanggal Masehi + formatHijri(now) | jam besar */}
      {/* Tanggal Masehi: now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) */}
      {/* Jam: now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) */}

      {/* TENGAH KIRI (≈60% lebar): panel fase
          menunggu → "Menuju {isJumat && phase.key === 'dzuhur' ? "Jum'at" : phase.name}" + formatCountdown(phase.secondsLeft)
          iqomah   → latar bg-gold-500 text-emerald-950: "Iqomah {phase.name}" + formatCountdown(...)
          jumat    → "Khutbah Jum'at" + "Mohon tidak berbicara saat khatib berkhutbah" */}

      {/* TENGAH KANAN (≈40%): slide (judul, isi, gambar opsional, progress bar bila slide.progres != null).
          Bila slides kosong: tampilkan tagline masjid. */}

      {/* BARIS 6 KOTAK WAKTU: (Object.keys(LABEL) as (keyof PrayerTimes)[]).map(k => ...)
          highlight bila k === current.key. Label Dzuhur diganti "Jum'at" bila isJumat. */}

      {/* RUNNING TEXT: salin pola motion.div dari components/layout-header.tsx baris "Top Banner" */}

      {!fullscreen && (
        <button
          onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
          className="fixed bottom-16 right-4 cursor-pointer bg-white/10 hover:bg-white/20 text-xs px-3 py-2 rounded"
        >
          Layar penuh
        </button>
      )}
    </main>
  );
}
```

Ketentuan tampilan (TV dilihat dari jarak 3–10 meter):
- Target 1920×1080 landscape; harus tetap rapi di 1366×768. Pakai ukuran relatif viewport untuk teks terbesar, mis. jam `text-[9vw]`, countdown `text-[7vw]`, kotak waktu `text-[3vw]`. Tidak boleh ada scrollbar.
- Kontras tinggi: teks putih/emas di atas `emerald-950`. Font angka `font-mono` dengan `tabular-nums` agar angka tidak "goyang" tiap detik.
- `cursor-none` agar kursor mouse tidak terlihat (kecuali di tombol layar penuh).
- Tidak ada animasi selain running text dan pergantian slide (fade 300ms boleh).
- Gambar slide: `<img>` biasa (sama seperti halaman lain), `object-cover`, ada fallback bila `img` kosong.

### Langkah 5 — Ganti simulasi di `app/(site)/jadwal-sholat/page.tsx`

1. Hapus state `iqomahTime` dan `useEffect` interval yang menghitung modulo 10.
2. Tambahkan state jam yang berdetak:
   ```ts
   const [now, setNow] = useState<Date | null>(null);
   useEffect(() => {
     setNow(new Date());
     const t = setInterval(() => setNow(new Date()), 1000);
     return () => clearInterval(t);
   }, []);
   const phase = now && !loading ? computeTvPhase(times, now) : null;
   ```
3. Kartu kanan: judul "Simulasi Timer Iqomah" → **"Hitung Mundur"**. Isi:
   | `phase.kind` | Angka besar | Teks kecil |
   |---|---|---|
   | `menunggu` | `formatCountdown(phase.secondsLeft)` | `Menuju adzan ${phase.name}` |
   | `iqomah` | `formatCountdown(phase.secondsLeft)` | `Menuju iqomah ${phase.name}` |
   | `sholat` | — | `Sholat ${phase.name} sedang berlangsung` |
   | `jumat` | — | `Khutbah Jum'at sedang berlangsung` |
   | `null` | `--:--` | `Memuat jadwal…` |
4. Paragraf kiri "Waktu jeda Iqomah rata-rata diset 10 menit…" → ganti dengan jeda sebenarnya dari `IQOMAH_MINUTES`, mis. "Jeda iqomah: Subuh 10, Dzuhur 10, Ashar 10, Maghrib 7, Isya 10 menit." (bangun string dari konstanta, jangan hardcode).
5. Tambahkan tombol `<Link href="/tv" target="_blank">Buka Mode TV</Link>` di kartu yang sama.

---

## 5. Panduan pemasangan di masjid (untuk pengurus)

Tulis ringkasan ini juga di README bagian "Mode TV".

1. **Perangkat**: mini PC / STB Android / laptop dengan Chrome. Smart TV bawaan sering memakai browser lama — uji dulu.
2. **Jam & zona waktu perangkat wajib benar**: zona `Asia/Jakarta (WIB)`, sinkron waktu otomatis (NTP) aktif. Hitung mundur memakai jam perangkat.
3. Buka `https://<domain>/tv`, klik **Layar penuh** — atau jalankan Chrome mode kiosk: `chrome --kiosk https://<domain>/tv`.
4. Matikan sleep/screensaver di pengaturan perangkat (wake lock browser hanya membantu, tidak menjamin).
5. Perangkat **jangan login admin** di browser TV.
6. Internet putus: jam & hitung mundur tetap jalan memakai jadwal yang sudah termuat (cache localStorage hari itu); slide berhenti diperbarui.

## 6. Verifikasi

| # | Aksi | Hasil yang diharapkan |
|---|---|---|
| 1 | `npm test`, `npx tsc --noEmit`, `npm run lint` | Bersih |
| 2 | Buka `/tv` di 1920×1080 dan 1366×768 (DevTools device toolbar) | Tanpa scrollbar, semua terbaca |
| 3 | Uji fase tanpa mengubah kode: set jam OS laptop ke 1 menit sebelum adzan berikutnya, reload `/tv` | Berganti menunggu → iqomah → sholat → menunggu sesuai durasi |
| 4 | Ubah tanggal OS ke hari Jum'at, jam tepat Dzuhur | Tampil "Khutbah Jum'at" |
| 5 | Admin ubah running text, tunggu ≤10 menit (atau reload) | Teks baru tampil di TV |
| 6 | Matikan Wi-Fi setelah halaman termuat | Jam tetap berdetak, tidak ada error di layar |
| 7 | `/tv` tidak menampilkan navbar/footer/tombol tema | Ya |
| 8 | `/jadwal-sholat` | Hitung mundur sungguhan, link Mode TV berfungsi |
| 9 | Biarkan `/tv` terbuka ≥30 menit, cek DevTools → Memory | Tidak tumbuh terus (tidak ada interval bocor) |

Kembalikan jam OS ke otomatis setelah uji.

## 7. Acceptance criteria

- [x] `/tv` menampilkan jam, tanggal Masehi + Hijriah, 6 waktu sholat (koordinat masjid, bukan GPS).
- [x] Fase menunggu → iqomah → sholat → menunggu berjalan otomatis sesuai `IQOMAH_MINUTES` & `SHOLAT_MINUTES`; Jum'at memakai fase khutbah. (Dicek dengan jam disimulasikan; belum dengan jam OS sungguhan.)
- [x] Slide kegiatan aktif & campaign aktif berputar; running text tampil; konten refresh tiap 10 menit; halaman reload sendiri tiap 00:05. (Rotasi slide dan running text dicek; refresh 10 menit & reload 00:05 belum diamati langsung.)
- [x] Simulasi palsu di `/jadwal-sholat` sudah diganti.
- [x] Semua test baru lulus (`npm test` 203/203).

## 8. Keputusan desain & pertanyaan terbuka

| Topik | Keputusan | Catatan |
|---|---|---|
| Durasi iqomah | Konstanta `IQOMAH_MINUTES` di kode | **Konfirmasi ke DKM.** Bila sering diubah, pindahkan ke `pengaturan` (key `iqomah_menit`, JSON) |
| Tanggal Hijriah | `Intl` kalender Umm al-Qura, tanpa API | Sudah dicek sama dengan Aladhan (HJCoSA) untuk 30 Nov 2026 & 8 Feb 2027. Offset ±1 lewat `HIJRI_OFFSET_DAYS` |
| Pergantian hari | `location.reload()` jam 00:05 | Lebih sederhana daripada menghitung ulang di hook; sekaligus ambil versi deploy terbaru |
| Data konten | Endpoint publik yang sudah ada | `/api/campaign` publik mengabaikan sesi admin, jadi draft tidak tampil |

## 9. Lanjutan opsional (bukan bagian plan ini)

- Slide "Saldo kas" dari `/api/laporan-kas` (setelah `PLAN-LKT`).
- Slide "Petugas Jum'at" setelah fitur jadwal petugas (ide #6).
- Durasi iqomah dari panel admin.

---

## 10. Catatan implementasi (diperbarui 2026-12-14)

Dikerjakan sesuai plan; `npm test` 203/203, `tsc` bersih untuk kode aplikasi, `npm run build` sukses (`/tv` 6,6 kB).

### 10.1 Perbedaan kecil dari rencana

| Rencana | Realisasi | Alasan |
|---|---|---|
| Plan menyatakan dikerjakan setelah `PLAN-SEC` | Dikerjakan lebih dulu atas permintaan | `/tv` hanya memakai endpoint publik (GET), tidak bergantung pada perbaikan SEC |
| Tombol "Layar penuh" di `bottom-16 right-4` | Di kanan atas (`top-2 right-2`, setengah transparan) | Posisi plan menutupi kotak waktu Isya |
| Logo apa adanya | Logo dalam kotak putih bersudut membulat | Logo gelap hampir tak terlihat di latar `emerald-950` |
| Jam memakai `toLocaleTimeString("id-ID")` | Ditambah `.replace(/\./g, ":")` | Locale `id-ID` memakai titik ("11.44.31"), bukan titik dua |
| Slide diganti penuh tiap refresh | Slide lama dipertahankan bila refresh menghasilkan daftar kosong (mis. jaringan putus) | Mencegah layar berubah ke tagline saat internet putus sesaat |
| Tagline bila tak ada slide | "Selamat datang di Masjid Al-Kahfi Cikoneng" | Teks tagline tidak ditentukan di plan |
| Slide dengan `img` tidak valid | Kotak hijau dengan kaligrafi "الكهف" (memakai `isUrlGambar`) | Hindari gambar rusak di TV |

### 10.2 Daftar file realisasi

| Aksi | File |
|---|---|
| Modify | `lib/prayer-times.ts` — `IQOMAH_MINUTES`, `SHOLAT_MINUTES`, `JUMAT_MINUTES`, `TvPhase`, `computeTvPhase`, `formatCountdown` |
| Modify | `test/lib/prayer-times.test.ts` — 10 test baru (fase TV + `formatCountdown`) |
| Modify | `hooks/use-prayer-times.ts` — opsi `{ gps: false }` |
| Create | `app/tv/page.tsx` |
| Modify | `app/(site)/jadwal-sholat/page.tsx` — state `now` berdetak, kartu "Hitung Mundur" + tombol "Buka Mode TV", teks jeda dari `IQOMAH_MINUTES`; `hijri` kini diturunkan dari `now` |

### 10.3 Verifikasi (§6)

| # | Status |
|---|---|
| 1 | `npm test` & `tsc` ✅; `npm run lint` **tidak bisa dijalankan** (`@rushstack/eslint-patch` tidak cocok dengan ESLint 9.39, masalah lingkungan) |
| 2 | ✅ 1920×1080 dan 1366×768 tanpa scrollbar (`scrollHeight == innerHeight`) |
| 3 | ✅ dengan **jam disimulasikan** (override `Date` di browser): menunggu → iqomah (09:29) → sholat (layar hitam) → menunggu. Belum dengan jam OS sungguhan |
| 4 | ✅ simulasi Jum'at: "Menuju Jum'at" → "Khutbah Jum'at" (11:50) → "Menuju Ashar" (12:30); kotak Dzuhur berlabel "Jum'at" |
| 5 | Belum diuji (ubah running text di admin, tunggu 10 menit) |
| 6 | Belum diuji (matikan Wi-Fi) |
| 7 | ✅ tidak ada navbar/footer/tombol tema (`app/tv` di luar grup `(site)`) |
| 8 | ✅ `/jadwal-sholat`: "Hitung Mundur 34:49 · Menuju adzan Isya", link `/tv` (`target="_blank"`) |
| 9 | Belum diuji (memori ≥30 menit); semua `setInterval`/`setTimeout`/listener di `app/tv/page.tsx` dibersihkan di `return` efeknya |

Database dev saat pengujian tidak berisi kegiatan/campaign, jadi slide diuji dengan respons `fetch` yang dipalsukan di browser.

