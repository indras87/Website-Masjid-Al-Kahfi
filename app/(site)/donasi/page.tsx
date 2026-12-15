import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import DonasiClient from "./donasi-client";

export const metadata: Metadata = buildMetadata({
  title: "Infaq, Sedekah & Zakat",
  description: "Salurkan infaq, sedekah, dan zakat untuk operasional dan pembangunan Masjid Al-Kahfi Cikoneng melalui transfer bank atau QRIS.",
  path: "/donasi",
});

export default function Page() {
  return <DonasiClient />;
}
