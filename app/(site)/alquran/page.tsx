import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import AlquranClient from "./alquran-client";

export const metadata: Metadata = buildMetadata({
  title: "Al-Qur'an Digital",
  description: "Baca 114 surah Al-Qur'an dan dengarkan murottal dari 6 qari di situs Masjid Al-Kahfi Cikoneng.",
  path: "/alquran",
});

export default function Page() {
  return <AlquranClient />;
}
