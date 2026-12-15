# Optimasi SEO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

| Field | Value |
|---|---|
| **Doc ID** | `PLAN-SEO-2026-12-15` |
| **Dibuat** | 2026-12-15 11:24 WIB |
| **Target executor** | Programmer junior / AI model tier rendah |
| **Prompt implementer** | `docs/PROMPT-SEO-2026-12-15-1124-optimasi-seo.md` |
| **Stack** | Next.js 15.5 App Router · React 19 · Drizzle + PostgreSQL · Tailwind v4 · node:test (`tsx --test`) |
| **Status** | ✅ IMPLEMENTED 2026-12-15 |
| **Estimasi** | 2–3 hari |
| **Branch** | `feat/seo` (dibuat dari `staging`) |
| **Migrasi DB** | Tidak ada |
| **Dependency baru** | Tidak ada (`next/og` bawaan Next.js) |

**Goal:** Situs publik `https://masjid-alkahfi.id` punya metadata dan pratinjau tautan per halaman, sitemap, robots, data terstruktur, konten berita/campaign yang terbaca crawler, navigasi yang bisa dirayap, dan heading yang benar.

**Architecture:** Konfigurasi dan pembangun metadata/JSON-LD terpusat di `lib/seo/*` (fungsi murni, diuji unit). Setiap `page.tsx` publik yang sekarang `"use client"` dipindah ke file `*-client.tsx`, lalu `page.tsx` baru (server component) mengekspor metadata dan merender komponen client tersebut. Halaman detail berita dan campaign mengambil data di server lewat fungsi query bersama (`lib/queries/*`, juga dipakai API route) lalu mengoper data itu sebagai `initial` ke komponen client, sehingga kontennya ada di HTML.

**Tech Stack:** Next.js Metadata API (`metadata`, `generateMetadata`, `sitemap.ts`, `robots.ts`, `manifest.ts`), `next/og` `ImageResponse`, Drizzle ORM, node:test.

**Penyimpangan saat implementasi:** `lib/auth-client.tsx` (`AuthProvider`) sebelumnya mengembalikan `null` sampai mount sehingga seluruh isi `<body>` tidak di-SSR. Gate `mounted` dihapus agar konten server (termasuk judul berita/campaign dan JSON-LD) ada di HTML awal. Placeholder hotline juga diganti di `lib/db/lib.ts` (file lama tak terpakai) agar grep bersih.

**Spec:** Tidak ada dokumen spec terpisah. Keputusan final ada di bagian **Keputusan** di bawah (hasil diskusi dengan pemilik proyek, 2026-12-15). Latar belakang: `docs/superpowers/specs/2026-07-13-seo-optimization-design.md` (spec lama — **hanya referensi**, sebagian keputusannya sudah tidak berlaku).

---

## Latar belakang (kondisi staging per 2026-12-15)

- Metadata hanya `title` + `description` global di `app/layout.tsx`. Tidak ada `metadataBase`, canonical, Open Graph, Twitter Card. Hanya `app/(site)/games/page.tsx` yang punya metadata sendiri.
- 14 dari 15 halaman publik `"use client"`; data diambil lewat `useEffect`. Scraper WhatsApp/Facebook tidak menjalankan JavaScript, jadi tautan berita/campaign yang dibagikan tidak menampilkan judul/gambarnya.
- Header (`components/layout-header.tsx`) dan footer (`components/layout-footer.tsx`) bernavigasi dengan `<button onClick={() => onNav(id)}>` lewat `AppShell` (`components/app-shell.tsx`) — tidak bisa dirayap.
- Halaman tanpa `<h1>`: beranda, berita, campaign, donasi, donatur-tetap, galeri, games, jadwal-sholat, kegiatan, kontak, tentang (judul halamannya `<h2>`).
- Tidak ada `sitemap`, `robots`, `manifest`, gambar OG, JSON-LD, RSS. Sudah ada `app/icon.png` (512×512) dan `app/apple-icon.png` (180×180).
- `app/page.tsx` melakukan `redirect("/beranda")` (307, sementara).
- Hotline di seed dan fallback masih placeholder `+62 812-3456-7890`.
- Ada branch lama `origin/feat/seo-optimization` (Juli 2026, belum di-merge, bentrok di 13 file). **Jangan di-merge.** Boleh dibaca sebagai referensi.

## Keputusan (final — jangan diubah)

| # | Keputusan |
|---|---|
| K1 | Domain produksi **`https://masjid-alkahfi.id`**, ditulis sebagai konstanta di kode (bukan env). Tidak ada domain staging, jadi tidak perlu mode `noindex` khusus staging. |
| K2 | Implementasi baru di atas `staging`. Berkas baru dari branch lama boleh dijadikan inspirasi, tetapi tulis ulang sesuai plan ini. |
| K3 | Semua tahap dikerjakan: fondasi, halaman detail, struktur (JSON-LD masjid, navigasi, heading, alt), RSS + `llms.txt`. |
| K4 | Telepon resmi **`+62 851-5862-2343`**, email **`alkahfi.cikoneng@gmail.com`**. Tidak ada akun media sosial → `sameAs` tidak dipakai; ikon sosial di footer tetap dekorasi. |
| K5 | Crawler AI (**GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot**) **diizinkan**. |
| K6 | Belum ada ID GA4 maupun kode verifikasi Search Console → **tidak ada kode analytics/verifikasi**. Search Console diverifikasi lewat DNS (panduan di README, Task 12). |
| K7 | `/` dialihkan **permanen** ke `/beranda` (canonical beranda = `/beranda`). |
| K8 | `/admin`, `/api`, `/tv` tidak boleh diindeks. |
| K9 | Gambar OG default dibuat oleh route `app/og.png/route.tsx` (bukan konvensi berkas `opengraph-image`, agar tidak bertabrakan dengan `openGraph.images` per halaman). |
| K10 | Tidak ada JSON-LD `Event` untuk kegiatan dan tidak ada FAQ (kolom waktu kegiatan bukan format ISO; konten FAQ belum ada). |

## Global Constraints

- `SITE_URL = "https://masjid-alkahfi.id"`, `SITE_NAME = "Masjid Al-Kahfi Cikoneng"`, locale Open Graph `id_ID`, warna tema `#064e3b`.
- Title template: `%s | Masjid Al-Kahfi Cikoneng`; title default: `Masjid Al-Kahfi Cikoneng — Bojongsoang, Kab. Bandung`.
- **Build tidak boleh menyentuh database.** `Dockerfile` menjalankan `npm run build` tanpa DB yang bisa dijangkau. Setiap file yang query DB (`sitemap.ts`, `feed.xml/route.ts`, `berita/[slug]/page.tsx`, `campaign/[slug]/page.tsx`) wajib `export const dynamic = "force-dynamic";`. **Dilarang `generateStaticParams`.**
- **Jangan jalankan `npm run build` saat `npm run dev` sedang hidup** (keduanya memakai folder `.next`; dev server akan rusak dan halaman jadi 404). Matikan dev server dulu.
- Tidak ada dependency baru. Tidak ada perubahan skema DB.
- Semua teks yang tampil/terindeks berbahasa Indonesia, persis seperti di plan ini.
- Perilaku yang sudah ada **tidak boleh berubah**: skeleton loader, GPS + nama wilayah di beranda, fallback berita/campaign, lightbox, hitung mundur.
- Test: `npm test` (otomatis memakai database `*_test`; jangan arahkan test ke DB dev). `npm run lint` saat ini rusak karena masalah lingkungan (`@rushstack/eslint-patch`) — abaikan.
- Commit kecil per task ke branch `feat/seo`. Jangan commit ke `staging`/`main`.

## Review Focus

1. **Slug yang tidak ada di DB** (berita fallback seperti `penyaluran-sembako-rutin-bulanan-janda-lansia-dhuafa`, atau campaign `draft` yang dipratinjau admin): server **tidak boleh** mengembalikan 404 — kirim `initial = null`, komponen client tetap mengambil data/fallback seperti sekarang, metadata generik + `noindex`. Test: Task 8 & 9.
2. **URL gambar relatif atau rusak** (`/uploads/x.webp`, nilai lama `"i"`): `og:image` dan JSON-LD harus memakai URL absolut; nilai tidak valid diganti gambar OG default. Test: Task 1 & 2.
3. **Teks dari DB berisi `</script>`** di JSON-LD: harus di-escape agar tidak memecah tag script. Test: Task 2.
4. **Build tanpa database**: `DATABASE_URL` mengarah ke host tak terjangkau, `npm run build` tetap sukses. Verifikasi: Task 12.
5. **Karakter khusus XML** (`&`, `<`, `>`) di judul berita pada RSS harus di-escape. Test: Task 6.

---

## Peta file

| Aksi | File | Tanggung jawab |
|---|---|---|
| Create | `lib/seo/site.ts` | Konstanta situs + `absoluteUrl` |
| Create | `lib/seo/metadata.ts` | `buildMetadata` |
| Create | `lib/seo/jsonld.ts` | `serializeJsonLd`, `mosqueJsonLd`, `newsArticleJsonLd`, `breadcrumbJsonLd` |
| Create | `lib/seo/rss.ts` | `buildRssXml` |
| Create | `components/json-ld.tsx` | `<JsonLd data>` |
| Create | `lib/queries/berita.ts` | `getBeritaDetail`, `getBeritaSitemapEntries`, `getLatestBeritaForFeed` |
| Create | `lib/queries/campaign.ts` | `getCampaignProgress`, `withPersentase`, `getCampaignDetail`, `getCampaignSitemapEntries` |
| Create | `app/og.png/route.tsx` | Gambar OG default 1200×630 |
| Create | `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts`, `app/feed.xml/route.ts` | Berkas SEO |
| Create | `app/tv/layout.tsx` | `noindex` untuk `/tv` |
| Create | `public/llms.txt` | Ringkasan situs untuk crawler AI |
| Create | `app/(site)/<rute>/<rute>-client.tsx` (13 berkas) | Isi lama `page.tsx` yang `"use client"` |
| Modify | `app/(site)/<rute>/page.tsx` (15 berkas) | Server component: metadata + render client |
| Modify | `app/layout.tsx`, `app/admin/layout.tsx`, `app/(site)/layout.tsx` | Metadata root, `noindex` admin, JSON-LD masjid |
| Modify | `next.config.ts`; Delete `app/page.tsx` | Redirect permanen `/` → `/beranda` |
| Modify | `app/api/berita/[id]/route.ts`, `app/api/campaign/route.ts` | Memakai `lib/queries/*` |
| Modify | `components/layout-header.tsx`, `components/layout-footer.tsx`, `components/app-shell.tsx` | Navigasi `<Link>` + aria |
| Modify | `lib/db/seed.ts`, `app/(site)/beranda/…`, `app/(site)/kontak/…` | Hotline resmi |
| Modify | `README.md` | Bagian SEO + panduan Search Console |
| Test | `test/lib/seo/*.test.ts`, `test/api/seo-*.test.ts` | Lihat tiap task |

---

### Task 0: Persiapan branch

- [ ] **Step 1:** `git checkout staging && git pull origin staging && git checkout -b feat/seo`
- [ ] **Step 2:** `npm test` → semua lulus (baseline). Catat jumlah test.

---

### Task 1: Konfigurasi situs + `buildMetadata`

**Files:**
- Create: `lib/seo/site.ts`, `lib/seo/metadata.ts`
- Test: `test/lib/seo/metadata.test.ts`

**Interfaces:**
- Produces (`lib/seo/site.ts`):
  - `export const SITE_URL = "https://masjid-alkahfi.id";`
  - `export const SITE_NAME = "Masjid Al-Kahfi Cikoneng";`
  - `export const SITE_TITLE_DEFAULT = "Masjid Al-Kahfi Cikoneng — Bojongsoang, Kab. Bandung";`
  - `export const SITE_DESCRIPTION = "Situs resmi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung: jadwal sholat, kajian rutin, berita kegiatan, galeri, serta informasi infaq, zakat, dan wakaf.";`
  - `export const DEFAULT_OG_IMAGE = "/og.png";`
  - `export const THEME_COLOR = "#064e3b";`
  - `export const KONTAK_RESMI = { telepon: "+62 851-5862-2343", email: "alkahfi.cikoneng@gmail.com" } as const;`
  - `export function absoluteUrl(pathOrUrl: string): string` — `http(s)://…` dikembalikan apa adanya; selain itu `SITE_URL` + path (tambahkan `/` di depan bila belum ada).
- Produces (`lib/seo/metadata.ts`):
  ```ts
  export type BuildMetadataInput = {
    title: string;
    description: string;
    path: string;                 // diawali "/", mis. "/berita/judul"
    image?: string | null;        // relatif/absolut; tidak valid → DEFAULT_OG_IMAGE
    type?: "website" | "article"; // default "website"
    publishedTime?: string;       // ISO, hanya untuk article
    modifiedTime?: string;        // ISO, hanya untuk article
    titleAbsolute?: boolean;      // true → tanpa template (khusus beranda)
    noIndex?: boolean;
  };
  export function buildMetadata(input: BuildMetadataInput): Metadata;
  export function ringkas(teks: string, maks?: number): string; // default maks = 160
  ```
  `ringkas`: ganti setiap tag HTML (`/<[^>]*>/g`) dengan spasi; ubah entitas `&nbsp;`→spasi, `&amp;`→`&`, `&lt;`→`<`, `&gt;`→`>`, `&quot;`→`"`, `&#39;`→`'`; rapatkan spasi berurutan dan trim; bila panjang > `maks`, potong ke `maks - 1` karakter, mundur ke spasi terakhir, lalu tambahkan `…` (hasil ≤ `maks`).

  Isi `buildMetadata`: `title` (`{ absolute: title }` bila `titleAbsolute`), `description`, `alternates = { canonical: absoluteUrl(path), types: { "application/rss+xml": absoluteUrl("/feed.xml") } }` (RSS ditaruh di sini karena `alternates` halaman menimpa milik root layout), `openGraph` (`type`, `url`, `siteName: SITE_NAME`, `locale: "id_ID"`, `title` = `titleAbsolute ? title : \`${title} | ${SITE_NAME}\``, `description`, `images: [{ url: absoluteUrl(gambar) }]`, plus `publishedTime`/`modifiedTime` bila article), `twitter` (`card: "summary_large_image"`, `title` sama dengan OG, `description`, `images: [absoluteUrl(gambar)]`), `robots: { index: false, follow: false }` hanya bila `noIndex`. Gambar valid diperiksa dengan `isUrlGambar` dari `@/lib/url-gambar`.

- [ ] **Step 1: Tulis test gagal** — `test/lib/seo/metadata.test.ts`:

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { absoluteUrl, SITE_URL } from '../../../lib/seo/site';
import { buildMetadata, ringkas } from '../../../lib/seo/metadata';

test('absoluteUrl: path relatif jadi absolut, URL absolut tetap', () => {
  assert.equal(absoluteUrl('/berita/a'), 'https://masjid-alkahfi.id/berita/a');
  assert.equal(absoluteUrl('uploads/a.webp'), 'https://masjid-alkahfi.id/uploads/a.webp');
  assert.equal(absoluteUrl('https://images.unsplash.com/x.jpg'), 'https://images.unsplash.com/x.jpg');
  assert.equal(SITE_URL, 'https://masjid-alkahfi.id');
});

test('buildMetadata: canonical, OG, twitter dari path', () => {
  const m: any = buildMetadata({ title: 'Kegiatan & Kajian Rutin', description: 'Deskripsi', path: '/kegiatan' });
  assert.equal(m.title, 'Kegiatan & Kajian Rutin');
  assert.equal(m.alternates.canonical, 'https://masjid-alkahfi.id/kegiatan');
  assert.equal(m.alternates.types['application/rss+xml'], 'https://masjid-alkahfi.id/feed.xml');
  assert.equal(m.openGraph.url, 'https://masjid-alkahfi.id/kegiatan');
  assert.equal(m.openGraph.title, 'Kegiatan & Kajian Rutin | Masjid Al-Kahfi Cikoneng');
  assert.equal(m.openGraph.locale, 'id_ID');
  assert.equal(m.openGraph.images[0].url, 'https://masjid-alkahfi.id/og.png');
  assert.equal(m.twitter.card, 'summary_large_image');
  assert.equal(m.robots, undefined);
});

test('buildMetadata: gambar relatif jadi absolut, gambar rusak jadi default', () => {
  const a: any = buildMetadata({ title: 't', description: 'd', path: '/x', image: '/uploads/a.webp' });
  assert.equal(a.openGraph.images[0].url, 'https://masjid-alkahfi.id/uploads/a.webp');
  const b: any = buildMetadata({ title: 't', description: 'd', path: '/x', image: 'i' });
  assert.equal(b.openGraph.images[0].url, 'https://masjid-alkahfi.id/og.png');
});

test('buildMetadata: article, titleAbsolute, noIndex', () => {
  const m: any = buildMetadata({
    title: 'Judul', description: 'd', path: '/berita/judul', type: 'article',
    publishedTime: '2026-12-01T03:00:00.000Z', modifiedTime: '2026-12-02T03:00:00.000Z',
  });
  assert.equal(m.openGraph.type, 'article');
  assert.equal(m.openGraph.publishedTime, '2026-12-01T03:00:00.000Z');
  const h: any = buildMetadata({ title: 'Beranda Utama', description: 'd', path: '/beranda', titleAbsolute: true });
  assert.deepEqual(h.title, { absolute: 'Beranda Utama' });
  assert.equal(h.openGraph.title, 'Beranda Utama');
  const n: any = buildMetadata({ title: 't', description: 'd', path: '/x', noIndex: true });
  assert.deepEqual(n.robots, { index: false, follow: false });
});

test('ringkas: buang tag HTML dan entitas, rapikan spasi, potong di batas kata', () => {
  assert.equal(ringkas('<p>Halo&nbsp;  <b>jamaah</b></p>\n<p>Al-Kahfi &amp; warga</p>'), 'Halo jamaah Al-Kahfi & warga');
  const r = ringkas('kata '.repeat(100), 20);
  assert.ok(r.length <= 20, r);
  assert.ok(r.endsWith('…'));
  assert.equal(ringkas('pendek', 20), 'pendek');
});
```

- [ ] **Step 2:** `npx tsx --test --import ./test/helpers/register-mocks.ts test/lib/seo/metadata.test.ts` → FAIL (`Cannot find module`).
- [ ] **Step 3:** Buat `lib/seo/site.ts` dan `lib/seo/metadata.ts` sesuai Interfaces.
- [ ] **Step 4:** Jalankan perintah Step 2 → semua PASS.
- [ ] **Step 5:** `git add lib/seo test/lib/seo && git commit -m "feat(seo): konfigurasi situs dan buildMetadata"`

---

### Task 2: JSON-LD + data masjid + hotline resmi

**Files:**
- Create: `lib/seo/jsonld.ts`, `components/json-ld.tsx`
- Modify: `app/(site)/layout.tsx`, `lib/db/seed.ts` (baris `hotline`), `app/(site)/beranda/page.tsx` (`FALLBACK_KONTAK.hotline` ±baris 217), `app/(site)/kontak/page.tsx` (`FALLBACK_KONTAK.hotline` baris 9)
- Test: `test/lib/seo/jsonld.test.ts`

**Interfaces:**
- Consumes: `SITE_URL`, `SITE_NAME`, `KONTAK_RESMI`, `absoluteUrl`, `DEFAULT_OG_IMAGE` (Task 1); `MASJID_COORDS` dari `@/lib/prayer-times`.
- Produces (`lib/seo/jsonld.ts`):
  - `export function serializeJsonLd(data: object): string` — `JSON.stringify(data)` lalu ganti setiap `<` dengan `\u003c`.
  - `export function mosqueJsonLd(): Record<string, unknown>`
  - `export function newsArticleJsonLd(b: { title: string; desc: string; img: string; slug: string; author: string; createdAt: string; updatedAt: string }): Record<string, unknown>`
  - `export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown>`
- Produces (`components/json-ld.tsx`): `export function JsonLd({ data }: { data: object })` → `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />`.

Isi `mosqueJsonLd()` (salin persis):

```ts
{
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
  geo: { "@type": "GeoCoordinates", latitude: MASJID_COORDS.lat, longitude: MASJID_COORDS.lng },
}
```

`newsArticleJsonLd`: `@type: "NewsArticle"`, `headline: title`, `description: desc`, `image: [absoluteUrl(img)]` (bila `isUrlGambar(img)` salah, pakai `absoluteUrl(DEFAULT_OG_IMAGE)`), `datePublished: createdAt`, `dateModified: updatedAt`, `author: { "@type": "Person", name: author }`, `publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") } }`, `mainEntityOfPage: absoluteUrl(\`/berita/${slug}\`)`.

`breadcrumbJsonLd`: `@type: "BreadcrumbList"`, `itemListElement[i] = { "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path) }`.

- [ ] **Step 1: Tulis test gagal** — `test/lib/seo/jsonld.test.ts`:

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serializeJsonLd, mosqueJsonLd, newsArticleJsonLd, breadcrumbJsonLd } from '../../../lib/seo/jsonld';

test('serializeJsonLd meng-escape "<" agar </script> tidak memecah tag', () => {
  const s = serializeJsonLd({ judul: '</script><script>alert(1)</script>' });
  assert.ok(!s.includes('</script'));
  assert.ok(s.includes('\\u003c/script'));
  assert.deepEqual(JSON.parse(s), { judul: '</script><script>alert(1)</script>' });
});

test('mosqueJsonLd memuat kontak resmi dan koordinat', () => {
  const m: any = mosqueJsonLd();
  assert.equal(m['@type'], 'Mosque');
  assert.equal(m.telephone, '+62 851-5862-2343');
  assert.equal(m.email, 'alkahfi.cikoneng@gmail.com');
  assert.equal(m.address.postalCode, '40288');
  assert.equal(m.geo.latitude, -6.9856);
  assert.equal(m.geo.longitude, 107.6589);
  assert.equal(m.sameAs, undefined);
});

test('newsArticleJsonLd: gambar absolut, tanggal ISO, URL artikel', () => {
  const a: any = newsArticleJsonLd({
    title: 'Judul', desc: 'Ringkas', img: '/uploads/a.webp', slug: 'judul', author: 'Admin Sosial',
    createdAt: '2026-12-01T03:00:00.000Z', updatedAt: '2026-12-02T03:00:00.000Z',
  });
  assert.equal(a['@type'], 'NewsArticle');
  assert.deepEqual(a.image, ['https://masjid-alkahfi.id/uploads/a.webp']);
  assert.equal(a.datePublished, '2026-12-01T03:00:00.000Z');
  assert.equal(a.dateModified, '2026-12-02T03:00:00.000Z');
  assert.equal(a.author.name, 'Admin Sosial');
  assert.equal(a.mainEntityOfPage, 'https://masjid-alkahfi.id/berita/judul');
  const rusak: any = newsArticleJsonLd({ title: 't', desc: 'd', img: 'i', slug: 's', author: 'a', createdAt: 'x', updatedAt: 'y' });
  assert.deepEqual(rusak.image, ['https://masjid-alkahfi.id/og.png']);
});

test('breadcrumbJsonLd: posisi berurutan dan URL absolut', () => {
  const b: any = breadcrumbJsonLd([
    { name: 'Beranda', path: '/beranda' },
    { name: 'Berita', path: '/berita' },
    { name: 'Judul', path: '/berita/judul' },
  ]);
  assert.equal(b['@type'], 'BreadcrumbList');
  assert.equal(b.itemListElement.length, 3);
  assert.deepEqual(b.itemListElement[2], { '@type': 'ListItem', position: 3, name: 'Judul', item: 'https://masjid-alkahfi.id/berita/judul' });
});
```

- [ ] **Step 2:** Jalankan test file → FAIL.
- [ ] **Step 3:** Buat `lib/seo/jsonld.ts` dan `components/json-ld.tsx`.
- [ ] **Step 4:** Di `app/(site)/layout.tsx`, render `<JsonLd data={mosqueJsonLd()} />` tepat sebelum `<AppShell>` (bungkus keduanya dengan fragment `<>…</>`).
- [ ] **Step 5:** Ganti `"+62 812-3456-7890"` → `"+62 851-5862-2343"` di `lib/db/seed.ts` (baris `hotline`), `FALLBACK_KONTAK` di `app/(site)/beranda/page.tsx` dan `app/(site)/kontak/page.tsx`. Cek: `grep -rn "812-3456-7890" app lib` → kosong.
- [ ] **Step 6:** Jalankan test file → PASS; `npm test` → semua PASS.
- [ ] **Step 7:** Commit `feat(seo): JSON-LD masjid dan hotline resmi`.

> Catatan untuk pemilik: nilai hotline di database dev/produksi dikelola admin di `/admin/kontak-donasi` — perbarui di sana juga (plan ini tidak mengubah data DB).

---

### Task 3: Metadata root, gambar OG, manifest, redirect, noindex admin & TV

**Files:**
- Modify: `app/layout.tsx`, `app/admin/layout.tsx`, `next.config.ts`
- Delete: `app/page.tsx`
- Create: `app/og.png/route.tsx`, `app/manifest.ts`, `app/tv/layout.tsx`

**Interfaces:**
- Consumes: konstanta Task 1.

- [ ] **Step 1: `app/layout.tsx`** — ganti `metadata` dengan:
  `metadataBase: new URL(SITE_URL)`, `title: { default: SITE_TITLE_DEFAULT, template: \`%s | ${SITE_NAME}\` }`, `description: SITE_DESCRIPTION`, `applicationName: SITE_NAME`, `openGraph: { type: "website", siteName: SITE_NAME, locale: "id_ID", images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }] }`, `twitter: { card: "summary_large_image" }`. Tambah `export const viewport: Viewport = { themeColor: THEME_COLOR };` (`import type { Metadata, Viewport } from "next"`).
- [ ] **Step 2: `app/admin/layout.tsx`** — tambah `robots: { index: false, follow: false }` ke `metadata` yang sudah ada.
- [ ] **Step 3: `app/tv/layout.tsx`** (server component, tanpa `"use client"`): `export const metadata: Metadata = { title: "Mode TV", robots: { index: false, follow: false } };` dan `export default function TvLayout({ children }: { children: React.ReactNode }) { return children; }`.
- [ ] **Step 4: Redirect permanen** — hapus `app/page.tsx`; di `next.config.ts` tambahkan properti `async redirects() { return [{ source: "/", destination: "/beranda", permanent: true }]; }`.
- [ ] **Step 5: `app/manifest.ts`** — `export default function manifest(): MetadataRoute.Manifest` dengan `name: SITE_NAME`, `short_name: "Al-Kahfi"`, `description: SITE_DESCRIPTION`, `start_url: "/beranda"`, `display: "standalone"`, `background_color: "#ffffff"`, `theme_color: THEME_COLOR`, `icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }, { src: "/apple-icon.png", sizes: "180x180", type: "image/png" }]`.
- [ ] **Step 6: `app/og.png/route.tsx`** — gambar 1200×630 statis (dibuat saat build, tanpa DB). Salin tata letak ini (Satori: setiap `div` dengan lebih dari satu anak wajib `display: "flex"`):

```tsx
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
```

- [ ] **Step 7: Verifikasi manual** (dev server: `npm run dev`):
  - `curl -sI http://localhost:3000/ | head -3` → status `308`, `location: /beranda`.
  - `curl -s -o /tmp/og.png -w "%{http_code} %{content_type}\n" http://localhost:3000/og.png` → `200 image/png`; buka `/tmp/og.png`, teks dan logo terbaca.
  - `curl -s http://localhost:3000/manifest.webmanifest` → JSON berisi `"start_url":"/beranda"`.
  - `curl -s http://localhost:3000/tv | grep -o '<meta name="robots"[^>]*>'` → memuat `noindex`.
  - `curl -s http://localhost:3000/beranda | grep -o '<script type="application/ld+json">[^<]*'` → JSON-LD Mosque muncul.
- [ ] **Step 8:** `npm test` → PASS. Commit `feat(seo): metadata root, gambar OG, manifest, redirect permanen, noindex admin/TV`.

---

### Task 4: `robots.txt`

**Files:** Create `app/robots.ts`; Test `test/lib/seo/robots.test.ts`

**Interfaces:** Produces `export default function robots(): MetadataRoute.Robots` — dua grup aturan:
`{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/tv"] }` dan `{ userAgent: ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"], allow: "/", disallow: ["/admin", "/api", "/tv"] }` (grup robots.txt tidak digabung, jadi disallow wajib diulang), `sitemap: \`${SITE_URL}/sitemap.xml\``, `host: SITE_URL`.

- [ ] **Step 1: Test gagal:**

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import robots from '../../../app/robots';

test('robots: blokir /admin /api /tv, izinkan crawler AI, tunjuk sitemap', () => {
  const r: any = robots();
  const umum = r.rules.find((g: any) => g.userAgent === '*');
  assert.deepEqual(umum.disallow, ['/admin', '/api', '/tv']);
  const ai = r.rules.find((g: any) => Array.isArray(g.userAgent));
  for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']) assert.ok(ai.userAgent.includes(bot), bot);
  assert.equal(ai.allow, '/');
  assert.deepEqual(ai.disallow, ['/admin', '/api', '/tv']);
  assert.equal(r.sitemap, 'https://masjid-alkahfi.id/sitemap.xml');
});
```

- [ ] **Step 2:** Jalankan → FAIL. **Step 3:** Buat `app/robots.ts`. **Step 4:** Jalankan → PASS; `curl -s http://localhost:3000/robots.txt` menampilkan kedua grup.
- [ ] **Step 5:** Commit `feat(seo): robots.txt`.

---

### Task 5: Query bersama + `sitemap.xml`

**Files:**
- Create: `lib/queries/berita.ts`, `lib/queries/campaign.ts`, `app/sitemap.ts`
- Modify: `app/api/berita/[id]/route.ts`, `app/api/campaign/route.ts`
- Test: `test/api/seo-sitemap.test.ts`

**Interfaces:**
- Produces (`lib/queries/berita.ts`):
  - `export const getBeritaDetail = cache(async (idOrSlug: string) => …)` (`cache` dari `react`) → objek **persis sama** dengan JSON yang sekarang dikembalikan `GET /api/berita/[id]` (baris berita + nama pelaku dari `withActorNames` + `slug` terisi), atau `null`. Pindahkan fungsi `resolveBerita` dari `app/api/berita/[id]/route.ts` ke sini; route `GET` memanggil `getBeritaDetail` dan membalas 404 bila `null`.
  - `export async function getBeritaSitemapEntries(): Promise<{ slug: string; updatedAt: Date }[]>` — hanya baris dengan `slug` tidak null.
- Produces (`lib/queries/campaign.ts`):
  - Pindahkan `getCampaignProgress(campaignId: number)` dan `withPersentase(target: number, terkumpul: number)` serta konstanta `PUBLIK_STATUS` dari `app/api/campaign/route.ts`; route meng-import dari sini.
  - `export const getCampaignDetail = cache(async (slug: string, isAdmin: boolean) => …)` (argumen primitif agar `cache` bisa memakai ulang hasil antara `generateMetadata` dan halaman) → objek **persis sama** dengan JSON cabang `?slug=` di `GET /api/campaign` (`{ campaign, progres, updates, donatur }`), atau `null` bila tidak ditemukan / status tidak publik dan bukan admin. Route cabang slug memanggil fungsi ini.
  - `export async function getCampaignSitemapEntries(): Promise<{ slug: string; updatedAt: Date }[]>` — status ∈ `PUBLIK_STATUS` dan `slug` tidak null.
- Produces (`app/sitemap.ts`): `export const dynamic = "force-dynamic";` + `export default async function sitemap(): Promise<MetadataRoute.Sitemap>` berisi rute statis (tabel di bawah, `lastModified: new Date()`) + `/berita/{slug}` (`changeFrequency: "monthly"`, `priority: 0.6`, `lastModified: updatedAt`) + `/campaign/{slug}` (`"weekly"`, `0.7`).

| Path | changeFrequency | priority |
|---|---|---|
| `/beranda` | daily | 1.0 |
| `/jadwal-sholat` | daily | 0.9 |
| `/berita` | daily | 0.9 |
| `/kegiatan` | weekly | 0.8 |
| `/campaign` | weekly | 0.8 |
| `/donasi` | monthly | 0.8 |
| `/tentang` | monthly | 0.7 |
| `/galeri` | weekly | 0.7 |
| `/kontak` | monthly | 0.7 |
| `/donatur-tetap` | monthly | 0.6 |
| `/tabungan-qurban` | monthly | 0.6 |
| `/alquran` | monthly | 0.6 |
| `/games` | monthly | 0.3 |

- [ ] **Step 1: Test gagal** — `test/api/seo-sitemap.test.ts`:

```ts
import assert from 'node:assert/strict';
import { test, after, beforeEach } from 'node:test';
import { reset, closeDb, berita, db } from '../helpers/db';
import { campaign, campaignDonasi, campaignUpdate } from '../../lib/db/schema';
import sitemap from '../../app/sitemap';
import { getBeritaDetail } from '../../lib/queries/berita';
import { getCampaignDetail } from '../../lib/queries/campaign';

after(closeDb);
beforeEach(async () => {
  await reset(campaignUpdate, campaignDonasi, campaign, berita);
  const b = { tag: 'Sosial', author: 'Admin', date: '1 Desember 2026', img: '/uploads/a.webp', desc: 'Ringkas' };
  await db.insert(berita).values({ ...b, title: 'Kabar Baik', slug: 'kabar-baik' });
  await db.insert(berita).values({ ...b, title: 'Tanpa Slug', slug: null });
  const c = { kategori: 'sedekah' as const, deskripsiSingkat: 'Bantu', img: '/uploads/c.webp', targetNominal: 1_000_000 };
  await db.insert(campaign).values({ ...c, judul: 'Renovasi', slug: 'renovasi', status: 'aktif' });
  await db.insert(campaign).values({ ...c, judul: 'Rahasia', slug: 'rahasia', status: 'draft' });
});

test('sitemap: rute statis, berita ber-slug, campaign publik saja', async () => {
  const urls = (await sitemap()).map((e) => e.url);
  assert.ok(urls.includes('https://masjid-alkahfi.id/beranda'));
  assert.ok(urls.includes('https://masjid-alkahfi.id/berita/kabar-baik'));
  assert.equal(urls.filter((u) => u.startsWith('https://masjid-alkahfi.id/berita/')).length, 1);
  assert.ok(urls.includes('https://masjid-alkahfi.id/campaign/renovasi'));
  assert.ok(!urls.includes('https://masjid-alkahfi.id/campaign/rahasia'));
  assert.ok(!urls.some((u) => u.includes('/admin') || u.includes('/tv')));
});

test('getBeritaDetail: slug ada → objek dengan slug, tidak ada → null', async () => {
  const d: any = await getBeritaDetail('kabar-baik');
  assert.equal(d.slug, 'kabar-baik');
  assert.equal(d.title, 'Kabar Baik');
  assert.equal(await getBeritaDetail('penyaluran-sembako-rutin-bulanan-janda-lansia-dhuafa'), null);
});

test('getCampaignDetail: publik vs draft vs admin', async () => {
  const pub: any = await getCampaignDetail('renovasi', false);
  assert.equal(pub.campaign.judul, 'Renovasi');
  assert.equal(pub.progres.persentase, 0);
  assert.equal(await getCampaignDetail('rahasia', false), null);
  assert.ok(await getCampaignDetail('rahasia', true));
  assert.equal(await getCampaignDetail('tidak-ada', true), null);
});
```

- [ ] **Step 2:** `npm test` → test baru FAIL.
- [ ] **Step 3:** Buat `lib/queries/berita.ts` dan `lib/queries/campaign.ts`; ubah kedua API route agar memakainya (tanpa mengubah bentuk respons).
- [ ] **Step 4:** Buat `app/sitemap.ts`.
- [ ] **Step 5:** `npm test` → **semua** PASS (termasuk `test/api/berita.test.ts` yang sudah ada — bukti refactor route tidak mengubah perilaku). `curl -s http://localhost:3000/sitemap.xml | head -20` → XML berisi `<loc>https://masjid-alkahfi.id/beranda</loc>`.
- [ ] **Step 6:** Commit `feat(seo): query bersama berita/campaign dan sitemap.xml`.

---

### Task 6: RSS + `llms.txt`

**Files:** Create `lib/seo/rss.ts`, `app/feed.xml/route.ts`, `public/llms.txt`; Modify `lib/queries/berita.ts`; Test `test/lib/seo/rss.test.ts`

**Interfaces:**
- Produces (`lib/seo/rss.ts`): `export type RssItem = { title: string; slug: string; desc: string; createdAt: Date };` dan `export function buildRssXml(items: RssItem[]): string` — RSS 2.0; `<channel>` berisi `title` = `SITE_NAME`, `link` = `absoluteUrl("/berita")`, `description` = `SITE_DESCRIPTION`, `language` = `id`; tiap `<item>`: `title`, `link` + `guid` = `absoluteUrl(\`/berita/${slug}\`)`, `pubDate` = `createdAt.toUTCString()`, `description` = `ringkas(desc, 300)` (dari Task 1; `desc` berisi HTML editor). Semua teks di-escape (`&`→`&amp;`, `<`→`&lt;`, `>`→`&gt;`, `"`→`&quot;`, `'`→`&apos;`).
- Produces (`lib/queries/berita.ts`): `export async function getLatestBeritaForFeed(limit: number): Promise<RssItem[]>` — urut `createdAt` desc; `slug` = `row.slug ?? generateSlug(row.title, row.id)` (`generateSlug` dari `@/lib/slug`; rute detail mendukung bentuk lama `judul-id`).
- Produces (`app/feed.xml/route.ts`): `export const dynamic = "force-dynamic";` + `GET` → `new Response(buildRssXml(await getLatestBeritaForFeed(20)), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })`.

- [ ] **Step 1: Test gagal:**

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRssXml } from '../../../lib/seo/rss';

test('buildRssXml: escape XML, link absolut, pubDate RFC 822', () => {
  const xml = buildRssXml([{ title: 'Kajian & Silaturahmi <Akbar>', slug: 'kajian', desc: 'Ringkas "isi"', createdAt: new Date('2026-12-01T00:00:00Z') }]);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('<title>Kajian &amp; Silaturahmi &lt;Akbar&gt;</title>'));
  assert.ok(xml.includes('<link>https://masjid-alkahfi.id/berita/kajian</link>'));
  assert.ok(xml.includes('<pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>'));
  assert.ok(xml.includes('Ringkas &quot;isi&quot;'));
  assert.ok(!xml.includes('<Akbar>'));
});

test('buildRssXml: tanpa item tetap XML valid dengan channel', () => {
  const xml = buildRssXml([]);
  assert.ok(xml.includes('<channel>') && xml.includes('</channel>'));
  assert.ok(!xml.includes('<item>'));
});
```

- [ ] **Step 2:** Jalankan → FAIL. **Step 3:** Implementasi `rss.ts`, `getLatestBeritaForFeed`, route feed. **Step 4:** Jalankan → PASS; `curl -s http://localhost:3000/feed.xml | head -5`.
- [ ] **Step 5:** Pastikan tautan RSS muncul: `curl -s http://localhost:3000/berita | grep -o '<link rel="alternate" type="application/rss+xml"[^>]*>'` (berasal dari `buildMetadata`, Task 1 — setelah Task 7 selesai).
- [ ] **Step 6:** Buat `public/llms.txt` (salin persis):

```text
# Masjid Al-Kahfi Cikoneng

> Situs resmi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung, Jawa Barat. Berisi jadwal sholat (metode Kemenag RI), kajian dan kegiatan rutin, berita DKM, galeri, program galang dana, donatur tetap, tabungan qurban, dan informasi infaq/zakat.

- Alamat: Jl. Cikoneng No.15, Cikoneng, Bojongsoang, Kab. Bandung, Jawa Barat 40288
- Telepon/WhatsApp: +62 851-5862-2343
- Email: alkahfi.cikoneng@gmail.com
- Koordinat: -6.9856, 107.6589

## Halaman utama
- [Beranda](https://masjid-alkahfi.id/beranda)
- [Jadwal Sholat](https://masjid-alkahfi.id/jadwal-sholat): jadwal harian, sebulan, dan imsakiyah Ramadhan untuk lokasi masjid
- [Kegiatan & Kajian](https://masjid-alkahfi.id/kegiatan)
- [Berita](https://masjid-alkahfi.id/berita) — juga tersedia sebagai [RSS](https://masjid-alkahfi.id/feed.xml)
- [Galang Dana](https://masjid-alkahfi.id/campaign)
- [Infaq, Sedekah & Zakat](https://masjid-alkahfi.id/donasi)
- [Tentang Masjid](https://masjid-alkahfi.id/tentang)
- [Kontak & Lokasi](https://masjid-alkahfi.id/kontak)

## Lainnya
- [Sitemap](https://masjid-alkahfi.id/sitemap.xml)
```

- [ ] **Step 7:** Commit `feat(seo): RSS berita dan llms.txt`.

---

### Task 7: Metadata per halaman statis (pisah server/client)

**Files:** untuk tiap baris tabel: `git mv app/(site)/<rute>/page.tsx app/(site)/<rute>/<rute>-client.tsx`, lalu buat `page.tsx` baru. `games` sudah server component → cukup ganti metadata-nya dengan `buildMetadata`.

**Interfaces:** Consumes `buildMetadata` (Task 1).

Pola `page.tsx` baru (contoh `kegiatan`; ganti nama/teks sesuai tabel). File `*-client.tsx` **tidak diubah isinya** (tetap `"use client"` dan `export default`):

```tsx
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import KegiatanClient from "./kegiatan-client";

export const metadata: Metadata = buildMetadata({
  title: "Kegiatan & Kajian Rutin",
  description: "Agenda kajian rutin, sholat Jum'at, peringatan hari besar Islam, dan program pembinaan umat di Masjid Al-Kahfi Cikoneng.",
  path: "/kegiatan",
});

export default function Page() {
  return <KegiatanClient />;
}
```

| Rute (`app/(site)/…`) | File client | `title` | `description` |
|---|---|---|---|
| `beranda` | `beranda-client.tsx` | `Masjid Al-Kahfi Cikoneng — Bojongsoang, Kab. Bandung` **+ `titleAbsolute: true`** | `Situs resmi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung: jadwal sholat, kajian rutin, berita kegiatan, galeri, serta informasi infaq, zakat, dan wakaf.` |
| `tentang` | `tentang-client.tsx` | `Tentang Masjid` | `Profil, sejarah, visi-misi, struktur kepengurusan DKM, dan fasilitas Masjid Al-Kahfi Cikoneng, Bojongsoang, Kabupaten Bandung.` |
| `jadwal-sholat` | `jadwal-sholat-client.tsx` | `Jadwal Sholat Hari Ini` | `Jadwal sholat harian, sebulan, dan imsakiyah Ramadhan untuk Cikoneng, Bojongsoang, Kab. Bandung (metode Kemenag RI), lengkap dengan hitung mundur adzan dan iqomah.` |
| `alquran` | `alquran-client.tsx` | `Al-Qur'an Digital` | `Baca 114 surah Al-Qur'an dan dengarkan murottal dari 6 qari di situs Masjid Al-Kahfi Cikoneng.` |
| `kegiatan` | `kegiatan-client.tsx` | `Kegiatan & Kajian Rutin` | `Agenda kajian rutin, sholat Jum'at, peringatan hari besar Islam, dan program pembinaan umat di Masjid Al-Kahfi Cikoneng.` |
| `berita` | `berita-client.tsx` | `Berita & Kabar Masjid` | `Berita kegiatan sosial, dakwah, dan pembinaan umat dari DKM Masjid Al-Kahfi Cikoneng, Kabupaten Bandung.` |
| `galeri` | `galeri-client.tsx` | `Galeri Dokumentasi` | `Dokumentasi foto kegiatan, kajian, dan pembangunan Masjid Al-Kahfi Cikoneng.` |
| `kontak` | `kontak-client.tsx` | `Kontak & Lokasi` | `Alamat, WhatsApp/hotline DKM, email, jam operasional, dan peta lokasi Masjid Al-Kahfi Cikoneng, Bojongsoang, Kab. Bandung.` |
| `donasi` | `donasi-client.tsx` | `Infaq, Sedekah & Zakat` | `Salurkan infaq, sedekah, dan zakat untuk operasional dan pembangunan Masjid Al-Kahfi Cikoneng melalui transfer bank atau QRIS.` |
| `campaign` | `campaign-client.tsx` | `Galang Dana` | `Program galang dana Masjid Al-Kahfi Cikoneng untuk pembangunan, sosial, zakat, dan wakaf dengan progres yang transparan.` |
| `donatur-tetap` | `donatur-tetap-client.tsx` | `Donatur Tetap Operasional` | `Daftar menjadi donatur tetap bulanan untuk membantu operasional Masjid Al-Kahfi Cikoneng secara berkelanjutan.` |
| `tabungan-qurban` | `tabungan-qurban-client.tsx` | `Tabungan Qurban` | `Menabung untuk berqurban secara bertahap bersama Masjid Al-Kahfi Cikoneng.` |
| `games` | — (tetap `page.tsx`) | `Games Kebun Barokah` | `Kebun Barokah — puzzle cocok-3 halal bertema makanan yang disebut dalam Al-Qur'an.` |

`path` = `/<rute>`. Import relatif di dalam file client (mis. `./_fallback`) tetap valid karena file tetap di folder yang sama.

- [ ] **Step 1:** Kerjakan 13 baris tabel (12 pemindahan + `games`).
- [ ] **Step 2:** `npx tsc --noEmit 2>&1 | grep -v "^test/api"` → tidak ada error baru.
- [ ] **Step 3: Verifikasi** (dev server): untuk setiap rute,
  `curl -s http://localhost:3000/<rute> | grep -o '<title>[^<]*</title>\|<link rel="canonical"[^>]*>\|<meta property="og:image"[^>]*>'`
  → `<title>` sesuai tabel + ` | Masjid Al-Kahfi Cikoneng` (beranda tanpa akhiran), canonical `https://masjid-alkahfi.id/<rute>`, `og:image` `https://masjid-alkahfi.id/og.png`. Buka tiap halaman di browser: tampilan dan perilaku **sama persis** dengan sebelumnya.
- [ ] **Step 4:** `npm test` → PASS. Commit `feat(seo): metadata per halaman publik`.

---

### Task 8: Berita detail di-render server

**Files:**
- `git mv "app/(site)/berita/[slug]/page.tsx" "app/(site)/berita/[slug]/berita-detail-client.tsx"`; Create `page.tsx` baru.

**Interfaces:**
- Consumes: `getBeritaDetail` (Task 5), `buildMetadata`, `ringkas` (Task 1), `newsArticleJsonLd`, `breadcrumbJsonLd`, `JsonLd` (Task 2).
- Produces: `export default function BeritaDetailClient({ initial }: { initial: any | null })` di file client.

- [ ] **Step 1: Ubah file client** (perubahan minimal):
  - Signature komponen menerima `{ initial }`.
  - `useState<any>(initial)` untuk `data`; `useState(!initial)` untuk `loading`.
  - Di awal `useEffect` pengambil data: `if (initial) return;` — sisanya (fetch + fallback `FALLBACK_BERITA`) **tidak diubah**.
- [ ] **Step 2: `page.tsx` baru** (server):
  - `export const dynamic = "force-dynamic";`
  - `type Props = { params: Promise<{ slug: string }> };`
  - `export async function generateMetadata({ params }: Props): Promise<Metadata>` — `const b = await getBeritaDetail(slug)`; bila `null` → `buildMetadata({ title: "Berita", description: SITE_DESCRIPTION, path: \`/berita/${slug}\`, noIndex: true })`; bila ada → `buildMetadata({ title: b.title, description: ringkas(b.desc), path: \`/berita/${b.slug}\`, image: b.img, type: "article", publishedTime: new Date(b.createdAt).toISOString(), modifiedTime: new Date(b.updatedAt).toISOString() })`.
  - Komponen: `const b = await getBeritaDetail(slug); const initial = b ? JSON.parse(JSON.stringify(b)) : null;` (agar bentuknya sama dengan JSON API: tanggal jadi string). Render `<JsonLd data={newsArticleJsonLd({ title: b.title, desc: ringkas(b.desc), img: b.img, slug: b.slug, author: b.author, createdAt: new Date(b.createdAt).toISOString(), updatedAt: new Date(b.updatedAt).toISOString() })} />` dan `<JsonLd data={breadcrumbJsonLd([{ name: "Beranda", path: "/beranda" }, { name: "Berita", path: "/berita" }, { name: b.title, path: \`/berita/${b.slug}\` }])} />` **hanya bila `b` ada**, lalu `<BeritaDetailClient initial={initial} />`.
  - **Jangan** memanggil `notFound()`.
- [ ] **Step 3: Verifikasi** (dev server, pakai slug berita yang ada di DB dev, mis. dari `curl -s localhost:3000/api/berita`):
  - `curl -s http://localhost:3000/berita/<slug> | grep -c "<judul berita>"` ≥ 1 (judul ada di HTML awal, bukan hanya setelah JS).
  - HTML memuat `og:image` = gambar berita (absolut), `og:type` = `article`, dan dua blok `application/ld+json` tambahan (`NewsArticle`, `BreadcrumbList`).
  - `curl -s http://localhost:3000/berita/penyaluran-sembako-rutin-bulanan-janda-lansia-dhuafa | grep -o '<meta name="robots"[^>]*>'` → `noindex`; di browser halaman tetap menampilkan berita fallback.
  - Di browser: galeri, pratinjau gambar, dan tombol bagikan berfungsi seperti sebelumnya; tidak ada skeleton yang berkedip saat data sudah dari server.
- [ ] **Step 4:** `npm test` → PASS. Commit `feat(seo): berita detail di-render server dengan NewsArticle JSON-LD`.

---

### Task 9: Campaign detail di-render server

**Files:** `git mv "app/(site)/campaign/[slug]/page.tsx" "app/(site)/campaign/[slug]/campaign-detail-client.tsx"`; Create `page.tsx` baru.

**Interfaces:**
- Consumes: `getCampaignDetail` (Task 5), `buildMetadata`, `ringkas`, `breadcrumbJsonLd`, `JsonLd`.
- Produces: `export default function CampaignDetailClient({ initial }: { initial: { campaign: any; progres: any; updates: any[]; donatur: any[] } | null })`.

- [ ] **Step 1: Ubah file client:** state awal `campaign`, `progres`, `updates`, `donatur` diambil dari `initial` (bila ada); `loading` awal `!initial`; di awal `useEffect` `fetchCampaign`: `if (initial) return;`. Fetch `/api/donasi` dan form donasi **tidak diubah**.
- [ ] **Step 2: `page.tsx` baru:** pola sama dengan Task 8 — `dynamic = "force-dynamic"`, `getCampaignDetail(slug, false)`; metadata ada: `title: campaign.judul`, `description: ringkas(campaign.deskripsiSingkat)`, `path: \`/campaign/${slug}\``, `image: campaign.img`; tidak ada → `title: "Galang Dana"`, `noIndex: true`. JSON-LD hanya `breadcrumbJsonLd([Beranda /beranda, Galang Dana /campaign, judul /campaign/slug])`. Tanpa `notFound()` (admin tetap bisa pratinjau draft lewat fetch client).
- [ ] **Step 3: Verifikasi:** judul campaign aktif ada di HTML awal; `og:image` = gambar campaign; campaign draft → `noindex` di server, dan saat admin login halaman tetap tampil (lewat fetch client); form donasi tetap terkirim.
- [ ] **Step 4:** `npm test` → PASS. Commit `feat(seo): campaign detail di-render server`.

---

### Task 10: Navigasi yang bisa dirayap

**Files:** Modify `components/layout-header.tsx`, `components/layout-footer.tsx`, `components/app-shell.tsx`

**Interfaces:** `LayoutHeader` menjadi `({ children, activeTab }: { children: React.ReactNode; activeTab: string })`; `Footer` menjadi `()` tanpa props. `onNav` dihapus di semua tempat. Semua tujuan navigasi = `/${id}` (sama dengan perilaku `handleNav` sekarang).

- [ ] **Step 1: Header** — `import Link from "next/link"`. Ubah menjadi `<Link>` (pertahankan `className` yang sama):
  - tombol logo → `<Link href="/beranda" aria-label="Beranda Masjid Al-Kahfi Cikoneng">`;
  - item nav desktop → `href={\`/${link.id}\`}`; anak dropdown desktop → `href={\`/${child.id}\`}` dengan `onClick={() => setOpenGroup(null)}`;
  - tombol "Donasi & Infaq" desktop dan mobile → `href="/donasi"`;
  - item dan anak dropdown mobile → `href` sama, `onClick` menutup menu (`setIsMobileMenuOpen(false)`, `setOpenGroup(null)`).
  Yang **tetap `<button>`**: pembuka dropdown grup (tambahkan `aria-expanded={openGroup === link.id}` dan `aria-haspopup="true"`) dan toggle menu mobile (tambahkan `aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}` dan `aria-expanded={isMobileMenuOpen}`). `<nav>` desktop diberi `aria-label="Menu utama"`; isi menu mobile dibungkus `<nav aria-label="Menu utama">`.
- [ ] **Step 2: Footer** — tombol peta navigasi → `<Link href={\`/${link.id}\`} className="…sama…">`, dibungkus `<nav aria-label="Peta navigasi">`. Empat tombol ikon sosial → `<span aria-hidden="true" className="…sama…">` (dekorasi, K4).
- [ ] **Step 3: AppShell** — hapus `useRouter`, `handleNav`, dan prop `onNav`.
- [ ] **Step 4: Verifikasi:**
  - `grep -rn "onNav" app components` → kosong.
  - `curl -s http://localhost:3000/beranda | grep -o 'href="/kegiatan"' | wc -l` ≥ 2 (header + footer).
  - Browser (desktop & lebar 375 px): semua menu, dropdown Donasi, menu mobile (terbuka/tertutup setelah klik), tombol Donasi, dan link footer berpindah halaman dengan benar; item aktif tetap tersorot.
- [ ] **Step 5:** `npm test` → PASS. Commit `feat(seo): navigasi header/footer memakai Link dan aria`.

---

### Task 11: Satu `<h1>` per halaman + alt gambar + judul iframe

**Files:** file client hasil Task 7–9, `app/(site)/games/page.tsx`, `app/(site)/beranda/beranda-client.tsx`, `app/(site)/kontak/kontak-client.tsx`; Test `test/lib/seo/headings.test.ts`

- [ ] **Step 1: Test gagal** — `test/lib/seo/headings.test.ts`:

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RUTE = ['beranda', 'tentang', 'jadwal-sholat', 'alquran', 'kegiatan', 'berita', 'berita/[slug]', 'galeri', 'kontak', 'donasi', 'campaign', 'campaign/[slug]', 'donatur-tetap', 'tabungan-qurban', 'games'];

/** Gabungan isi page.tsx + *-client.tsx satu rute (tanpa subfolder). */
function isiRute(rute: string): string {
  const dir = join('app', '(site)', rute);
  return readdirSync(dir)
    .filter((f) => f === 'page.tsx' || f.endsWith('-client.tsx'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');
}

for (const rute of RUTE) {
  test(`satu <h1> di /${rute}`, () => {
    assert.equal((isiRute(rute).match(/<h1[\s>]/g) ?? []).length, 1);
  });
}

test('header, footer, dan layout tidak memuat <h1>', () => {
  for (const f of ['components/layout-header.tsx', 'components/layout-footer.tsx', 'app/(site)/layout.tsx']) {
    assert.ok(!/<h1[\s>]/.test(readFileSync(f, 'utf8')), f);
  }
});

test('semua <iframe> publik punya title', () => {
  const kontak = readFileSync('app/(site)/kontak/kontak-client.tsx', 'utf8');
  assert.ok(/<iframe[^>]*title=/s.test(kontak));
});
```

- [ ] **Step 2:** Jalankan → FAIL.
- [ ] **Step 3:** Ubah tag `<h2 …>` → `<h1 …>` (className tetap) untuk judul hero berikut: beranda `Selamat Datang di … Masjid Al-Kahfi Cikoneng`; berita `Kabar Al-Kahfi`; campaign `Galang Dana & Campaign`; donasi `Infaq, Shodaqoh, Zakat`; donatur-tetap `Donatur Tetap Operasional`; galeri `Galeri Dokumentasi`; jadwal-sholat `Jadwal Sholat & Ibadah`; kegiatan `Kegiatan & Kajian Rutin`; kontak `Hubungi Kami`; tentang `Tentang Masjid Al-Kahfi`. Di `games/page.tsx` tambahkan `<h1 className="sr-only">Games Kebun Barokah</h1>` sebagai anak pertama. **Jangan** mengubah `<h2>` lain (mis. "Jazakumullahu Khairan").
- [ ] **Step 4:** `<iframe>` peta di `kontak-client.tsx`: tambah `title="Peta lokasi Masjid Al-Kahfi Cikoneng"`.
- [ ] **Step 5: Alt galeri beranda** — di `beranda-client.tsx` ubah state `galleryImages` dari `string[]` menjadi `{ img: string; title: string }[]` (dari API: `{ img: g.img, title: g.title || "" }`; fallback: `{ img, title: "" }`), dan alt gambar galeri = `title || "Dokumentasi kegiatan Masjid Al-Kahfi Cikoneng"` (menggantikan `` `Preview Galeri ${idx}` ``). Skeleton `dbLoading` tidak berubah.
- [ ] **Step 6:** Jalankan test file → PASS; `npm test` → PASS. Cek visual: ukuran judul hero tidak berubah (className sama).
- [ ] **Step 7:** Commit `feat(seo): satu h1 per halaman, alt galeri, judul iframe`.

---

### Task 12: Dokumentasi + verifikasi akhir

**Files:** Modify `README.md` (dan update status di dokumen ini)

- [ ] **Step 1: README** — tambah bagian `## SEO` (dan entri di Daftar Isi) berisi:
  1. Ringkasan: metadata per halaman (`lib/seo/metadata.ts`), sitemap `/sitemap.xml`, robots `/robots.txt`, RSS `/feed.xml`, `/llms.txt`, gambar OG `/og.png`, JSON-LD Mosque (semua halaman publik), NewsArticle + Breadcrumb (berita), Breadcrumb (campaign). Domain diatur di `lib/seo/site.ts` (`SITE_URL`).
  2. **Mendaftarkan ke Google Search Console:** buka search.google.com/search-console → *Add property* → **Domain** `masjid-alkahfi.id` → salin record TXT → tambahkan di DNS registrar domain → *Verify* → menu *Sitemaps* → kirim `https://masjid-alkahfi.id/sitemap.xml`.
  3. **Bing Webmaster Tools:** masuk → *Import from Google Search Console*.
  4. **Cek pratinjau:** Rich Results Test (search.google.com/test/rich-results) untuk satu URL berita; pratinjau WhatsApp/Facebook memakai `og:image` (cache Facebook bisa disegarkan lewat Sharing Debugger).
  5. Pengingat: perbarui hotline di `/admin/kontak-donasi` ke `+62 851-5862-2343`.
  6. Tambahkan berkas baru ke pohon folder README (`lib/seo/`, `lib/queries/`, `app/og.png/`, `app/feed.xml/`, `public/llms.txt`).
- [ ] **Step 2: Verifikasi akhir** (matikan dev server dulu):
  - `npm test` → semua PASS.
  - `npx tsc --noEmit 2>&1 | grep -v "^test/api"` → tanpa error.
  - **Build tanpa DB:** `DATABASE_URL="postgresql://x:x@127.0.0.1:1/tidak_ada" npm run build` → sukses; output memuat `ƒ /berita/[slug]`, `ƒ /campaign/[slug]`, `ƒ /sitemap.xml`, `ƒ /feed.xml` (dinamis) dan `○ /og.png`, `○ /robots.txt`.
  - `npm start` lalu ulangi pengecekan curl Task 3, 4, 5, 6, 7, 8 terhadap build produksi.
- [ ] **Step 3:** Ubah **Status** dokumen ini menjadi `✅ IMPLEMENTED <tanggal>` dan tambahkan catatan singkat bila ada penyimpangan.
- [ ] **Step 4:** Commit `docs(seo): panduan SEO dan Search Console`, lalu `git push -u origin feat/seo`. Buka PR ke `staging` (jangan merge sendiri).

---

## Di luar cakupan

- Google Analytics / tag manager (belum ada ID — K6).
- Kode verifikasi Search Console/Bing di meta tag (pakai DNS — K6).
- JSON-LD `Event` kegiatan dan `FAQPage` (K10).
- Render server untuk konten halaman daftar (beranda, berita, galeri, dll.) — cukup metadata; konten tetap dimuat client.
- `sameAs` media sosial (K4).
- Menghapus branch lama `origin/feat/seo-optimization` (dilakukan pemilik setelah PR ini di-merge).

## Acceptance criteria

- [ ] Setiap rute publik punya `<title>`, `description`, canonical `https://masjid-alkahfi.id/…`, `og:image` absolut, Twitter Card.
- [ ] Tautan berita/campaign yang dibagikan menampilkan judul, ringkasan, dan gambar masing-masing.
- [ ] `/sitemap.xml`, `/robots.txt`, `/feed.xml`, `/llms.txt`, `/og.png`, `/manifest.webmanifest` tersedia; `/admin`, `/api`, `/tv` tidak diindeks; crawler AI diizinkan.
- [ ] `/` → `/beranda` dengan 308.
- [ ] Judul berita/campaign ada di HTML awal; slug fallback/draft tetap berfungsi dan `noindex`.
- [ ] Navigasi header/footer berupa `<a href>`; setiap halaman tepat satu `<h1>`.
- [ ] `npm test`, `tsc`, dan build tanpa DB lulus; perilaku halaman tidak berubah.
