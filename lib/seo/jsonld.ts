import { MASJID_COORDS } from "@/lib/prayer-times";
import { isUrlGambar } from "@/lib/url-gambar";
import {
  absoluteUrl,
  DEFAULT_OG_IMAGE,
  KONTAK_RESMI,
  SITE_NAME,
} from "./site";

export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function mosqueJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Mosque",
    name: SITE_NAME,
    url: absoluteUrl("/beranda"),
    logo: absoluteUrl("/logo.png"),
    image: absoluteUrl(DEFAULT_OG_IMAGE),
    telephone: KONTAK_RESMI.telepon,
    email: KONTAK_RESMI.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Jl. Cikoneng No.15, Cikoneng",
      addressLocality: "Bojongsoang",
      addressRegion: "Jawa Barat",
      postalCode: "40288",
      addressCountry: "ID",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: MASJID_COORDS.lat,
      longitude: MASJID_COORDS.lng,
    },
  };
}

export function newsArticleJsonLd(b: {
  title: string;
  desc: string;
  img: string;
  slug: string;
  author: string;
  createdAt: string;
  updatedAt: string;
}): Record<string, unknown> {
  const gambar = isUrlGambar(b.img) ? b.img : DEFAULT_OG_IMAGE;
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: b.title,
    description: b.desc,
    image: [absoluteUrl(gambar)],
    datePublished: b.createdAt,
    dateModified: b.updatedAt,
    author: { "@type": "Person", name: b.author },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") },
    },
    mainEntityOfPage: absoluteUrl(`/berita/${b.slug}`),
  };
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
