"use client";

import React, { useState } from "react";
import { formatHijri, tanggalKeDate, type JadwalHarian } from "@/lib/prayer-times";
import { unduhJadwalExcel } from "@/lib/jadwal-excel";

type Props = {
  judul: string;          // mis. "Jadwal Sholat Desember 2026"
  subjudul: string;       // mis. "21 Jumadilakhir 1448 H - 21 Rajab 1448 H"
  rows: JadwalHarian[];
  ramadhan?: boolean;     // true -> tambah kolom "Ramadhan ke-"
};

const KOLOM = ["imsak", "subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"] as const;
const LABEL: Record<(typeof KOLOM)[number], string> = {
  imsak: "Imsak", subuh: "Subuh", terbit: "Terbit", dzuhur: "Dzuhur", ashar: "Ashar", maghrib: "Maghrib", isya: "Isya",
};

function hariIni(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()); // YYYY-MM-DD
}

/** Tabel jadwal sholat harian (bulanan/imsakiyah), siap dicetak A4. */
export function JadwalTabel({ judul, subjudul, rows, ramadhan }: Props) {
  const today = hariIni();
  const [mengunduh, setMengunduh] = useState(false);

  /** Mengunduh jadwal sebagai file Excel yang bisa diedit dan dicetak satu halaman. */
  async function unduh() {
    setMengunduh(true);
    try {
      await unduhJadwalExcel({ judul, subjudul, rows, ramadhan });
    } finally {
      setMengunduh(false);
    }
  }
  return (
    <section className="print:break-inside-avoid">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4 print:mb-1 print:gap-1">
        <div>
          <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider print:text-[7pt]">Masjid Al-Kahfi Cikoneng</p>
          <h2 className="font-serif text-2xl font-bold text-emerald-950 print:text-[12pt] print:leading-tight">{judul}</h2>
          <p className="text-sm text-gray-600 print:text-[7.5pt] print:leading-tight">{subjudul}</p>
        </div>
        <button
          type="button"
          onClick={unduh}
          disabled={mengunduh}
          className="print:hidden bg-emerald-900 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-emerald-800 disabled:opacity-60"
        >
          {mengunduh ? "Menyiapkan…" : "Unduh Excel (.xlsx)"}
        </button>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full text-sm print:text-[7.5pt] border-collapse">
          <thead>
            <tr className="bg-emerald-900 text-white print:bg-transparent print:text-black print:border-b print:border-black">
              {ramadhan && <th scope="col" className="px-2 py-2 text-left print:px-1 print:py-[1px]">Ramadhan</th>}
              <th scope="col" className="px-2 py-2 text-left print:px-1 print:py-[1px]">Tanggal</th>
              <th scope="col" className="px-2 py-2 text-left print:px-1 print:py-[1px]">Hijriah</th>
              {KOLOM.map((k) => (
                <th key={k} scope="col" className="px-2 py-2 text-center print:px-1 print:py-[1px]">{LABEL[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const d = tanggalKeDate(r.tanggal);
              const jumat = d.getUTCDay() === 5;
              const isToday = r.tanggal === today;
              return (
                <tr
                  key={r.tanggal}
                  aria-current={isToday ? "date" : undefined}
                  className={`border-b border-gray-200 print:border-gray-400 ${isToday ? "bg-gold-100 font-bold" : i % 2 ? "bg-white" : "bg-emerald-50/40"} ${jumat ? "font-semibold" : ""}`}
                >
                  {ramadhan && <td className="px-2 py-1.5 print:px-1 print:py-[1px]">{i + 1}</td>}
                  <td className="px-2 py-1.5 whitespace-nowrap print:px-1 print:py-[1px] print:leading-[1.15]">
                    {d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" })}
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap print:px-1 print:py-[1px] print:leading-[1.15]">{formatHijri(d)}</td>
                  {KOLOM.map((k) => (
                    <td key={k} className="px-2 py-1.5 text-center font-mono tabular-nums print:px-1 print:py-[1px] print:leading-[1.15]">{r[k]}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500 print:mt-1 print:text-[6pt] print:leading-tight">
        Lokasi Masjid Al-Kahfi Cikoneng, Kab. Bandung (−6,9856; 107,6589) · Metode Kemenag RI · Mazhab Syafi&apos;i · Sumber: aladhan.com.
        Imsak = Subuh − 10 menit. Tanggal Hijriah perkiraan (Umm al-Qura); awal Ramadhan, Syawal, dan Dzulhijjah mengikuti sidang isbat Kemenag.
      </p>
    </section>
  );
}
