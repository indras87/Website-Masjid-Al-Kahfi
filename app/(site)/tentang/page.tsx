import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import TentangClient from "./tentang-client";

export const metadata: Metadata = buildMetadata({
  title: "Tentang Masjid",
  description: "Profil, sejarah, visi-misi, struktur kepengurusan DKM, dan fasilitas Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung.",
  path: "/tentang",
});

export default function Page() {
  return <TentangClient />;
}
