import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import TabunganQurbanClient from "./tabungan-qurban-client";

export const metadata: Metadata = buildMetadata({
  title: "Tabungan Qurban",
  description: "Menabung untuk berqurban secara bertahap bersama Masjid Al-Kahfi Cikoneng.",
  path: "/tabungan-qurban",
});

export default function Page() {
  return <TabunganQurbanClient />;
}
