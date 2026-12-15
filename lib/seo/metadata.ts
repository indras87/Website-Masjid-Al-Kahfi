import type { Metadata } from "next";
import { isUrlGambar } from "@/lib/url-gambar";
import { absoluteUrl, DEFAULT_OG_IMAGE, SITE_NAME } from "./site";

export type BuildMetadataInput = {
  title: string;
  description: string;
  path: string; // diawali "/", mis. "/berita/judul"
  image?: string | null; // relatif/absolut; tidak valid → DEFAULT_OG_IMAGE
  type?: "website" | "article"; // default "website"
  publishedTime?: string; // ISO, hanya untuk article
  modifiedTime?: string; // ISO, hanya untuk article
  titleAbsolute?: boolean; // true → tanpa template (khusus beranda)
  noIndex?: boolean;
};

export function ringkas(teks: string, maks = 160): string {
  let s = teks
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > maks) {
    s = s.slice(0, maks - 1);
    const spasi = s.lastIndexOf(" ");
    if (spasi > 0) s = s.slice(0, spasi);
    s = s.trimEnd() + "…";
  }
  return s;
}

export function buildMetadata(input: BuildMetadataInput): Metadata {
  const {
    title,
    description,
    path,
    image,
    type = "website",
    publishedTime,
    modifiedTime,
    titleAbsolute,
    noIndex,
  } = input;
  const gambar = isUrlGambar(image) ? image : DEFAULT_OG_IMAGE;
  const ogTitle = titleAbsolute ? title : `${title} | ${SITE_NAME}`;
  const og = {
    type,
    url: absoluteUrl(path),
    siteName: SITE_NAME,
    locale: "id_ID",
    title: ogTitle,
    description,
    images: [{ url: absoluteUrl(gambar) }],
    ...(type === "article" ? { publishedTime, modifiedTime } : {}),
  };
  return {
    title: titleAbsolute ? { absolute: title } : title,
    description,
    alternates: {
      canonical: absoluteUrl(path),
      types: { "application/rss+xml": absoluteUrl("/feed.xml") },
    },
    openGraph: og,
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [absoluteUrl(gambar)],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
