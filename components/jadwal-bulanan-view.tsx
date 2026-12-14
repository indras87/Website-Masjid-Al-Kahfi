"use client";

import { SkeletonTable } from "@/components/skeleton";
import React, { useEffect, useState } from "react";
import { JadwalTabel } from "@/components/jadwal-tabel";
import { aladhanBulananUrl, mapAladhanCalendarDay, formatHijri, tanggalKeDate, type JadwalHarian } from "@/lib/prayer-times";

function bulanSekarang(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date());
}

function geserBulan(bulan: string, delta: number): string {
  const [y, m] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
}

/** Tampilan jadwal sholat satu bulan Masehi — tertanam di halaman jadwal-sholat. */
export function JadwalBulananView() {
  const [bulan, setBulan] = useState(bulanSekarang());
  const [rows, setRows] = useState<JadwalHarian[] | null>(null);
  const [error, setError] = useState(false);
  const [coba, setCoba] = useState(0);

  useEffect(() => {
    let batal = false;
    setRows(null);
    setError(false);
    const [y, m] = bulan.split("-").map(Number);
    fetch(aladhanBulananUrl(y, m))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((json) => { if (!batal) setRows((json?.data ?? []).map(mapAladhanCalendarDay)); })
      .catch(() => { if (!batal) setError(true); });
    return () => { batal = true; };
  }, [bulan, coba]);

  const [y, m] = bulan.split("-").map(Number);
  const judul = "Jadwal Sholat " + new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
  const subjudul = rows?.length
    ? formatHijri(tanggalKeDate(rows[0].tanggal)) + " – " + formatHijri(tanggalKeDate(rows[rows.length - 1].tanggal))
    : "";

  return (
    <div>
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
        <button type="button" onClick={() => setBulan(geserBulan(bulan, -1))} aria-label="Bulan sebelumnya" className="px-3 py-2 rounded-lg border border-emerald-100 bg-white text-emerald-900 hover:bg-emerald-50">‹</button>
        <input type="month" value={bulan} onChange={(e) => e.target.value && setBulan(e.target.value)} aria-label="Pilih bulan" className="border border-emerald-100 rounded-lg px-3 py-2 text-sm" />
        <button type="button" onClick={() => setBulan(geserBulan(bulan, 1))} aria-label="Bulan berikutnya" className="px-3 py-2 rounded-lg border border-emerald-100 bg-white text-emerald-900 hover:bg-emerald-50">›</button>
      </div>

      {error && (
        <p role="alert" className="text-red-600">
          Jadwal belum bisa dimuat. Periksa koneksi internet.{" "}
          <button type="button" onClick={() => setCoba((n) => n + 1)} className="underline font-semibold">Coba lagi</button>
        </p>
      )}
      {!rows && !error && <SkeletonTable rows={14} cols={9} />}
      {rows && <JadwalTabel judul={judul} subjudul={subjudul} rows={rows} />}
    </div>
  );
}
