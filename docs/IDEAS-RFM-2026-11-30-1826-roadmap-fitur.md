# Roadmap Ide Fitur — Website Masjid Al-Kahfi Cikoneng

| Field | Value |
|---|---|
| **Doc ID** | `IDEAS-RFM-2026-11-30` |
| **Dibuat** | 2026-11-30 18:26 WIB |
| **Tipe** | Dokumen ide & prioritas (bukan spesifikasi teknis) |
| **Status** | Disetujui untuk 4 item pertama (lihat §5). Progres: item 3 (Mode TV) dan item 4 (Jadwal sebulan + imsakiyah) selesai 2026-12-14; item 1–2 belum dikerjakan |
| **Basis analisis** | Kode di branch `main` per commit `dd55d4a` |

---

## 1. Ringkasan kondisi project saat ini

Website Masjid Al-Kahfi adalah satu aplikasi **Next.js 15 (App Router) + PostgreSQL (Drizzle ORM) + Better Auth**, di-deploy ke Dokku. Ada dua sisi:

- **Situs publik** (`app/(site)/*`): beranda, tentang, jadwal sholat (Aladhan API, metode Kemenag), Al-Qur'an + murottal (equran.id), kegiatan, berita, galeri, kontak, donasi (rekening + QRIS), campaign galang dana, pendaftaran donatur tetap, tabungan qurban, dan game Kebun Barokah.
- **Admin CMS** (`app/admin/(protected)/*`): kelola konten, akuntansi kas (akun kas, kategori, transaksi, ringkasan, grafik), verifikasi donasi campaign, donatur tetap, tabungan qurban, pengaturan running text & target operasional, kelola user.

Data yang sudah tersedia dan belum dimanfaatkan penuh:

| Data | Tabel | Belum dimanfaatkan untuk |
|---|---|---|
| Buku kas lengkap | `akun_kas`, `akuntansi_kategori`, `akuntansi_transaksi` | Laporan transparansi untuk jamaah |
| Jadwal sholat harian | (Aladhan, client) | Jadwal bulanan, imsakiyah, layar TV |
| Persetujuan WA donatur | `donatur_tetap.setuju*` | Pengingat & laporan otomatis |
| Shohibul qurban | `qurban_shohibul` | Pengelolaan hari H (kelompok sapi, kupon daging) |
| Ustadz di kegiatan | `kegiatan.ust` | Arsip kajian per ustadz |

---

## 2. Temuan keamanan (wajib diperbaiki sebelum fitur baru)

| # | Temuan | Dampak | Bukti |
|---|---|---|---|
| S1 | Pendaftaran publik Better Auth **tidak ditutup**; role default `admin`; `autoSignIn: true` | Siapa pun bisa `POST /api/auth/sign-up/email` lalu langsung masuk `/admin` sebagai admin | `lib/auth.ts` tidak punya `disableSignUp`; layout admin hanya cek "ada sesi" |
| S2 | `POST /api/email` tanpa login | Akun Resend masjid bisa dipakai siapa saja untuk kirim email (spam/phishing atas nama masjid) | `app/api/email/route.ts`; tidak dipanggil dari kode mana pun |
| S3 | Mutasi tanpa guard 401 | Orang anonim bisa tambah/ubah/hapus pengurus, fasilitas, dan profil masjid | `app/api/pengurus/*`, `app/api/fasilitas/*`, `app/api/profil/route.ts` (terlewat di commit `e0524e1`) |
| S4 | Tanpa rate limit / CAPTCHA di form publik | Spam pendaftaran donatur/qurban/donasi | Form `donatur-tetap`, `tabungan-qurban`, `campaign-donasi` |
| S5 | File upload disimpan di filesystem container | Foto bisa hilang saat redeploy bila Dokku tidak memasang volume | `app/api/upload/route.ts` menulis ke `public/uploads` |

S1–S3 dikerjakan di **PLAN-SEC**. S4–S5 dicatat sebagai pekerjaan lanjutan.

---

## 3. Daftar ide fitur

Skala usaha: **S** ≤ 1 hari, **M** 2–3 hari, **L** ≥ 1 minggu (untuk 1 programmer junior).

### A. Unggulan

#### 1. Laporan Kas Terbuka — usaha S, dampak tinggi
- **Masalah:** jamaah tidak bisa melihat ke mana infaq digunakan. Data akuntansi lengkap, tapi hanya untuk admin.
- **Solusi:** halaman publik `/laporan-kas`: saldo kas saat ini, pemasukan & pengeluaran per bulan, grafik per kategori, grafik 12 bulan, perbandingan dengan kebutuhan operasional bulanan.
- **Privasi:** hanya angka agregat. Keterangan transaksi, foto bukti, dan nama admin tidak pernah dikirim ke publik.
- **Plan:** `PLAN-LKT`.

#### 2. Mode TV Masjid — usaha S–M, dampak tinggi
- **Masalah:** masjid butuh jam digital/papan informasi; kartu "Simulasi Timer Iqomah" di `/jadwal-sholat` saat ini palsu (modulo 10 menit).
- **Solusi:** halaman layar penuh `/tv` untuk TV/monitor di masjid: jam besar, tanggal Masehi & Hijriah, hitung mundur adzan → iqomah → layar "sholat sedang berlangsung", mode khusus Jum'at, slide kegiatan & campaign, running text.
- **Bonus:** mengganti simulasi palsu di `/jadwal-sholat` dengan hitung mundur sungguhan.
- **Plan:** `PLAN-TVM`.

#### 3. PWA + notifikasi adzan — usaha M
- Website bisa di-install di HP (manifest + service worker), notifikasi adzan, pengingat kajian, kabar campaign baru (Web Push).
- Catatan: iOS hanya mendukung Web Push bila PWA sudah di-install ke home screen.

#### 4. Pengingat WhatsApp donatur tetap — usaha M
- Persetujuan WA sudah dikumpulkan di `donatur_tetap` tapi belum ada pengirim.
- Pengingat di tanggal bayar, laporan bulanan, kuitansi digital setelah donasi campaign diverifikasi.
- Butuh WA gateway (Fonnte/Wablas/WA Cloud API) + cron (Dokku cron atau GitHub Actions schedule).

### B. Ibadah & kalender

#### 5. Jadwal sholat sebulan + imsakiyah Ramadhan + tanggal Hijriah — usaha S
- Tabel jadwal sebulan dan jadwal imsakiyah 29/30 hari Ramadhan, bisa dicetak atau disimpan sebagai PDF (lewat dialog cetak browser).
- Data dari Aladhan (`/v1/calendar` dan `/v1/hijriCalendar`), tanggal Hijriah dari kalender bawaan browser (Umm al-Qura).
- **Plan:** `PLAN-JSB`.

#### 6. Jadwal imam, khatib Jum'at, muadzin — usaha S–M
- Tabel petugas per tanggal; tampil di beranda dan Mode TV ("Khatib Jum'at ini: ...").

#### 7. Kalkulator zakat + pencatatan zakat fitrah — usaha M
- Kalkulator zakat maal/penghasilan (nisab dari harga emas yang diisi admin).
- Pencatatan muzakki, jumlah jiwa, beras/uang, dan distribusi ke mustahik saat Ramadhan.

### C. Qurban

#### 8. Pengelolaan hari H qurban — usaha M
- Lanjutan dari Tabungan Qurban: pembagian kelompok sapi (7 shohibul), status hewan, daftar penerima, kupon daging ber-QR yang dipindai saat pembagian.

### D. Komunitas & pendidikan

| # | Ide | Usaha | Catatan |
|---|---|---|---|
| 9 | Arsip kajian (video YouTube/audio) dengan filter ustadz & tema | S–M | Embed YouTube, tanpa hosting video sendiri |
| 10 | Pendaftaran TPA/TPQ + progres santri (iqro/hafalan) | L | Butuh akun orang tua → keputusan auth terpisah |
| 11 | Peminjaman fasilitas (aula, ambulans) dengan kalender & persetujuan | M | |
| 12 | Leaderboard Kebun Barokah di server + lomba bulanan | S | Butuh anti-curang sederhana |

### E. Fondasi teknis

| # | Ide | Usaha | Catatan |
|---|---|---|---|
| 13 | SEO (sitemap, robots, metadata per halaman, Open Graph) | M | Plan sudah ada: `docs/superpowers/plans/2026-07-13-seo-optimization.md`, belum dikerjakan |
| 14 | Pembayaran QRIS otomatis (Midtrans/Xendit) | M–L | Mengurangi verifikasi manual bukti transfer |
| 15 | Penyimpanan upload permanen (Dokku volume atau object storage) | S | Lihat S5 |

---

## 4. Matriks prioritas

```
Dampak
tinggi │  1 Laporan Kas   2 Mode TV      3 PWA
       │  5 Jadwal Bulan  4 WA reminder  14 QRIS
       │  S-fixes         8 Qurban H
sedang │  6 Petugas       7 Zakat        13 SEO
       │  12 Leaderboard  9 Arsip kajian 11 Booking
rendah │                                 10 TPA
       └──────────────────────────────────────────
          kecil (S)       sedang (M)     besar (L)   Usaha
```

---

## 5. Urutan kerja yang disetujui

| Urutan | Plan | File | Status |
|---|---|---|---|
| 1 | Perbaikan keamanan S1–S3 | `docs/PLAN-SEC-2026-11-30-1826-perbaikan-keamanan.md` | Belum dikerjakan |
| 2 | Laporan Kas Terbuka (#1) | `docs/PLAN-LKT-2026-11-30-1826-laporan-kas-terbuka.md` | Belum dikerjakan |
| 3 | Mode TV Masjid (#2) | `docs/PLAN-TVM-2026-11-30-1826-mode-tv-masjid.md` | ✅ Selesai 2026-12-14 (dikerjakan sebelum SEC; lihat PLAN-TVM §10) |
| 4 | Jadwal sebulan + imsakiyah + Hijriah (#5) | `docs/PLAN-JSB-2026-11-30-1826-jadwal-bulanan-imsakiyah.md` | ✅ Selesai 2026-12-14 (dengan deviasi, lihat PLAN-JSB §9) |

Rencana awal: kerjakan berurutan, dan PLAN-JSB memakai `formatHijri` dari PLAN-TVM. **Realisasi:** PLAN-JSB dikerjakan lebih dulu, sehingga `formatHijri` dan `HIJRI_OFFSET_DAYS` kini sudah ada di `lib/prayer-times.ts`; PLAN-TVM tinggal memakainya (lihat catatan di PLAN-TVM Langkah 1).

## 6. Pertanyaan terbuka untuk pengurus DKM

1. Apakah DKM setuju laporan kas (angka agregat) dibuka ke publik? (PLAN-LKT berasumsi **ya**.)
2. Durasi jeda iqomah per waktu sholat (PLAN-TVM memakai Subuh 10, Dzuhur 10, Ashar 10, Maghrib 7, Isya 10 menit).
3. Perangkat TV: smart TV dengan browser, atau mini PC/STB Android + Chrome? (Rekomendasi: mini PC/STB + Chrome mode kiosk.)
4. Apakah tanggal Hijriah perlu digeser ±1 hari mengikuti sidang isbat Kemenag? (Ada konstanta `HIJRI_OFFSET_DAYS`.)
