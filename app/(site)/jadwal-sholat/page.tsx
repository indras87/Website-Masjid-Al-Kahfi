"use client";

import { Skeleton } from "@/components/skeleton";
import React, { useState, useEffect } from "react";
import { usePrayerTimes } from "@/hooks/use-prayer-times";
import { computeNextPrayer, computeCurrentPrayer, formatHijri } from "@/lib/prayer-times";
import { JadwalBulananView } from "@/components/jadwal-bulanan-view";
import { JadwalImsakiyahView } from "@/components/jadwal-imsakiyah-view";

/** Halaman jadwal sholat real-time dengan highlight sholat aktif dan simulasi timer iqomah. */
export default function JadwalSholatPage() {
  const { times, loading, source } = usePrayerTimes();
  const [iqomahTime, setIqomahTime] = useState("00:00");
  const [hijri, setHijri] = useState("");
  const [mode, setMode] = useState<"bulanan" | "imsakiyah">("bulanan");

  useEffect(() => {
    setHijri(formatHijri(new Date()));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const next = computeNextPrayer(times, now);
      const currentMinTotal = now.getHours() * 60 + now.getMinutes();
      const diff = next.minutes - currentMinTotal;
      const mLeft = diff < 0 ? 0 : diff;

      let minsRem = 9 - (mLeft % 10);
      let secsRem = 59 - now.getSeconds();
      if (minsRem < 0) minsRem = 0;
      setIqomahTime(
        `${String(minsRem).padStart(2, "0")}:${String(secsRem).padStart(2, "0")}`,
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [times]);

  const current = loading ? null : computeCurrentPrayer(times, new Date());



  return (
    <div className="pb-16">
      <div className="bg-emerald-900 text-white py-16 text-center relative overflow-hidden border-b-4 border-gold-500">
        <div className="absolute inset-0 opacity-15 islamic-pattern"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4">
          <h2 className="font-serif text-4xl font-bold">
            Jadwal Sholat & Ibadah
          </h2>
          <p className="text-gold-300 mt-2 font-medium">
            Data real-time wilayah Cikoneng, Bojongsoang, Kab. Bandung
          </p>
          <p className="text-emerald-100 mt-1 text-sm">
            {new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date())}
            {hijri ? " · " + hijri : ""}
          </p>
          <span className="inline-block mt-3 bg-emerald-900 text-gold-300 px-3 py-1.5 rounded-full text-xs font-mono border border-gold-500/30">
            Sumber: {source === "gps" ? "Lokasi Anda (GPS)" : "Lokasi Masjid (Cikoneng)"}
          </span>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 py-16 space-y-12 print:hidden">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {Object.entries(times).map(([name, time]) => (
            <div
              key={name}
              className={`rounded-xl p-4 text-center border shadow-sm ${name === current?.key ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-900/15" : "bg-white border-gold-100"}`}
            >
              <p
                className={`text-xs uppercase ${name === current?.key ? "text-emerald-800 font-bold tracking-wider" : "text-gray-500 font-semibold"}`}
              >
                {name}
              </p>
              <h4
                className={`text-2xl font-bold mt-2 ${name === current?.key ? "text-emerald-950" : "text-emerald-900"}`}
              >
                {loading ? <Skeleton inline className="h-7 w-16 align-middle" /> : time}
              </h4>
            </div>
          ))}
        </div>
        <div className="bg-emerald-950 text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden border-b-4 border-gold-500 shadow-lg">
          <div className="absolute inset-0 opacity-10 islamic-pattern"></div>
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-gold-300">
                Layanan Alert Adzan & Iqomah
              </h3>
              <p className="text-emerald-50 text-xs sm:text-sm leading-relaxed">
                Fitur otomatisasi jam dinding pintar masjid mengacu pada
                waktu digital di atas. Waktu jeda Iqomah rata-rata diset
                10 menit setelah adzan berkumandang untuk sholat
                rawatib.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="bg-emerald-900 text-gold-300 px-3 py-1.5 rounded-full text-xs font-mono">
                  GMT+07:00 Asia/Jakarta
                </span>
                <span className="bg-emerald-900 text-gold-300 px-3 py-1.5 rounded-full text-xs font-mono">
                  Metode: KEMENAG RI
                </span>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20 text-center">
              <p className="text-xs text-gold-300 uppercase font-semibold tracking-wider">
                Simulasi Timer Iqomah
              </p>
              <div className="font-mono text-4xl sm:text-5xl font-bold text-white my-3">
                {iqomahTime}
              </div>
              <p className="text-xs text-emerald-200">
                Menuju Iqomah Sholat Berikutnya
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Jadwal lengkap: sebulan (default) / imsakiyah — tanpa pindah halaman */}
      <div id="jadwal-lengkap" className="max-w-5xl mx-auto px-4 pb-16 print:max-w-none print:px-0 print:pb-0">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <h3 className="font-serif text-2xl font-bold text-emerald-950">Jadwal Lengkap</h3>
          <div className="print:hidden flex gap-2" role="tablist" aria-label="Pilih jenis jadwal">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "bulanan"}
              onClick={() => setMode("bulanan")}
              className={mode === "bulanan"
                ? "bg-emerald-900 text-gold-300 font-semibold text-xs px-4 py-2 rounded-full"
                : "bg-white border border-emerald-100 text-emerald-800 font-semibold text-xs px-4 py-2 rounded-full hover:bg-emerald-50"}
            >
              Sebulan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "imsakiyah"}
              onClick={() => setMode("imsakiyah")}
              className={mode === "imsakiyah"
                ? "bg-emerald-900 text-gold-300 font-semibold text-xs px-4 py-2 rounded-full"
                : "bg-white border border-emerald-100 text-emerald-800 font-semibold text-xs px-4 py-2 rounded-full hover:bg-emerald-50"}
            >
              Imsakiyah Ramadhan
            </button>
          </div>
        </div>
        {mode === "bulanan" ? <JadwalBulananView /> : <JadwalImsakiyahView />}
      </div>
    </div>
  );
}
