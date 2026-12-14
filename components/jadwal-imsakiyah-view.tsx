"use client";

import { SkeletonTable } from "@/components/skeleton";
import React, { useEffect, useState } from "react";
import { JadwalTabel } from "@/components/jadwal-tabel";
import { aladhanRamadhanUrl, mapAladhanCalendarDay, tahunRamadhan, tanggalKeDate, type JadwalHarian } from "@/lib/prayer-times";

/** Tampilan jadwal imsakiyah Ramadhan — tertanam di halaman jadwal-sholat. */
export function JadwalImsakiyahView() {
  const [tahun, setTahun] = useState(() => tahunRamadhan(new Date()));
  const [rows, setRows] = useState<JadwalHarian[] | null>(null);
  const [error, setError] = useState(false);
  const [coba, setCoba] = useState(0);

  useEffect(() => {
    let batal = false;
    setRows(null);
    setError(false);
    fetch(aladhanRamadhanUrl(tahun))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((json) => { if (!batal) setRows((json?.data ?? []).map(mapAladhanCalendarDay)); })
      .catch(() => { if (!batal) setError(true); });
    return () => { batal = true; };
  }, [tahun, coba]);

  const judul = "Jadwal Imsakiyah Ramadhan " + tahun + " H";
  const subjudul = rows?.length
    ? tanggalKeDate(rows[0].tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }) +
      " – " +
      tanggalKeDate(rows[rows.length - 1].tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })
    : "";

  return (
    <div>
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
        <button type="button" onClick={() => setTahun((t) => t - 1)} aria-label="Tahun Hijriah sebelumnya" className="px-3 py-2 rounded-lg border border-emerald-100 bg-white text-emerald-900 hover:bg-emerald-50">‹</button>
        <span className="px-2 py-2 font-semibold text-emerald-950" aria-live="polite">Ramadhan {tahun} H</span>
        <button type="button" onClick={() => setTahun((t) => t + 1)} aria-label="Tahun Hijriah berikutnya" className="px-3 py-2 rounded-lg border border-emerald-100 bg-white text-emerald-900 hover:bg-emerald-50">›</button>
      </div>

      {error && (
        <p role="alert" className="text-red-600">
          Jadwal belum bisa dimuat. Periksa koneksi internet.{" "}
          <button type="button" onClick={() => setCoba((n) => n + 1)} className="underline font-semibold">Coba lagi</button>
        </p>
      )}
      {!rows && !error && <SkeletonTable rows={14} cols={10} />}
      {rows && <JadwalTabel judul={judul} subjudul={subjudul} rows={rows} ramadhan />}
    </div>
  );
}
