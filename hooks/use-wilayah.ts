"use client";

import { useEffect, useState } from "react";
import { buildWilayahCacheKey, formatWilayah, nominatimReverseUrl } from "@/lib/wilayah";

const TTL_MS = 30 * 24 * 60 * 60 * 1000; // nama wilayah jarang berubah → satu pencarian per area per 30 hari

/**
 * Nama wilayah ("Desa, Kecamatan") untuk koordinat GPS. Teruskan `null` bila tidak ada GPS (tanpa permintaan).
 * Hasil di-cache di localStorage; gagal/tak ditemukan → `wilayah: null` (pemanggil menampilkan teks cadangan).
 */
export function useWilayah(coords: { lat: number; lng: number } | null): { wilayah: string | null; loading: boolean } {
  const lat = coords?.lat;
  const lng = coords?.lng;
  const [wilayah, setWilayah] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (lat === undefined || lng === undefined) {
      setWilayah(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const key = buildWilayahCacheKey(lat, lng);

    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const { nama, t } = JSON.parse(raw) as { nama: string; t: number };
        if (nama && Date.now() - t < TTL_MS) {
          setWilayah(nama);
          setLoading(false);
          return;
        }
      }
    } catch {
      /* ignore storage errors */
    }

    setLoading(true);
    fetch(nominatimReverseUrl(lat, lng))
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        const nama = formatWilayah(json);
        setWilayah(nama);
        if (nama) {
          try {
            window.localStorage.setItem(key, JSON.stringify({ nama, t: Date.now() }));
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {
        if (!cancelled) setWilayah(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lat, lng]);

  return { wilayah, loading };
}
