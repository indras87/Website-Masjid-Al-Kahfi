import { AppShell } from "@/components/app-shell";
import { JsonLd } from "@/components/json-ld";
import { mosqueJsonLd } from "@/lib/seo/jsonld";

/** Layout grup rute publik yang membungkus halaman dengan AppShell (navbar & footer). */
export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd data={mosqueJsonLd()} />
      <AppShell>{children}</AppShell>
    </>
  );
}
