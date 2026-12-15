import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import BerandaClient from "./beranda-client";

export const metadata: Metadata = buildMetadata({
  title: "Masjid Al-Kahfi Cikoneng — Bojongsoang, Kab. Bandung",
  description: "Situs resmi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung: jadwal sholat, kajian rutin, berita kegiatan, galeri, serta informasi infaq, zakat, dan wakaf.",
  path: "/beranda",
  titleAbsolute: true,
});

export default function Page() {
  return <BerandaClient />;
}
