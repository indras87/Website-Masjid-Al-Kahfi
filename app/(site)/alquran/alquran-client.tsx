"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Amiri } from "next/font/google";
import { Play, Pause, X, ChevronLeft, ChevronRight } from "lucide-react";

const amiri = Amiri({ subsets: ["arabic", "latin"], weight: ["400", "700"] });

type Surah = {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  audioFull: Record<string, string>;
};

type Ayat = {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
};

type SurahDetail = Surah & {
  ayat: Ayat[];
  suratSelanjutnya: { nomor: number; namaLatin: string } | null;
  suratSebelumnya: { nomor: number; namaLatin: string } | null;
};

/** Daftar qari murottal yang disediakan API equran.id (kunci "01".."06"). */
const QARI_LABELS: Record<string, string> = {
  "01": "Abdullah Al-Juhany",
  "02": "Abdul Muhsin Al-Qasim",
  "03": "Abdurrahman as-Sudais",
  "04": "Ibrahim Al-Dossari",
  "05": "Misyari Rasyid Al-Afasi",
  "06": "Yasser Al-Dosari",
};

const API_BASE = "https://equran.id/api/v2";

const cx = (...cls: (string | false | undefined | null)[]) => cls.filter(Boolean).join(" ");

const HERO_GLOW =
  "radial-gradient(640px 320px at 50% -80px, rgba(252,211,77,.20), transparent 70%), " +
  "radial-gradient(420px 280px at 8% 108%, rgba(167,243,208,.10), transparent 70%), " +
  "radial-gradient(440px 300px at 92% 102%, rgba(252,211,77,.09), transparent 70%)";

/** Halaman Al-Qur'an: daftar 114 surat + pembaca dengan terjemahan dan audio murottal. */
export default function AlquranPage() {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("semua");
  const [detail, setDetail] = useState<SurahDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [qariKey, setQariKey] = useState("05");
  const [player, setPlayer] = useState<{ title: string; subtitle: string; src: string } | null>(null);
  const [playingAyat, setPlayingAyat] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const cacheRef = useRef<Map<number, SurahDetail>>(new Map());

  useEffect(() => {
    let cancelled = false;
    fetch(API_BASE + "/surat")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("gagal"))))
      .then((json) => {
        if (cancelled) return;
        setSurahs(json.data || []);
        setListState("ready");
      })
      .catch(() => {
        if (!cancelled) setListState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Mulai playback setiap kali sumber audio berganti.
  useEffect(() => {
    if (player && audioRef.current) {
      audioRef.current.play().catch(() => {});
      setIsPaused(false);
    }
  }, [player]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      const matchFilter = filter === "semua" || s.tempatTurun === filter;
      const matchQuery =
        !q ||
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q;
      return matchFilter && matchQuery;
    });
  }, [surahs, query, filter]);

  function openSurah(nomor: number) {
    stopAudio();
    const cached = cacheRef.current.get(nomor);
    if (cached) {
      setDetail(cached);
      window.scrollTo({ top: 0 });
      return;
    }
    setDetailLoading(true);
    setDetail(null);
    fetch(API_BASE + "/surat/" + nomor)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("gagal"))))
      .then((json) => {
        const raw = json.data as SurahDetail;
        const d: SurahDetail = {
          ...raw,
          suratSelanjutnya: raw.suratSelanjutnya && raw.suratSelanjutnya.nomor ? raw.suratSelanjutnya : null,
          suratSebelumnya: raw.suratSebelumnya && raw.suratSebelumnya.nomor ? raw.suratSebelumnya : null,
        };
        cacheRef.current.set(nomor, d);
        setDetail(d);
      })
      .catch(() => {})
      .finally(() => setDetailLoading(false));
    window.scrollTo({ top: 0 });
  }

  function backToList() {
    stopAudio();
    setDetail(null);
    window.scrollTo({ top: 0 });
  }

  function stopAudio() {
    if (audioRef.current) audioRef.current.pause();
    setPlayer(null);
    setPlayingAyat(null);
  }

  function playFull() {
    if (!detail) return;
    const src = detail.audioFull && detail.audioFull[qariKey];
    if (!src) return;
    setPlayingAyat(null);
    setPlayer({
      title: detail.namaLatin + " — Full Surat",
      subtitle: QARI_LABELS[qariKey] || qariKey,
      src,
    });
  }

  function playAyat(a: Ayat) {
    const src = a.audio && a.audio[qariKey];
    if (!src) return;
    if (playingAyat === a.nomorAyat && player && !isPaused) {
      if (audioRef.current) audioRef.current.pause();
      return;
    }
    setPlayer({
      title: (detail ? detail.namaLatin + " — " : "") + "Ayat " + a.nomorAyat,
      subtitle: QARI_LABELS[qariKey] || qariKey,
      src,
    });
    setPlayingAyat(a.nomorAyat);
  }

  function togglePlay() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  }

  function cycleQari() {
    const keys = Object.keys(QARI_LABELS);
    const idx = keys.indexOf(qariKey);
    setQariKey(keys[(idx + 1) % keys.length]);
  }

  const ayatList = detail && detail.ayat ? detail.ayat : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      {detail || detailLoading ? (
        <div className="max-w-6xl mx-auto px-0 lg:px-4 lg:py-6">
          <div className="bg-white border border-emerald-100 lg:rounded-2xl overflow-hidden grid lg:grid-cols-[280px_1fr] h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-9.5rem)]">
            {/* Panel daftar surat — hanya desktop */}
            <aside className="hidden lg:flex flex-col bg-emerald-950 text-white py-4 min-h-0">
              <div className="flex items-center justify-between px-4 pb-3">
                <h5 className="text-[11px] uppercase tracking-widest text-gold-300 font-semibold">Daftar Surat</h5>
                <button
                  onClick={backToList}
                  className="w-8 h-8 rounded-lg bg-white/10 text-emerald-100 hover:bg-white/20 transition-colors text-sm"
                  aria-label="Kembali ke daftar"
                >
                  ←
                </button>
              </div>
              <div className="flex-1 overflow-y-auto min-h-0">
                {surahs.map((s) => (
                  <button
                    key={s.nomor}
                    onClick={() => openSurah(s.nomor)}
                    className={cx(
                      "w-full flex items-center gap-2 px-4 py-2.5 text-left transition-colors",
                      detail && detail.nomor === s.nomor
                        ? "bg-gold-500/20 text-gold-300"
                        : "text-emerald-100 hover:bg-white/5"
                    )}
                  >
                    <span className="text-[11px] opacity-60 w-5 shrink-0">{s.nomor}</span>
                    <span className="text-xs font-semibold flex-1 truncate">{s.namaLatin}</span>
                    <span className={cx(amiri.className, "text-base leading-none")}>{s.nama}</span>
                  </button>
                ))}
              </div>
            </aside>

            {/* Kolom bacaan */}
            <div className="flex flex-col h-full min-h-0">
              <div className="shrink-0 bg-gradient-to-b from-emerald-950 to-emerald-900 text-white px-4 lg:px-6 py-4 flex items-center justify-between gap-3 border-b-4 border-gold-500">
                <div className="min-w-0">
                  <button
                    onClick={backToList}
                    className="lg:hidden inline-flex items-center gap-1.5 bg-white/10 border border-gold-400/40 text-gold-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold mb-1"
                  >
                    ← Daftar
                  </button>
                  <h3 className="text-lg lg:text-xl font-bold truncate">
                    {detail ? detail.namaLatin : "Memuat…"}{" "}
                    {detail && <span className={cx(amiri.className, "text-base text-gold-300 ml-1")}>{detail.nama}</span>}
                  </h3>
                  {detail && (
                    <p className="text-[11px] text-emerald-200">
                      {detail.jumlahAyat} ayat · {detail.tempatTurun} · {detail.arti}
                    </p>
                  )}
                </div>
                {detail && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={playFull}
                      className="bg-gold-500 hover:bg-gold-400 active:scale-95 text-emerald-950 font-bold text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 transition-transform"
                    >
                      <Play size={13} /> Full
                    </button>
                    <button
                      onClick={cycleQari}
                      className="bg-white/10 border border-gold-400/40 text-gold-200 text-xs px-3 py-2 rounded-lg font-semibold whitespace-nowrap"
                    >
                      {QARI_LABELS[qariKey] || "Qari"} ▾
                    </button>
                  </div>
                )}
              </div>

              <div key={detail ? detail.nomor : "baca"} className={cx("flex-1 min-h-0 overflow-y-auto px-4 lg:px-8 py-6", player && "pb-28")}>
                {detailLoading ? (
                  <div className="space-y-6 animate-pulse">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="space-y-2">
                        <div className="h-8 bg-emerald-50 rounded w-3/4 ml-auto" />
                        <div className="h-3 bg-emerald-50 rounded w-2/3" />
                        <div className="h-3 bg-emerald-50 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                ) : detail ? (
                  <>
                    {detail.nomor !== 1 && detail.nomor !== 9 && (
                      <p dir="rtl" className={cx(amiri.className, "text-center text-3xl text-emerald-900 py-6")}>
                        بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                      </p>
                    )}
                    {ayatList.map((a) => (
                      <div key={a.nomorAyat} className="py-5 border-b border-dashed border-emerald-100 last:border-0">
                        <p
                          dir="rtl"
                          className={cx(
                            amiri.className,
                            "text-2xl md:text-[28px] leading-[2.3] text-emerald-950 text-right"
                          )}
                        >
                          {a.teksArab}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] font-bold text-gold-600 bg-gold-100 px-2 py-0.5 rounded-full shrink-0">
                            {a.nomorAyat}
                          </span>
                          <p className="text-xs italic text-emerald-700 flex-1">{a.teksLatin}</p>
                          <button
                            onClick={() => playAyat(a)}
                            aria-label={"Putar ayat " + a.nomorAyat}
                            className={cx(
                              "w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-90 shrink-0",
                              playingAyat === a.nomorAyat && !isPaused
                                ? "bg-gold-500 text-emerald-950"
                                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            )}
                          >
                            {playingAyat === a.nomorAyat && !isPaused ? <Pause size={13} /> : <Play size={13} />}
                          </button>
                        </div>
                        <p className="text-sm text-gray-600 mt-1.5">{a.teksIndonesia}</p>
                      </div>
                    ))}

                    {(detail.suratSebelumnya || detail.suratSelanjutnya) && (
                      <div className="flex justify-between gap-3 pt-6">
                        {detail.suratSebelumnya ? (
                          <button
                            onClick={() => openSurah(detail.suratSebelumnya!.nomor)}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-4 py-2.5 transition-colors"
                          >
                            <ChevronLeft size={15} /> {detail.suratSebelumnya.namaLatin}
                          </button>
                        ) : (
                          <span />
                        )}
                        {detail.suratSelanjutnya ? (
                          <button
                            onClick={() => openSurah(detail.suratSelanjutnya!.nomor)}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-950 bg-gold-500 hover:bg-gold-400 rounded-lg px-4 py-2.5 transition-colors"
                          >
                            {detail.suratSelanjutnya.namaLatin} <ChevronRight size={15} />
                          </button>
                        ) : (
                          <span />
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-center text-sm text-gray-500 py-16">Gagal memuat surat. Silakan kembali ke daftar.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Hero */}
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-950 to-emerald-900 border-b-4 border-gold-500 text-center px-4 py-12">
            <div className="absolute inset-0 pointer-events-none" style={{ background: HERO_GLOW }} />
            <div className="relative">
              <p className={cx(amiri.className, "text-3xl text-gold-300 leading-relaxed")}>بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-3">Al-Qur'an Digital</h1>
              <p className="text-emerald-200 text-sm mt-1">114 surat · terjemahan Kemenag RI · murottal 6 qari</p>
            </div>
          </div>

          {/* Pencarian */}
          <div className="relative z-10 max-w-2xl mx-auto px-4 -mt-6">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari surat… (nama, arti, atau nomor)"
              className="w-full bg-white border-2 border-emerald-100 focus:border-emerald-600 outline-none rounded-xl px-5 py-3.5 text-sm shadow-lg shadow-emerald-950/10 transition-colors"
            />
          </div>

          {/* Filter */}
          <div className="max-w-6xl mx-auto px-4 pt-5 pb-3 flex items-center gap-2">
            {["semua", "Mekah", "Madinah"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cx(
                  "px-4 py-2 rounded-full text-xs font-semibold transition-colors active:scale-95",
                  filter === f
                    ? "bg-emerald-900 text-gold-300"
                    : "bg-white border border-emerald-100 text-emerald-800 hover:bg-emerald-50"
                )}
              >
                {f === "semua" ? "Semua" : f}
              </button>
            ))}
            <span className="ml-auto text-[11px] text-gray-400">{filtered.length} surat</span>
          </div>

          {/* Grid surat */}
          <div className="max-w-6xl mx-auto px-4 pb-16">
            {listState === "loading" && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border border-emerald-100 h-32 animate-pulse" />
                ))}
              </div>
            )}
            {listState === "error" && (
              <div className="text-center py-16">
                <p className="text-sm text-gray-600 mb-4">Gagal memuat daftar surat. Periksa koneksi internet Anda.</p>
                <button
                  onClick={() => window.location.reload()}
                  className="bg-emerald-900 text-gold-300 font-semibold text-sm px-5 py-2.5 rounded-lg"
                >
                  Coba Lagi
                </button>
              </div>
            )}
            {listState === "ready" && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {filtered.map((s) => (
                  <button
                    key={s.nomor}
                    onClick={() => openSurah(s.nomor)}
                    className="relative overflow-hidden bg-white rounded-xl border border-emerald-100 p-4 text-left hover:shadow-lg hover:-translate-y-0.5 transition-transform duration-200"
                  >
                    <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-50 rounded-bl-full pointer-events-none" />
                    <p className="text-[11px] font-bold text-gold-600">
                      {s.nomor} · {s.tempatTurun}
                    </p>
                    <p className="font-semibold text-sm text-emerald-950 mt-0.5 truncate">{s.namaLatin}</p>
                    <p className={cx(amiri.className, "text-xl text-emerald-900 text-right mt-1")}>{s.nama}</p>
                    <p className="text-[10px] text-gray-400 mt-1.5 truncate">
                      {s.jumlahAyat} ayat · {s.arti}
                    </p>
                  </button>
                ))}
                {filtered.length === 0 && (
                  <p className="col-span-full text-center text-sm text-gray-500 py-12">
                    Tidak ada surat yang cocok dengan pencarian.
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Player murottal menempel di bawah */}
      {player && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-3xl mx-auto">
          <div className="bg-emerald-950 border border-gold-500/30 rounded-2xl shadow-2xl shadow-emerald-950/40 px-4 py-3 flex items-center gap-3">
            <button
              onClick={togglePlay}
              className="w-11 h-11 rounded-full bg-gold-500 text-emerald-950 flex items-center justify-center shrink-0 active:scale-90 transition-transform"
              aria-label={isPaused ? "Putar" : "Jeda"}
            >
              {isPaused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-gold-300 text-sm font-semibold truncate">{player.title}</p>
              <p className="text-emerald-200 text-[11px] truncate">{player.subtitle}</p>
            </div>
            <audio
              ref={audioRef}
              controls
              preload="none"
              src={player.src}
              onPlay={() => setIsPaused(false)}
              onPause={() => setIsPaused(true)}
              onEnded={() => setPlayingAyat(null)}
              className="hidden sm:block w-[220px] h-9 shrink-0"
            />
            <button
              onClick={stopAudio}
              className="w-8 h-8 rounded-lg bg-white/10 text-emerald-100 hover:bg-white/20 text-sm shrink-0 flex items-center justify-center"
              aria-label="Tutup player"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
