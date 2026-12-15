// Nama wilayah (desa/kelurahan + kecamatan) dari koordinat GPS lewat reverse geocoding Nominatim.
// Pure helper tanpa React/browser — bisa diuji unit.

/** Koordinat dibulatkan 3 desimal (±110 m) sebelum dikirim ke penyedia dan dipakai sebagai kunci cache. */
const DESIMAL = 3;

/** Kunci cache nama wilayah, mis. "wilayah:-6.986,107.659". */
export function buildWilayahCacheKey(lat: number, lng: number): string {
  return `wilayah:${lat.toFixed(DESIMAL)},${lng.toFixed(DESIMAL)}`;
}

/** URL reverse geocoding Nominatim (bahasa Indonesia) untuk koordinat yang sudah dibulatkan. */
export function nominatimReverseUrl(lat: number, lng: number): string {
  return `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(DESIMAL)}&lon=${lng.toFixed(DESIMAL)}&zoom=16&addressdetails=1&accept-language=id`;
}

/**
 * "Desa/Kelurahan, Kecamatan" dari respons Nominatim; null bila tidak ada data wilayah.
 * Tag OSM di Indonesia tidak seragam: desa/kelurahan bisa `village`/`hamlet`/`suburb`, kecamatan bisa
 * `district`/`municipality`/`town` (atau `suburb` bila `village` sudah terpakai, mis. Jakarta).
 * Bila keduanya tidak ada, jatuh ke kota/kabupaten.
 */
export function formatWilayah(json: any): string | null {
  const a = json?.address;
  if (!a || typeof a !== "object") return null;

  const kecamatan: string | undefined =
    a.district ?? a.municipality ?? a.town ?? a.city_district ?? (a.village || a.hamlet ? a.suburb : undefined);
  const desa: string | undefined = a.village ?? a.hamlet ?? (a.suburb !== kecamatan ? a.suburb : undefined);

  const bagian = [desa, kecamatan].filter((s, i, arr): s is string => !!s && arr.indexOf(s) === i);
  if (bagian.length) return bagian.join(", ");
  return a.city ?? a.county ?? null;
}
