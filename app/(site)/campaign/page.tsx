import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import CampaignClient from "./campaign-client";

export const metadata: Metadata = buildMetadata({
  title: "Galang Dana",
  description: "Program galang dana Masjid Al-Kahfi Cikoneng untuk pembangunan, sosial, zakat, dan wakaf dengan progres yang transparan.",
  path: "/campaign",
});

export default function Page() {
  return <CampaignClient />;
}
