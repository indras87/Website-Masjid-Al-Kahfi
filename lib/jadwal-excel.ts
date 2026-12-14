"use client";

import { formatHijri, tanggalKeDate, type JadwalHarian } from "@/lib/prayer-times";

type OpsiExcel = {
  judul: string;      // mis. "Jadwal Sholat Desember 2026"
  subjudul: string;   // mis. "21 Jumadilakhir 1448 H - 21 Rajab 1448 H"
  rows: JadwalHarian[];
  ramadhan?: boolean; // true -> kolom "Ramadhan ke-"
};

const KOLOM = ["imsak", "subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"] as const;
const LABEL: Record<(typeof KOLOM)[number], string> = {
  imsak: "Imsak", subuh: "Subuh", terbit: "Terbit", dzuhur: "Dzuhur", ashar: "Ashar", maghrib: "Maghrib", isya: "Isya",
};

const EMERALD = "FF064E3B";
const EMERALD_MUDA = "FFECFDF5";
const GOLD = "FFFEF3C7";
const ABU = "FF6B7280";

/** Membuat file .xlsx jadwal yang bisa diedit dan langsung dicetak satu halaman A4 dari Excel. */
export async function unduhJadwalExcel({ judul, subjudul, rows, ramadhan }: OpsiExcel) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Website Masjid Al-Kahfi Cikoneng";

  const ws = wb.addWorksheet("Jadwal", {
    views: [{ state: "frozen", ySplit: 5 }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      horizontalCentered: true,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
    },
  });

  const jumlahKolom = (ramadhan ? 1 : 0) + 2 + KOLOM.length;

  // ---- Baris judul ----
  const baris1 = ws.getRow(1);
  baris1.getCell(1).value = "Masjid Al-Kahfi Cikoneng";
  baris1.getCell(1).font = { bold: true, size: 10, color: { argb: "FF047857" } };
  const baris2 = ws.getRow(2);
  baris2.getCell(1).value = judul;
  baris2.getCell(1).font = { bold: true, size: 14 };
  const baris3 = ws.getRow(3);
  baris3.getCell(1).value = subjudul + " · Kab. Bandung · Metode Kemenag RI · Mazhab Syafi'i";
  baris3.getCell(1).font = { size: 10, color: { argb: ABU } };
  ws.getRow(4).height = 6; // spacer

  // ---- Header tabel ----
  const header = ws.getRow(5);
  const headJudul: string[] = [];
  if (ramadhan) headJudul.push("Ramadhan");
  headJudul.push("Tanggal", "Hijriah");
  for (const k of KOLOM) headJudul.push(LABEL[k]);
  headJudul.forEach((t, i) => {
    const c = header.getCell(i + 1);
    c.value = t;
    c.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD } };
    c.alignment = { horizontal: t === "Tanggal" || t === "Hijriah" || t === "Ramadhan" ? "left" : "center" };
    c.border = {
      top: { style: "thin" }, left: { style: "thin" },
      bottom: { style: "thin" }, right: { style: "thin" },
    };
  });
  header.height = 20;

  // ---- Baris data ----
  rows.forEach((r, idx) => {
    const d = tanggalKeDate(r.tanggal);
    const jumat = d.getUTCDay() === 5;
    const baris = ws.getRow(6 + idx);
    const nilai: (string | number)[] = [];
    if (ramadhan) nilai.push(idx + 1);
    nilai.push(
      d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" }),
      formatHijri(d),
    );
    for (const k of KOLOM) nilai.push(r[k]);

    nilai.forEach((v, i) => {
      const c = baris.getCell(i + 1);
      c.value = v;
      c.font = { size: 9, bold: jumat };
      if (i >= (ramadhan ? 3 : 2)) c.alignment = { horizontal: "center" };
      c.border = {
        top: { style: "hair" }, left: { style: "hair" },
        bottom: { style: "hair" }, right: { style: "hair" },
      };
      if (idx % 2 === 0) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_MUDA } };
    });
  });

  // ---- Disclaimer ----
  const foot = ws.getRow(6 + rows.length + 1);
  foot.getCell(1).value =
    "Lokasi Masjid Al-Kahfi Cikoneng, Kab. Bandung (-6,9856; 107,6589) · Metode Kemenag RI · Mazhab Syafi'i · Sumber: aladhan.com. " +
    "Imsak = Subuh - 10 menit. Tanggal Hijriah perkiraan (Umm al-Qura); awal Ramadhan, Syawal, dan Dzulhijjah mengikuti sidang isbat Kemenag.";
  foot.getCell(1).font = { size: 7, color: { argb: ABU }, italic: true };
  ws.mergeCells(foot.number, 1, foot.number, jumlahKolom);

  // ---- Lebar kolom ----
  if (ramadhan) ws.getColumn(1).width = 10;
  ws.getColumn(ramadhan ? 2 : 1).width = 21; // Tanggal
  ws.getColumn(ramadhan ? 3 : 2).width = 23; // Hijriah
  for (let i = 0; i < KOLOM.length; i++) {
    ws.getColumn((ramadhan ? 4 : 3) + i).width = 9;
  }

  // ---- Unduh ----
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const namaFile =
    judul
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") + ".xlsx";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFile;
  a.click();
  URL.revokeObjectURL(url);
}
