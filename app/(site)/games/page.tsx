import type { Metadata } from "next";

import { KebunBarokahGame } from "@/components/games/kebun-barokah";

export const metadata: Metadata = {
  title: "Games — Kebun Barokah | Masjid Al-Kahfi Cikoneng",
  description: "Kebun Barokah — puzzle cocok-3 halal bertema makanan yang disebut dalam Al-Qur'an.",
};

/** Halaman games: menanamkan Kebun Barokah di bawah navbar situs. */
export default function GamesPage() {
  return (
    <div className="px-1 pt-3 pb-2 lg:px-4 lg:pt-4 lg:pb-4">
      <KebunBarokahGame />
    </div>
  );
}
