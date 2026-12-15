import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { buildMetadata, ringkas } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE_DESCRIPTION } from "@/lib/seo/site";
import { getCampaignDetail } from "@/lib/queries/campaign";
import CampaignDetailClient from "./campaign-detail-client";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = await getCampaignDetail(slug, false);
  if (!d) {
    return buildMetadata({
      title: "Galang Dana",
      description: SITE_DESCRIPTION,
      path: `/campaign/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: d.campaign.judul,
    description: ringkas(d.campaign.deskripsiSingkat),
    path: `/campaign/${slug}`,
    image: d.campaign.img,
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const d = await getCampaignDetail(slug, false);
  const initial = d ? JSON.parse(JSON.stringify(d)) : null;
  return (
    <>
      {d && (
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "Beranda", path: "/beranda" },
            { name: "Galang Dana", path: "/campaign" },
            { name: d.campaign.judul, path: `/campaign/${slug}` },
          ])}
        />
      )}
      <CampaignDetailClient initial={initial} />
    </>
  );
}
