import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import DonaturTetapClient from "./donatur-tetap-client";

export const metadata: Metadata = buildMetadata({
  title: "Donatur Tetap Operasional",
  description: "Daftar menjadi donatur tetap bulanan untuk membantu operasional Masjid Al-Kahfi Cikoneng secara berkelanjutan.",
  path: "/donatur-tetap",
});

export default function Page() {
  return <DonaturTetapClient />;
}
