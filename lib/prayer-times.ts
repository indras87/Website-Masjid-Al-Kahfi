// Pure helpers for GPS-based prayer schedule (Aladhan API, Kemenag RI).
// No React / browser / DB here — keep it unit-testable.

export const MASJID_COORDS = { lat: -6.9856, lng: 107.6589 };

export const ALADHAN_METHOD = 20; // 20 = Kementerian Agama Republik Indonesia (Fajr 20°, Isya 18°)
export const ALADHAN_SCHOOL = 0; // 0 = Syafi'i

export type PrayerTimes = {
  subuh: string;
  terbit: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
};

// Last-resort static schedule shown before first load or when GPS + network fail
// and no cache exists. (Old hardcoded values, kept as graceful fallback only.)
export const FALLBACK_PRAYERS: PrayerTimes = {
  subuh: "04:36",
  terbit: "05:54",
  dzuhur: "11:58",
  ashar: "15:18",
  maghrib: "17:58",
  isya: "19:12",
};

/** Mengekstrak pola HH:MM dari string waktu, mengembalikan "--:--" bila tidak valid. */
function extractHHMM(v?: string): string {
  if (!v) return "--:--";
  const m = v.match(/\d{2}:\d{2}/);
  return m ? m[0] : "--:--";
}

/** Memetakan objek timings dari Aladhan API ke struktur PrayerTimes aplikasi. */
export function mapAladhanToPrayers(timings: Record<string, string>): PrayerTimes {
  return {
    subuh: extractHHMM(timings.Fajr),
    terbit: extractHHMM(timings.Sunrise),
    dzuhur: extractHHMM(timings.Dhuhr),
    ashar: extractHHMM(timings.Asr),
    maghrib: extractHHMM(timings.Maghrib),
    isya: extractHHMM(timings.Isha),
  };
}

/** Membuat kunci cache unik untuk jadwal sholat berdasarkan koordinat dan tanggal. */
export function buildCacheKey(lat: number, lng: number, isoDate: string): string {
  return `jadwal:${lat.toFixed(2)},${lng.toFixed(2)}:${isoDate}`;
}

/** Mengonversi setiap waktu sholat format string menjadi menit sejak tengah malam. */
export function prayerTimesToMinutes(t: PrayerTimes): Record<keyof PrayerTimes, number> {
  const parse = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  return {
    subuh: parse(t.subuh),
    terbit: parse(t.terbit),
    dzuhur: parse(t.dzuhur),
    ashar: parse(t.ashar),
    maghrib: parse(t.maghrib),
    isya: parse(t.isya),
  };
}

export type NextPrayer = { name: string; key: keyof PrayerTimes; minutes: number };

const PRAYER_ORDER: Array<{ name: string; key: keyof PrayerTimes }> = [
  { name: "Subuh", key: "subuh" },
  { name: "Terbit", key: "terbit" },
  { name: "Dzuhur", key: "dzuhur" },
  { name: "Ashar", key: "ashar" },
  { name: "Maghrib", key: "maghrib" },
  { name: "Isya", key: "isya" },
];

/** Menentukan sholat berikutnya setelah waktu sekarang beserta menitnya. */
export function computeNextPrayer(times: PrayerTimes, now: Date): NextPrayer {
  const mins = prayerTimesToMinutes(times);
  const current = now.getHours() * 60 + now.getMinutes();
  for (const p of PRAYER_ORDER) {
    if (mins[p.key] > current) {
      return { name: p.name, key: p.key, minutes: mins[p.key] };
    }
  }
  return { name: "Subuh", key: "subuh", minutes: mins.subuh + 24 * 60 };
}

export type CurrentPrayer = { name: string; key: keyof PrayerTimes };

// The prayer whose time-window we are currently in: the last entry in
// PRAYER_ORDER whose time has passed (<= now). Includes Terbit. Before Subuh
// (middle of the night) the Isya window is still active → defaults to Isya.
export function computeCurrentPrayer(times: PrayerTimes, now: Date): CurrentPrayer {
  const mins = prayerTimesToMinutes(times);
  const current = now.getHours() * 60 + now.getMinutes();
  let result: CurrentPrayer = { name: "Isya", key: "isya" };
  for (const p of PRAYER_ORDER) {
    if (mins[p.key] <= current) {
      result = { name: p.name, key: p.key };
    } else {
      break;
    }
  }
  return result;
}

// === Tanggal Hijriah (dipakai Mode TV & jadwal bulanan; spec PLAN-TVM) ===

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

// === Jadwal bulanan & imsakiyah (spec PLAN-JSB) ===

export type JadwalHarian = PrayerTimes & {
  tanggal: string; // "YYYY-MM-DD" (Masehi)
  imsak: string;   // "HH:MM"
};

/** Memetakan satu entri data[] dari endpoint calendar / hijriCalendar Aladhan. */
export function mapAladhanCalendarDay(entry: any): JadwalHarian {
  const [dd, mm, yyyy] = String(entry?.date?.gregorian?.date ?? "").split("-");
  return {
    tanggal: yyyy + "-" + mm + "-" + dd,
    imsak: extractHHMM(entry?.timings?.Imsak),
    ...mapAladhanToPrayers(entry?.timings ?? {}),
  };
}

const aladhanQuery = () =>
  "latitude=" + MASJID_COORDS.lat + "&longitude=" + MASJID_COORDS.lng + "&method=" + ALADHAN_METHOD + "&school=" + ALADHAN_SCHOOL;

/** URL jadwal 1 bulan Masehi (month 1-12) untuk lokasi masjid. */
export function aladhanBulananUrl(year: number, month: number): string {
  return "https://api.aladhan.com/v1/calendar/" + year + "/" + month + "?" + aladhanQuery();
}

/** URL jadwal bulan Ramadhan (bulan Hijriah ke-9) untuk lokasi masjid. */
export function aladhanRamadhanUrl(hijriYear: number): string {
  return "https://api.aladhan.com/v1/hijriCalendar/" + hijriYear + "/9?" + aladhanQuery();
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

/** Tahun Hijriah Ramadhan yang relevan: tahun ini bila Ramadhan belum lewat (bulan <= 9), selain itu tahun depan. */
export function tahunRamadhan(today: Date): number {
  const h = hijriParts(today);
  return h.month <= 9 ? h.year : h.year + 1;
}

/** "YYYY-MM-DD" -> Date tengah hari WIB (aman dari geser hari akibat zona waktu). */
export function tanggalKeDate(tanggal: string): Date {
  return new Date(tanggal + "T12:00:00+07:00");
}

// === Mode TV & hitung mundur iqomah (spec PLAN-TVM) ===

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
