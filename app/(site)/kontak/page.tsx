import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import KontakClient from "./kontak-client";

export const metadata: Metadata = buildMetadata({
  title: "Kontak & Lokasi",
  description: "Alamat, WhatsApp/hotline DKM, email, jam operasional, dan peta lokasi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kab. Bandung.",
  path: "/kontak",
});

export default function Page() {
  return <KontakClient />;
}
