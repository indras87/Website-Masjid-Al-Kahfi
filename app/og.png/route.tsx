import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

/** Gambar Open Graph default (1200×630) untuk seluruh situs. */
export async function GET() {
  const logo = await readFile(join(process.cwd(), "public", "logo.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#064e3b", color: "#ffffff", borderBottom: "16px solid #d4a017" }}>
        <div style={{ display: "flex", background: "#ffffff", borderRadius: 24, padding: "24px 40px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width={540} height={180} alt="" />
        </div>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 700, marginTop: 40 }}>Masjid Al-Kahfi Cikoneng</div>
        <div style={{ display: "flex", fontSize: 30, marginTop: 12, color: "#fde68a" }}>Bojongsoang, Kabupaten Bandung</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
