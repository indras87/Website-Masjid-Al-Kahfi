import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import KegiatanClient from "./kegiatan-client";

export const metadata: Metadata = buildMetadata({
  title: "Kegiatan & Kajian Rutin",
  description: "Agenda kajian rutin, sholat Jum'at, peringatan hari besar Islam, dan program pembinaan umat di Masjid Al-Kahfi Cikoneng.",
  path: "/kegiatan",
});

export default function Page() {
  return <KegiatanClient />;
}
