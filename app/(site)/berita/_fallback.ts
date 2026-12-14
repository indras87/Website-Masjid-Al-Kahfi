"use client";

// Data berita contoh: dipakai daftar berita bila API kosong/gagal, dan halaman detail berita fallback.

export const FALLBACK_GALERI = [
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800",
  "https://images.unsplash.com/photo-1576402187878-974f70c890a5?auto=format&fit=crop&q=80&w=800",
  "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800",
  "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&q=80&w=800",
];

export const FALLBACK_BERITA = [
  {
    slug: "penyaluran-sembako-rutin-bulanan-janda-lansia-dhuafa",
    author: "Admin Sosial",
    galeri: [FALLBACK_GALERI[0], FALLBACK_GALERI[1], FALLBACK_GALERI[2], FALLBACK_GALERI[3]],
    img: FALLBACK_GALERI[0],
    tag: "Sosial",
    title:
      "Penyaluran Sembako Rutin Bulanan Bagi Janda dan Lansia Dhuafa Cikoneng",
    desc: "Berkat kerjasama para muhsinin dan Baitul Mal Al-Kahfi, pekan lalu dKM telah berhasil mendistribusikan sebanyak 45 paket kebutuhan pokok untuk mengurangi beban perekonomian dhuafa di RT 03 dan RT 04 Cikoneng. Agenda rutin bulanan ini diharapkan mampu meringankan belanja sembako bulanan mereka di tengah inflasi harga sembako daerah Kabupaten Bandung. Pembagian berjalan dengan santun berkat bantuan para pemuda karang taruna dan panitia ikhwan DKM Al-Kahfi.",
    content: "<p>Berkat kerjasama para muhsinin dan Baitul Mal Al-Kahfi, pekan lalu dKM telah berhasil mendistribusikan sebanyak 45 paket kebutuhan pokok untuk mengurangi beban perekonomian dhuafa di RT 03 dan RT 04 Cikoneng.</p><p>Agenda rutin bulanan ini diharapkan mampu meringankan belanja sembako bulanan mereka di tengah inflasi harga sembako daerah Kabupaten Bandung. Pembagian berjalan dengan santun berkat bantuan para pemuda karang taruna dan panitia ikhwan DKM Al-Kahfi.</p>",
    date: "15 Juni 2026",
    color: "bg-emerald-50 text-emerald-800",
  },
  {
    slug: "sinergi-pemuda-cikoneng-bersih-bersih-masjid",
    author: "Admin Masjid",
    galeri: [FALLBACK_GALERI[1], FALLBACK_GALERI[2], FALLBACK_GALERI[3], FALLBACK_GALERI[0]],
    img: FALLBACK_GALERI[1],
    tag: "Kebersihan",
    title:
      "Sinergi Pemuda Cikoneng dalam Agenda Bersih-bersih Masjid dan Saluran",
    desc: "DKM Al-Kahfi menggerakkan kerja bakti bersama puluhan pemuda lingkungan. Pembersihan difokuskan ke karpet utama ruang shalat serta parit luar guna mengantisipasi banjir genangan musim penghujan. Selain melatih kebersamaan antar warga dan pemuda, kebersihan fasilitas umum tempat beribadah diyakini membawa berkah ukhuwah serta menciptakan kenyamanan ekstra bagi para jamaah yang sholat.",
    content: "<p>DKM Al-Kahfi menggerakkan kerja bakti bersama puluhan pemuda lingkungan. Pembersihan difokuskan ke karpet utama ruang shalat serta parit luar guna mengantisipasi banjir genangan musim penghujan.</p><p>Selain melatih kebersamaan antar warga dan pemuda, kebersihan fasilitas umum tempat beribadah diyakini membawa berkah ukhuwah serta menciptakan kenyamanan ekstra bagi para jamaah yang sholat.</p>",
    date: "08 Juni 2026",
    color: "bg-gold-50 text-gold-800",
  },
  {
    slug: "kajian-akbar-keluarga-sakinah-tahun-baru-hijriyah",
    author: "Admin Tarbiyah",
    galeri: [FALLBACK_GALERI[2], FALLBACK_GALERI[3], FALLBACK_GALERI[0], FALLBACK_GALERI[1]],
    img: FALLBACK_GALERI[2],
    tag: "Tarbiyah",
    title: "Kajian Akbar Keluarga Sakinah Sambut Tahun Baru Hijriyah",
    desc: "Kajian spesial yang diselenggarakan DKM dihadiri oleh ratusan ibu-ibu dan bapak-bapak Cikoneng. Menghadirkan narasumber utama Dr. KH. Mulyana membahas cara membangun keharmonisan rumah tangga di tengah tantangan teknologi modern yang melingkupi keseharian anak-anak zaman sekarang.",
    content: "<p>Kajian spesial yang diselenggarakan DKM dihadiri oleh ratusan ibu-ibu dan bapak-bapak Cikoneng. Menghadirkan narasumber utama Dr. KH. Mulyana membahas cara membangun keharmonisan rumah tangga di tengah tantangan teknologi modern yang melingkupi keseharian anak-anak zaman sekarang.</p>",
    date: "01 Juni 2026",
    color: "bg-emerald-50 text-emerald-800",
  },
];
