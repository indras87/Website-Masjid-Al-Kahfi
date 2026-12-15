"use client";

import { useEffect, useState } from "react";
import {
  MASJID_COORDS,
  FALLBACK_PRAYERS,
  ALADHAN_METHOD,
  ALADHAN_SCHOOL,
  mapAladhanToPrayers,
  buildCacheKey,
  type PrayerTimes,
} from "@/lib/prayer-times";

export type PrayerSource = "gps" | "default";

function isoToday(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function aladhanPathToday(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${d.getFullYear()}`;
}

/** Jadwal hari ini untuk koordinat: cache harian → Aladhan; null bila gagal. */
async function ambilJadwal(lat: number, lng: number, iso: string): Promise<PrayerTimes | null> {
  const cacheKey = buildCacheKey(lat, lng, iso);
  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (raw) return JSON.parse(raw) as PrayerTimes;
  } catch {
    /* ignore storage errors */
  }

  try {
    const url = `https://api.aladhan.com/v1/timings/${aladhanPathToday()}?latitude=${lat}&longitude=${lng}&method=${ALADHAN_METHOD}&school=${ALADHAN_SCHOOL}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Aladhan HTTP ${res.status}`);
    const json = await res.json();
    const mapped = mapAladhanToPrayers(json?.data?.timings ?? {});
    try {
      window.localStorage.setItem(cacheKey, JSON.stringify(mapped));
    } catch {
      /* ignore */
    }
    return mapped;
  } catch {
    return null;
  }
}

/**
 * Jadwal sholat hari ini. Default: koordinat masjid (tanpa meminta lokasi).
 * `gps: true` (hanya beranda): jadwal masjid tampil lebih dulu, lalu diganti jadwal lokasi
 * pengunjung bila izin GPS diberikan. `coords` = koordinat yang dipakai jadwal saat ini.
 */
export function usePrayerTimes(opts: { gps?: boolean } = {}): {
  times: PrayerTimes;
  loading: boolean;
  source: PrayerSource;
  coords: { lat: number; lng: number };
} {
  const useGps = opts.gps === true;
  const [times, setTimes] = useState<PrayerTimes>(FALLBACK_PRAYERS);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<PrayerSource>("default");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(MASJID_COORDS);

  useEffect(() => {
    let cancelled = false;
    let gpsApplied = false; // jadwal GPS yang sudah tampil tidak boleh ditimpa jadwal masjid yang telat tiba
    const iso = isoToday();

    ambilJadwal(MASJID_COORDS.lat, MASJID_COORDS.lng, iso).then((t) => {
      if (cancelled) return;
      if (t && !gpsApplied) setTimes(t); // gagal → tetap FALLBACK_PRAYERS
      setLoading(false);
    });

    if (useGps && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          const t = await ambilJadwal(lat, lng, iso);
          if (cancelled || !t) return; // gagal → tetap jadwal masjid
          gpsApplied = true;
          setTimes(t);
          setSource("gps");
          setCoords({ lat, lng });
          setLoading(false);
        },
        () => {
          /* ditolak/gagal → tetap jadwal masjid */
        },
        { timeout: 10000, maximumAge: 600000 },
      );
    }

    return () => {
      cancelled = true;
    };
  }, [useGps]);

  return { times, loading, source, coords };
}
