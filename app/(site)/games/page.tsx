import type { Metadata } from "next";

import { KebunBarokahGame } from "@/components/games/kebun-barokah";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Games Kebun Barokah",
  description: "Kebun Barokah — puzzle cocok-3 halal bertema makanan yang disebut dalam Al-Qur'an.",
  path: "/games",
});

/** Halaman games: menanamkan Kebun Barokah di bawah navbar situs. */
export default function GamesPage() {
  return (
    <div className="px-1 pt-3 pb-2 lg:px-4 lg:pt-4 lg:pb-4">
      <h1 className="sr-only">Games Kebun Barokah</h1>
      <KebunBarokahGame />
    </div>
  );
}
