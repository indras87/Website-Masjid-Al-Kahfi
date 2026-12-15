"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { usePrayerTimes } from "@/hooks/use-prayer-times";
import {
  computeTvPhase,
  computeCurrentPrayer,
  formatCountdown,
  formatHijri,
  type PrayerTimes,
} from "@/lib/prayer-times";
import { DEFAULT_RUNNING_TEXT } from "@/lib/cms/settings";
import { isUrlGambar } from "@/lib/url-gambar";

const LABEL: Record<keyof PrayerTimes, string> = {
  subuh: "Subuh", terbit: "Terbit", dzuhur: "Dzuhur", ashar: "Ashar", maghrib: "Maghrib", isya: "Isya",
};
const SLIDE_MS = 12_000;
const REFRESH_MS = 10 * 60_000;

type Slide = { judul: string; isi: string; img?: string | null; progres?: number };

/** Layar informasi masjid untuk TV: jam, fase adzan/iqomah, jadwal, slide, running text. */
export default function TvPage() {
  const { times } = usePrayerTimes({ gps: false });
  const [now, setNow] = useState<Date | null>(null); // null sampai mount → hindari hydration mismatch
  const [slides, setSlides] = useState<Slide[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [runningText, setRunningText] = useState(DEFAULT_RUNNING_TEXT);
  const [fullscreen, setFullscreen] = useState(false);

  // Detak jam
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Muat ulang tiap 00:05 → jadwal hari baru + versi deploy terbaru
  useEffect(() => {
    const n = new Date();
    const besok = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 5, 0);
    const t = setTimeout(() => window.location.reload(), besok.getTime() - n.getTime());
    return () => clearTimeout(t);
  }, []);

  // Cegah layar tidur (didukung Chrome/Edge; diabaikan bila tidak didukung)
  useEffect(() => {
    let lock: any = null;
    const minta = async () => {
      try { lock = await (navigator as any).wakeLock?.request("screen"); } catch { /* abaikan */ }
    };
    minta();
    const onVis = () => { if (document.visibilityState === "visible") minta(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock?.release?.(); };
  }, []);

  // Konten slide & running text, refresh tiap 10 menit
  useEffect(() => {
    const muat = async () => {
      const ambil = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const [keg, camp, peng] = await Promise.all([ambil("/api/kegiatan"), ambil("/api/campaign"), ambil("/api/pengaturan")]);
      const s: Slide[] = [
        ...(Array.isArray(keg) ? keg : [])
          .filter((k: any) => k.status === "Aktif")
          .map((k: any) => ({ judul: k.title, isi: `${k.time} · ${k.ust}`, img: k.img })),
        ...(Array.isArray(camp) ? camp : [])
          .filter((c: any) => c.status === "aktif")
          .map((c: any) => ({ judul: c.judul, isi: c.deskripsiSingkat, img: c.img, progres: c.progres?.persentase ?? 0 })),
      ];
      // Bila jaringan putus, pertahankan slide & running text yang sudah termuat.
      if (s.length) setSlides(s);
      if (typeof peng?.running_text === "string" && peng.running_text.trim()) setRunningText(peng.running_text);
    };
    muat();
    const t = setInterval(muat, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  // Putar slide
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(t);
  }, [slides.length]);

  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  if (!now) return <div className="h-screen bg-emerald-950" />;

  const phase = computeTvPhase(times, now);
  const current = computeCurrentPrayer(times, now);
  const slide = slides.length ? slides[slideIdx % slides.length] : null;
  const isJumat = now.getDay() === 5;

  if (phase.kind === "sholat") {
    return (
      <main className="h-screen w-screen bg-black text-white flex flex-col items-center justify-center text-center cursor-none select-none px-[6vw]">
        <p className="font-serif text-[7vw] font-bold leading-tight text-gold-300">
          Sholat {phase.name} sedang berlangsung
        </p>
        <p className="mt-[3vh] text-[3.2vw] leading-snug text-white/80">
          Luruskan dan rapatkan shaf · Mohon nonaktifkan HP
        </p>
      </main>
    );
  }

  const tampilSlide = slide && (
    <motion.div
      key={slideIdx}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col"
    >
      {isUrlGambar(slide.img) ? (
        // eslint-disable-next-line @next/next/no-img-element -- dimensi remote tidak diketahui
        <img src={slide.img} alt="" className="h-[48%] w-full object-cover" />
      ) : (
        <div className="h-[48%] w-full bg-emerald-900 flex items-center justify-center text-[5vw] text-gold-300/40 font-serif">
          الكهف
        </div>
      )}
      <div className="flex-1 min-h-0 p-[1.6vw] flex flex-col gap-[0.8vw]">
        <h3 className="font-serif text-[2.6vw] font-bold leading-tight text-gold-300 line-clamp-2">{slide.judul}</h3>
        <p className="text-[1.7vw] leading-snug text-white/85 line-clamp-3">{slide.isi}</p>
        {slide.progres != null && (
          <div className="mt-auto">
            <div className="h-[1.2vw] w-full rounded-full bg-white/15 overflow-hidden">
              <div className="h-full bg-gold-500" style={{ width: `${slide.progres}%` }} />
            </div>
            <p className="mt-[0.4vw] text-[1.5vw] font-semibold text-gold-300 tabular-nums">{slide.progres}% terkumpul</p>
          </div>
        )}
      </div>
    </motion.div>
  );

  return (
    <main className="h-screen w-screen overflow-hidden bg-emerald-950 text-white flex flex-col cursor-none select-none">
      {/* BARIS ATAS: logo + nama masjid | tanggal Masehi & Hijriah | jam besar */}
      <header className="h-[17vh] px-[2.5vw] flex items-center justify-between gap-[2vw] border-b-4 border-gold-500">
        <div className="flex items-center gap-[1.5vw] min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statis */}
          <img src="/logo.png" alt="" className="h-[11vh] w-auto shrink-0 rounded-xl bg-white p-[0.8vh]" />
          <div className="min-w-0">
            <p className="font-serif text-[2.4vw] font-bold leading-tight truncate">Masjid Al-Kahfi Cikoneng</p>
            <p className="text-[1.6vw] leading-tight text-gold-300">
              {now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="text-[1.6vw] leading-tight text-emerald-100">{formatHijri(now)}</p>
          </div>
        </div>
        <p className="font-mono tabular-nums text-[8vw] font-bold leading-none text-gold-300">
          {now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(/\./g, ":")}
        </p>
      </header>

      {/* TENGAH: panel fase (±60%) + slide (±40%) */}
      <section className="flex-1 min-h-0 flex gap-[1.5vw] p-[1.5vw]">
        <div
          className={`w-[60%] rounded-3xl flex flex-col items-center justify-center text-center px-[2vw] ${
            phase.kind === "iqomah" ? "bg-gold-500 text-emerald-950" : "bg-emerald-900/70 border-2 border-gold-500/40"
          }`}
        >
          {phase.kind === "menunggu" && (
            <>
              <p className="text-[3.2vw] font-semibold text-gold-300">
                Menuju {isJumat && phase.key === "dzuhur" ? "Jum'at" : phase.name}
              </p>
              <p className="font-mono tabular-nums text-[7vw] font-bold leading-none mt-[1vh]">{formatCountdown(phase.secondsLeft)}</p>
            </>
          )}
          {phase.kind === "iqomah" && (
            <>
              <p className="text-[3.6vw] font-bold uppercase tracking-wide">Iqomah {phase.name}</p>
              <p className="font-mono tabular-nums text-[9vw] font-extrabold leading-none mt-[1vh]">{formatCountdown(phase.secondsLeft)}</p>
            </>
          )}
          {phase.kind === "jumat" && (
            <>
              <p className="font-serif text-[5.5vw] font-bold text-gold-300 leading-tight">Khutbah Jum&apos;at</p>
              <p className="text-[2.6vw] mt-[1.5vh] text-white/85 leading-snug">Mohon tidak berbicara saat khatib berkhutbah</p>
            </>
          )}
        </div>

        <div className="w-[40%] rounded-3xl overflow-hidden bg-emerald-900/70 border-2 border-gold-500/40">
          {slide ? (
            <AnimatePresence mode="wait">{tampilSlide}</AnimatePresence>
          ) : (
            <div className="h-full flex items-center justify-center text-center px-[2vw]">
              <p className="font-serif text-[2.6vw] leading-snug text-gold-300">Selamat datang di Masjid Al-Kahfi Cikoneng</p>
            </div>
          )}
        </div>
      </section>

      {/* 6 KOTAK WAKTU SHOLAT */}
      <section className="h-[17vh] px-[1.5vw] pb-[1.5vw] grid grid-cols-6 gap-[1vw]">
        {(Object.keys(LABEL) as (keyof PrayerTimes)[]).map((k) => {
          const aktif = k === current.key;
          return (
            <div
              key={k}
              className={`rounded-2xl flex flex-col items-center justify-center ${
                aktif ? "bg-gold-500 text-emerald-950" : "bg-emerald-900/70 border border-gold-500/30"
              }`}
            >
              <p className={`text-[1.7vw] font-semibold uppercase tracking-wider ${aktif ? "" : "text-gold-300"}`}>
                {k === "dzuhur" && isJumat ? "Jum'at" : LABEL[k]}
              </p>
              <p className="font-mono tabular-nums text-[3vw] font-bold leading-none mt-[0.5vh]">{times[k]}</p>
            </div>
          );
        })}
      </section>

      {/* RUNNING TEXT */}
      <footer className="h-[6vh] bg-emerald-950 border-t-2 border-gold-500/60 flex items-center overflow-hidden">
        <motion.div
          animate={{ x: ["100%", "-100%"] }}
          transition={{ repeat: Infinity, duration: 40, ease: "linear" }}
          className="whitespace-nowrap text-[2vw] text-gold-100 font-medium"
        >
          {runningText}
        </motion.div>
      </footer>

      {!fullscreen && (
        <button
          onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
          className="fixed top-2 right-2 cursor-pointer bg-white/10 hover:bg-white/20 text-xs px-3 py-2 rounded opacity-60 hover:opacity-100"
        >
          Layar penuh
        </button>
      )}
    </main>
  );
}
