import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import JadwalSholatClient from "./jadwal-sholat-client";

export const metadata: Metadata = buildMetadata({
  title: "Jadwal Sholat Hari Ini",
  description: "Jadwal sholat harian, sebulan, dan imsakiyah Ramadhan untuk Cikoneng, Bojongsoang, Kab. Bandung (metode Kemenag RI), lengkap dengan hitung mundur adzan dan iqomah.",
  path: "/jadwal-sholat",
});

export default function Page() {
  return <JadwalSholatClient />;
}
