"use client";

import React, { useEffect, useRef, useState } from "react";

import { GAME_HTML } from "./kebun-barokah-html";

/** Registry pembersihan yang dipasang oleh game.js saat port (globalThis.__KB). */
type KbRegistry = {
  intervals: number[];
  listeners: unknown[];
  ctx: AudioContext | null;
  stop: (() => void) | null;
};

/**
 * Kebun Barokah — puzzle cocok-3 halal, diport dari HTML mandiri ke komponen React.
 * DOM game dibangun imperatif di dalam host agar mount ulang (StrictMode/HMR)
 * selalu dimulai bersih, dan saat komponen dilepas game berhenti total
 * (interval, listener, dan AudioContext ditutup lewat __KB.stop).
 */
export function KebunBarokahGame() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    const STYLE_ID = "kb-style";

    (async () => {
      try {
        const load = (f: string) =>
          fetch("/games/kebun-barokah/" + f).then((r) => {
            if (!r.ok) throw new Error("gagal memuat " + f);
            return r.text();
          });
        const [css, engine, levels, game] = await Promise.all([
          load("style.css"),
          load("engine.js"),
          load("levels.js"),
          load("game.js"),
        ]);
        if (cancelled || !hostRef.current) return;

        // Bangun ulang DOM game setiap mount — listener lama ikut terbuang bersama node-nya.
        hostRef.current.innerHTML = GAME_HTML;

        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = css;
        document.head.appendChild(style);

        // Jalankan tiga modul game sesuai urutan aslinya: engine → levels → game.
        new Function(engine)();
        new Function(levels)();
        new Function(game)();
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      const kb = (globalThis as { __KB?: KbRegistry | null }).__KB;
      if (kb && typeof kb.stop === "function") kb.stop();
      (globalThis as { __KB?: KbRegistry | null }).__KB = null;
      document.getElementById(STYLE_ID)?.remove();
      if (hostRef.current) hostRef.current.innerHTML = "";
    };
  }, []);

  return (
    <div className="relative h-[calc(100dvh-8.5rem)] lg:h-[calc(100dvh-9rem)] overflow-hidden lg:rounded-2xl shadow-xl">
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-emerald-950 text-emerald-100 text-sm">
          Memuat Kebun Barokah…
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-emerald-950 text-emerald-100 text-sm px-6 text-center">
          <p>Gagal memuat game. Periksa koneksi internet Anda lalu muat ulang halaman.</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-gold-500 text-emerald-950 font-bold text-xs px-5 py-2.5 rounded-lg"
          >
            Coba Lagi
          </button>
        </div>
      )}
      <div ref={hostRef} className="kb-root h-full" />
    </div>
  );
}
