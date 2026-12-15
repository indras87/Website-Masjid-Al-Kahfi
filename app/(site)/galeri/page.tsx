import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import GaleriClient from "./galeri-client";

export const metadata: Metadata = buildMetadata({
  title: "Galeri Dokumentasi",
  description: "Dokumentasi foto kegiatan, kajian, dan pembangunan Masjid Al-Kahfi Cikoneng.",
  path: "/galeri",
});

export default function Page() {
  return <GaleriClient />;
}
