import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import BeritaClient from "./berita-client";

export const metadata: Metadata = buildMetadata({
  title: "Berita & Kabar Masjid",
  description: "Berita kegiatan sosial, dakwah, dan pembinaan umat dari DKM Masjid Al-Kahfi Cikoneng, Kabupaten Bandung.",
  path: "/berita",
});

export default function Page() {
  return <BeritaClient />;
}
