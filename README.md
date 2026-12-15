# Website Profil Masjid Al-Kahfi

Aplikasi ini adalah **Website Profil Resmi Masjid Al-Kahfi Cikoneng**, Kabupaten Bandung. Website ini dibangun untuk menyediakan informasi terpusat mengenai masjid kepada masyarakat luas, meliputi profil kepengurusan DKM, visi-misi, sejarah, fasilitas, jadwal sholat, dokumentasi kegiatan (kajian, TPA, dll), berita terbaru, galeri foto, hingga informasi donasi/ziswaf.

Aplikasi ini terdiri dari dua sisi:

- **Sisi publik** — halaman yang dapat diakses masyarakat umum (Beranda, Tentang, Jadwal Sholat, Kegiatan, Berita, Galeri, Kontak, Donasi).
- **Sisi admin (CMS)** — dashboard terproteksi untuk mengelola seluruh konten situs (berita, kegiatan, galeri, pengurus, fasilitas, profil masjid, kontak, donasi, pengaturan situs, hingga manajemen pengguna).

Antarmuka dirancang modern, responsif, dan interaktif untuk memberikan pengalaman pengguna yang nyaman baik di desktop maupun mobile.

---

## Daftar Isi

- [Teknologi Stack](#teknologi-stack)
- [Library yang Digunakan](#library-yang-digunakan)
- [Arsitektur & Struktur Folder](#arsitektur--struktur-folder)
- [Konvensi Penamaan File](#konvensi-penamaan-file)
- [Fitur](#fitur)
- [Schema Database](#schema-database)
- [Setup Project](#setup-project)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Testing](#testing)
- [Mode TV](#mode-tv)
- [SEO](#seo)
- [Diagram Alur](#diagram-alur)

---

## Teknologi Stack

- **Framework:** [Next.js 15+](https://nextjs.org/) (App Router, output `standalone`)
- **Library UI:** [React 19](https://react.dev/)
- **Bahasa Pemrograman:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) + `@tailwindcss/typography` + `tw-animate-css`
- **Database:** [PostgreSQL 15](https://www.postgresql.org/) (dijalankan via Docker, port host `5433`)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team/) + [Drizzle Kit](https://orm.drizzle.team/docs/kit-overview) untuk migrasi (`drizzle-kit push`)
- **Autentikasi:** [Better Auth](https://www.better-auth.com/) (email & password, hashing bcrypt) dengan adapter Drizzle
- **Editor Konten:** [Tiptap](https://tiptap.dev/) (rich text editor untuk konten berita)
- **Animasi:** [Motion](https://motion.dev/) (Framer Motion)
- **Ikon:** [Lucide React](https://lucide.dev/)
- **Runtime/Kontainerisasi:** [Docker](https://www.docker.com/) + `docker-compose`

---

## Library yang Digunakan

### Dependencies

| Library | Kegunaan |
|---|---|
| `next`, `react`, `react-dom` | Framework & UI utama |
| `drizzle-orm`, `postgres` | Akses database PostgreSQL |
| `drizzle-kit` | Migrasi skema (`db:push`) |
| `better-auth` | Autentikasi (sesi, email/password, role) |
| `bcryptjs` | Hashing & verifikasi password |
| `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-*` | Rich text editor (gambar, link, text-align, resize) |
| `@hookform/resolvers`, (`react-hook-form`) | Validasi & manajemen form |
| `motion` | Animasi UI |
| `lucide-react` | Ikon |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Utilitas styling/className |
| `uuid` | Generator ID unik |
| `dotenv` | Memuat variabel lingkungan |
| `@google/genai` | Integrasi Google Gemini (AI) |
| `exceljs` | Membuat file Excel (.xlsx) jadwal sholat sebulan & imsakiyah (dimuat dinamis di sisi klien) |

### Dev Dependencies

| Library | Kegunaan |
|---|---|
| `tailwindcss`, `@tailwindcss/postcss`, `autoprefixer`, `postcss` | Tooling CSS |
| `eslint`, `eslint-config-next` | Linting |
| `typescript` | Type checking |
| `tsx` | Menjalankan skrip TypeScript (seed & test runner) |
| `firebase-tools` | Deployment ke Firebase Hosting |

---

## Arsitektur & Struktur Folder

Aplikasi memakai **App Router** Next.js dengan pendekatan **multi-route group**:

- Halaman publik ditempatkan di route group `(site)` yang dibungkus layout bersama (header, footer, tema).
- Halaman admin berada di luar kelompok `(site)` dan menggunakan layout terproteksi sendiri (sidebar + header admin, tanpa navbar situs).
- Seluruh data mengalir melalui **Route Handler** di `app/api/*` yang berkomunikasi dengan **Drizzle ORM** ke PostgreSQL. Komponen klien memanggil endpoint ini via `fetch`.

```
website_masjid_alkahfi/
├── app/                         # App Router Next.js
│   ├── (site)/                  # Route group halaman publik (tanpa layout admin)
│   │   ├── beranda/             # /beranda — halaman utama
│   │   ├── tentang/             # /tentang — profil, visi-misi, sejarah, pengurus
│   │   ├── jadwal-sholat/       # /jadwal-sholat — jadwal harian, hitung mundur adzan/iqomah, tab sebulan & imsakiyah
│   │   ├── kegiatan/            # /kegiatan — agenda kajian & kegiatan
│   │   ├── berita/              # /berita + /berita/[slug] — daftar & detail berita (galeri pelengkap, _fallback.ts)
│   │   ├── galeri/              # /galeri — galeri foto (lightbox dengan judul/keterangan)
│   │   ├── kontak/              # /kontak — info kontak & peta
│   │   ├── donasi/              # /donasi — info rekening & QRIS
│   │   └── layout.tsx           # Layout publik (header, footer, theme)
│   ├── tv/                      # /tv — Mode TV masjid (layar penuh, tanpa navbar/footer)
│   ├── admin/                   # Area CMS
│   │   ├── login/               # /admin/login — halaman login
│   │   ├── components/          # Komponen admin (Sidebar, ImageUpload)
│   │   └── (protected)/         # Route group terproteksi (butuh sesi)
│   │       ├── berita/          # Kelola berita
│   │       ├── kegiatan/        # Kelola kegiatan
│   │       ├── galeri/          # Kelola galeri
│   │       ├── tentang/         # Kelola profil & pengurus
│   │       ├── kontak-donasi/   # Kelola kontak & donasi
│   │       ├── pengaturan/      # Kelola pengaturan situs
│   │       ├── users/           # Manajemen pengguna + _components/
│   │       ├── layout.tsx       # Verifikasi sesi server-side + shell admin
│   │       └── page.tsx         # Dashboard (statistik & aktivitas terbaru)
│   ├── api/                     # Route Handler REST
│   │   ├── auth/[...all]/       # Handler Better Auth
│   │   ├── berita/, kegiatan/, galeri/, pengurus/, fasilitas/
│   │   ├── profil/, kontak/, donasi/, pengaturan/
│   │   ├── users/, upload/
│   │   └── .../[id]/            # Endpoint item (GET/PUT/DELETE per entitas)
│   ├── og.png/route.tsx         # Gambar Open Graph default (1200×630, next/og)
│   ├── feed.xml/route.ts        # RSS 2.0 berita
│   ├── robots.ts, sitemap.ts, manifest.ts   # Berkas SEO
│   ├── globals.css              # Styling global & CSS variables tema
│   └── layout.tsx               # Root layout (HTML skeleton, font, metadata)
├── components/                  # Komponen UI reusable lintas halaman
│   ├── app-shell.tsx
│   ├── layout-header.tsx        # Navbar publik
│   ├── layout-footer.tsx        # Footer publik
│   ├── layout-theme.tsx         # Provider/pengaturan tema
│   ├── jadwal-tabel.tsx         # Tabel jadwal harian (bulanan/imsakiyah) + unduh Excel
│   ├── jadwal-bulanan-view.tsx  # Tab jadwal sebulan (pilih bulan, fetch Aladhan)
│   ├── jadwal-imsakiyah-view.tsx # Tab imsakiyah Ramadhan (pilih tahun Hijriah)
│   └── rich-text-editor.tsx     # Wrapper Tiptap untuk konten berita
├── hooks/                       # React custom hooks
│   ├── use-mobile.ts            # Deteksi viewport mobile
│   ├── use-prayer-times.ts      # Jadwal sholat (default masjid; `gps: true` hanya beranda)
│   └── use-wilayah.ts           # Nama wilayah dari koordinat GPS (cache 30 hari)
├── lib/                         # Logika aplikasi (non-UI)
│   ├── seo/                     # site.ts, metadata.ts (buildMetadata), jsonld.ts, rss.ts
│   ├── queries/                 # berita.ts, campaign.ts (query bersama halaman & API)
│   ├── db/
│   │   ├── schema.ts            # Definisi seluruh tabel Drizzle
│   │   ├── index.ts             # Koneksi DB (postgres-js + Drizzle)
│   │   └── seed.ts              # Skrip seeding data awal
│   ├── cms/settings.ts          # Default pengaturan (mis. running text)
│   ├── auth.ts                  # Konfigurasi Better Auth
│   ├── auth-client.tsx          # Client Better Auth
│   ├── audit.ts                 # Resolver pelaku (createdBy/updatedBy)
│   ├── dashboard.ts             # Query statistik & aktivitas dashboard
│   ├── prayer-times.ts          # Helper jadwal sholat, Hijriah, jadwal bulanan (Aladhan API)
│   ├── jadwal-excel.ts          # Pembuat file .xlsx jadwal (A4 satu halaman)
│   ├── wilayah.ts               # Nama wilayah dari koordinat (URL Nominatim, pemformat, kunci cache)
│   ├── url-gambar.ts            # isUrlGambar: validasi URL gambar (http(s) atau /uploads/)
│   ├── quran-surahs.ts          # Daftar surah Al-Qur'an
│   ├── image-compress.ts        # Kompresi gambar sisi klien
│   ├── slug.ts                  # Generator slug unik
│   ├── relative-time.ts         # Format waktu relatif
│   └── utils.ts                 # Utilitas umum (cn, dll)
├── drizzle/                     # Output migrasi Drizzle Kit
├── public/                      # Aset statis, folder uploads/, llms.txt
├── assets/                      # Aset mentah (gambar, dll)
├── test/                        # Unit & integrasi test (tsx --test, DB `*_test` terpisah)
│   ├── api/                     # Route handler (berita, galeri, dll.)
│   ├── helpers/                 # db, request, register-mocks, setup-db, test-db-url
│   └── lib/                     # prayer-times, cms/settings, slug, url-gambar
├── docs/                        # Dokumentasi tambahan
├── docker-compose.yml           # PostgreSQL + app (dev)
├── Dockerfile                   # Build produksi (multi-stage, standalone)
├── Dockerfile.dev               # Image development
├── drizzle.config.ts            # Konfigurasi Drizzle Kit
├── next.config.ts               # Konfigurasi Next.js
├── .env.example                 # Contoh variabel lingkungan
└── package.json
```

---

## Konvensi Penamaan File

- **Halaman/route:** menggunakan `page.tsx` (App Router). Root halaman publik berada di `(site)/<nama>/page.tsx`.
- **Layout:** `layout.tsx` per segmen. Route group dengan tanda kurung `(site)`, `(protected)` **tidak memengaruhi URL**, hanya pengelompokan layout.
- **Route Handler API:** `app/api/<entitas>/route.ts` (koleksi) dan `app/api/<entitas>/[id]/route.ts` (item). Setiap `route.ts` mengekspor fungsi HTTP: `GET`, `POST`, `PUT`, `DELETE`.
- **Slug dinamis:** berita memakai `[slug]` untuk URL ramah SEO (`/berita/[slug]`).
- **Komponen:** `kebab-case` dengan prefiks domain bila perlu (`layout-*`, `app-shell`).
- **Komponen privat admin:** diletakkan dalam folder `_components/` (contoh `users/_components/`); prefix `_` mengecualikan folder dari routing.
- **Utilitas/library:** `lib/` memakai `kebab-case` (mis. `prayer-times.ts`, `image-compress.ts`).
- **Skema & seeding:** terpusat di `lib/db/schema.ts` dan `lib/db/seed.ts`.
- **Hooks:** prefiks `use-` (mis. `use-prayer-times.ts`).

---

## Fitur

### Sisi Publik

- **Beranda** — ringkasan konten utama, running text pengumuman, highlight kegiatan & berita.
- **Tentang** — profil masjid, visi & misi, sejarah, struktur kepengurusan DKM (berjenjang: Pembina → Penasehat → Pimpinan → Idarah/Imarah/Riayah).
- **Jadwal Sholat** — jadwal harian berbasis koordinat masjid (API Aladhan, metode Kemenag RI) dengan fallback statis bila offline. Halaman `/jadwal-sholat` dan `/tv` **selalu** memakai koordinat masjid; hanya **beranda** yang meminta izin GPS (jadwal masjid tampil dulu, diganti jadwal lokasi pengunjung bila izin diberikan, dengan nama wilayah "Desa/Kelurahan, Kecamatan" dari Nominatim/OpenStreetMap). Halaman jadwal juga menampilkan tanggal Masehi + Hijriah (kalender Umm al-Qura), serta bagian **Jadwal Lengkap** dengan dua tab: **Sebulan** (pilih bulan, Imsak–Isya per hari, hari ini disorot) dan **Imsakiyah Ramadhan** (pilih tahun Hijriah). Keduanya bisa diunduh sebagai Excel (.xlsx) satu halaman A4 dan dicetak lewat dialog cetak browser. Bila jadwal gagal dimuat, ditampilkan pesan error + "Coba lagi" (bukan jadwal palsu). Kartu "Hitung Mundur" menghitung mundur sungguhan ke adzan/iqomah berikutnya (jeda iqomah dari `IQOMAH_MINUTES` di `lib/prayer-times.ts`).
- **Kegiatan** — agenda kajian/kegiatan berkategorisasi (Harian, Jum'at, Hari Besar) beserta ustadz, waktu, dan status.
- **Berita** — daftar berita terurut terbaru + halaman detail via slug, dengan galeri dokumentasi (maks. 4 gambar pelengkap) dan pratinjau gambar yang bisa berpindah (tombol, panah keyboard, geser jari).
- **Galeri** — grid foto dengan judul/keterangan dan lightbox (navigasi panah, penanda posisi, judul foto).
- **Mode TV (`/tv`)** — layar penuh untuk TV/monitor masjid: jam besar, tanggal Masehi + Hijriah, hitung mundur adzan → iqomah → layar "sholat sedang berlangsung" (Jum'at: "Khutbah Jum'at"), 6 waktu sholat, slide kegiatan & campaign aktif, dan running text. Lihat [Mode TV](#mode-tv).
- **Kontak** — alamat, hotline, email, jam operasional, dan peta Google Maps.
- **Donasi** — informasi rekening bank dan QRIS.

### Sisi Admin (CMS) — `/admin`

- **Login** autentikasi email & password (Better Auth, sesi 7 hari), dengan tombol ikon mata untuk menampilkan/menyembunyikan kata sandi.
- **Dashboard** — statistik (jumlah kegiatan, berita, pengurus, galeri) dan aktivitas terbaru lintas entitas.
- **CRUD Berita** dengan editor rich text (Tiptap), gambar, tag, auto-slug unik, dan hingga 4 gambar pelengkap (galeri).
- **CRUD Kegiatan, Galeri, Pengurus, Fasilitas.** Galeri dapat diedit (judul/keterangan dan foto) lewat tombol pensil — `PUT /api/galeri/[id]`.
- **Manajemen profil masjid, kontak, donasi.**
- **Pengaturan situs** (key-value, mis. running text pengumuman).
- **Manajemen pengguna** dengan role `superadmin` / `admin`.
- **Upload gambar** ke `public/uploads/` (validasi tipe & ukuran maks. 2 MB, kompresi sisi klien).
- **Audit trail** — setiap entitas mencatat `createdById` / `updatedById` dan menampilkan nama pelaku.

### Keamanan

- Seluruh area `(protected)` diverifikasi sesi **server-side** (`auth.api.getSession`) sebelum dirender; tanpa sesi → redirect ke `/admin/login`.
- Hashing password memakai **bcrypt** (10 rounds).
- Role pengguna tidak dapat diatur sendiri oleh pengguna (`input: false`).

---

## Schema Database

Skema didefinisikan di `lib/db/schema.ts` dengan Drizzle ORM (PostgreSQL). Terdapat dua kelompok tabel:

### Tabel Autentikasi (Better Auth)

| Tabel | Keterangan |
|---|---|
| `user` | `id`, `email` (unique), `password`, `name`, `image`, `role` (`superadmin`/`admin`, default `admin`), `emailVerified`, `createdAt`, `updatedAt` |
| `session` | `id`, `expiresAt`, `token` (unique), `userId` → `user.id` (cascade), `ipAddress`, `userAgent`, timestamp |
| `account` | `id`, `accountId`, `providerId`, `userId` → `user.id`, token-token OAuth, `password`, timestamp |
| `verification` | `id`, `identifier`, `value`, `expiresAt`, timestamp |

### Tabel Konten (CMS)

| Tabel | Kolom Utama | Catatan |
|---|---|---|
| `berita` | `id`, `title`, `tag`, `author`, `date`, `img`, `desc`, `content`, `slug`, `galeri` | `slug` unik untuk URL; `galeri` = JSON array maks. 4 URL gambar pelengkap (nullable; jalankan `npm run db:push` di DB yang sudah ada); `createdById`/`updatedById` audit |
| `kegiatan` | `id`, `title`, `type` (Harian/Jum'at/Hari Besar), `time`, `ust`, `status` (Aktif/Nonaktif), `desc`, `note`, `icon`, `color`, `img`, `featured` | |
| `galeri` | `id`, `title`, `img` | `title` dipakai sebagai judul/keterangan di halaman publik |
| `pengurus` | `id`, `nama`, `foto`, `tingkat` (enum: `pembina`, `penasehat`, `pimpinan`, `idarah`, `imarah`, `riayah`), `subBidang`, `jabatan`, `urutan`, `periode` | Nullable `jabatan`/`subBidang` untuk anggota |
| `profil_masjid` | `id`, `visi`, `misi` (newline-separated), `history` | Tunggal |
| `fasilitas` | `id`, `title`, `desc`, `icon` (nama ikon Lucide) | |
| `kontak` | `id`, `alamat`, `hotline`, `email`, `jamOperasional`, `googleMapsUrl` | Tunggal |
| `donasi` | `id`, `namaRekening`, `nomorRekening`, `atasNamaRekening`, `qrisImage` | Tunggal |
| `pengaturan` | `key` (PK), `value` | Key-value settings lintas situs |

**Konvensi:** tabel konten mencatat `createdById`, `updatedById` (FK → `user.id`, `onDelete: SET NULL`) dan `updatedAt`/`createdAt`. Dua enum didefinisikan: `user_role` dan `pengurus_tingkat`.

---

## Setup Project

### Prasyarat

- **Node.js 20+**
- **npm**
- **Docker** & **Docker Compose** (untuk PostgreSQL)

### Langkah-langkah

1. **Clone repository**
   ```bash
   git clone <repo-url>
   cd website_masjid_alkahfi
   ```

2. **Salin konfigurasi environment**
   ```bash
   cp .env.example .env.local
   ```
   Lalu sesuaikan `.env.local`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5433/alkahfi_db"
   GEMINI_API_KEY="..."     # opsional, untuk fitur Gemini
   APP_URL="http://localhost:3000"
   ```

3. **Install dependency**
   ```bash
   npm install
   ```

4. **Jalankan database PostgreSQL** (via Docker Compose)
   ```bash
   docker-compose up -d db
   ```
   Container memetakan port host **5433 → 5432** (sesuai catatan di `CLAUDE.md`).

5. **Migrasi skema & seeding data awal**
   ```bash
   npm run db:setup        # = drizzle-kit push && tsx lib/db/seed.ts
   ```
   Atau per langkah:
   ```bash
   npm run db:push         # terapkan skema ke DB
   npm run db:seed         # isi data awal (pengurus, berita contoh, user admin, dll)
   ```

---

## Menjalankan Aplikasi

### Development (local)

```bash
npm run dev
```
Buka `http://localhost:3000` (root otomatis redirect ke `/beranda`). Panel admin di `http://localhost:3000/admin`.

### Development (Docker — app + db)

```bash
docker-compose up -d --build
```
Menjalankan PostgreSQL (`alkahfi_db`) dan aplikasi Next.js (`alkahfi_app`) di port `3000`. Volume kode dipasang (hot-reload).

### Produksi (Docker standalone)

```bash
docker build -t masjid-alkahfi .
docker run -p 3000:3000 -e DATABASE_URL=... masjid-alkahfi
```
`Dockerfile` memakai multi-stage build dan output `standalone` Next.js.

### Script npm lainnya

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server development |
| `npm run build` | Build produksi |
| `npm start` | Jalankan hasil build |
| `npm run lint` | Jalankan ESLint |
| `npm run db:push` | Migrasi skema (Drizzle Kit) |
| `npm run db:seed` | Seeding data awal |
| `npm run db:setup` | Push skema + seeding |
| `npm test` | Menjalankan unit & integrasi test di database `*_test` terpisah (disiapkan otomatis oleh `pretest`) |
| `npm run clean` | Hapus cache build Next.js |

---

## Testing

Pengujian menggunakan runner bawaan **Node.js** via `tsx`:

```bash
npm test          # = tsx --test
```

> **Database test terpisah.** Test mengosongkan tabel, jadi `npm test` otomatis memakai database
> `<nama DATABASE_URL>_test` (mis. `alkahfi_db_test`) yang dibuat dan disinkronkan skemanya oleh
> `pretest`. Database dev tidak disentuh. Ganti lewat `TEST_DATABASE_URL`; nama database wajib
> berakhiran `_test`, kalau tidak test menolak berjalan.

File test berada di folder `test/` dan mengikuti pola `*.test.ts`:

```
test/
├── api/                       # test route handler per entitas (berita, galeri, users, ...)
├── helpers/                   # db.ts, request.ts, register-mocks.ts, setup-db.ts, test-db-url.ts
└── lib/
    ├── prayer-times.test.ts   # parsing & format jadwal, Hijriah, jadwal bulanan/imsakiyah, fase Mode TV
    ├── url-gambar.test.ts     # validasi URL gambar
    ├── wilayah.test.ts        # nama wilayah dari respons Nominatim
    ├── slug.test.ts           # generator slug
    └── cms/settings.test.ts   # default pengaturan situs
```

Pendekatan: modul yang dites (mis. `lib/prayer-times.ts`) sengaja dibuat **pure function** tanpa dependensi React/browser/DB agar mudah diuji secara terisolasi. Linting tambahan bisa dijalankan dengan `npm run lint`.

---

## Mode TV

Halaman `/tv` dirancang untuk TV/monitor di dalam masjid (landscape 16:9, tanpa scroll, teks besar). Jadwal selalu memakai koordinat masjid (bukan GPS perangkat). Konfigurasi di `lib/prayer-times.ts`: `IQOMAH_MINUTES` (jeda adzan → iqomah per waktu sholat), `SHOLAT_MINUTES`, `JUMAT_MINUTES`, dan `HIJRI_OFFSET_DAYS` (geser tanggal Hijriah ±1 hari sesuai sidang isbat).

**Panduan pemasangan**
1. **Perangkat:** mini PC / STB Android / laptop dengan Chrome. Smart TV bawaan sering memakai browser lama — uji dulu.
2. **Jam & zona waktu perangkat wajib benar:** `Asia/Jakarta (WIB)` dengan sinkron waktu otomatis (NTP). Hitung mundur memakai jam perangkat.
3. Buka `https://<domain>/tv`, klik **Layar penuh** — atau jalankan Chrome mode kiosk: `chrome --kiosk https://<domain>/tv`.
4. Matikan sleep/screensaver di pengaturan perangkat (wake lock browser hanya membantu, tidak menjamin).
5. Perangkat **jangan login admin** di browser TV.
6. Internet putus: jam dan hitung mundur tetap jalan memakai jadwal yang sudah termuat (cache `localStorage` hari itu); slide dan running text berhenti diperbarui.

Halaman memuat ulang sendiri tiap 00:05 (jadwal hari baru) dan memperbarui slide/running text tiap 10 menit.

---

## SEO

Optimasi SEO situs publik `https://masjid-alkahfi.id`:

- **Metadata per halaman** lewat `buildMetadata` di `lib/seo/metadata.ts` (title, description, canonical, Open Graph, Twitter Card, RSS alternate). Domain diatur di `lib/seo/site.ts` (`SITE_URL`).
- **JSON-LD**: `Mosque` di semua halaman publik, `NewsArticle` + `BreadcrumbList` di detail berita, `BreadcrumbList` di detail campaign.
- **Berkas SEO**: sitemap `/sitemap.xml`, robots `/robots.txt` (`/admin`, `/api`, `/tv` diblokir; crawler AI diizinkan), RSS `/feed.xml`, `/llms.txt`, gambar OG `/og.png`, manifest `/manifest.webmanifest`.
- **noindex**: area admin dan `/tv`.
- **Redirect permanen**: `/` → `/beranda` (308).

### Mendaftarkan ke Google Search Console

1. Buka search.google.com/search-console → *Add property* → **Domain** `masjid-alkahfi.id`.
2. Salin record TXT yang diberikan, lalu tambahkan di DNS registrar domain.
3. Klik *Verify*.
4. Buka menu *Sitemaps* → kirim `https://masjid-alkahfi.id/sitemap.xml`.

### Bing Webmaster Tools

Masuk ke Bing Webmaster Tools → *Import from Google Search Console*.

### Cek pratinjau

- Rich Results Test (search.google.com/test/rich-results) untuk satu URL berita.
- Pratinjau WhatsApp/Facebook memakai `og:image`; cache Facebook bisa disegarkan lewat Sharing Debugger.

**Pengingat:** perbarui hotline di `/admin/kontak-donasi` ke `+62 851-5862-2343` bila belum.

---

## Diagram Alur

Seluruh diagram alur aplikasi (arsitektur sistem, routing, autentikasi, CRUD admin, upload gambar, audit trail, jadwal sholat, dashboard, dan ERD database) tersedia dalam format **Mermaid** di dokumen terpisah:

👉 **[docs/diagrams.md](docs/diagrams.md)**

Diagram ter-render otomatis di GitHub/GitLab/VS Code, atau dapat di-paste ke [mermaid.live](https://mermaid.live) untuk melihat visualnya.

---

© Masjid Al-Kahfi Cikoneng — Kabupaten Bandung.
