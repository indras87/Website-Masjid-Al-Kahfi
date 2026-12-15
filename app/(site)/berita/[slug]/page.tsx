import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { buildMetadata, ringkas } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, newsArticleJsonLd } from "@/lib/seo/jsonld";
import { SITE_DESCRIPTION } from "@/lib/seo/site";
import { getBeritaDetail } from "@/lib/queries/berita";
import BeritaDetailClient from "./berita-detail-client";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const b = await getBeritaDetail(slug);
  if (!b) {
    return buildMetadata({
      title: "Berita",
      description: SITE_DESCRIPTION,
      path: `/berita/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: b.title,
    description: ringkas(b.desc),
    path: `/berita/${b.slug}`,
    image: b.img,
    type: "article",
    publishedTime: new Date(b.createdAt).toISOString(),
    modifiedTime: new Date(b.updatedAt).toISOString(),
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const b = await getBeritaDetail(slug);
  const initial = b ? JSON.parse(JSON.stringify(b)) : null;
  return (
    <>
      {b && (
        <>
          <JsonLd
            data={newsArticleJsonLd({
              title: b.title,
              desc: ringkas(b.desc),
              img: b.img,
              slug: b.slug,
              author: b.author,
              createdAt: new Date(b.createdAt).toISOString(),
              updatedAt: new Date(b.updatedAt).toISOString(),
            })}
          />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "Beranda", path: "/beranda" },
              { name: "Berita", path: "/berita" },
              { name: b.title, path: `/berita/${b.slug}` },
            ])}
          />
        </>
      )}
      <BeritaDetailClient initial={initial} />
    </>
  );
}
