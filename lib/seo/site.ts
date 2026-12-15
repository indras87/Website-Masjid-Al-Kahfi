export const SITE_URL = "https://masjid-alkahfi.id";
export const SITE_NAME = "Masjid Al-Kahfi Cikoneng";
export const SITE_TITLE_DEFAULT = "Masjid Al-Kahfi Cikoneng — Bojongsoang, Kab. Bandung";
export const SITE_DESCRIPTION =
  "Situs resmi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung: jadwal sholat, kajian rutin, berita kegiatan, galeri, serta informasi infaq, zakat, dan wakaf.";
export const DEFAULT_OG_IMAGE = "/og.png";
export const THEME_COLOR = "#064e3b";
export const KONTAK_RESMI = {
  telepon: "+62 851-5862-2343",
  email: "alkahfi.cikoneng@gmail.com",
} as const;

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return SITE_URL + (pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`);
}
