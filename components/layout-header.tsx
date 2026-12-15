"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { DEFAULT_RUNNING_TEXT } from "@/lib/cms/settings";
import Image from "next/image";
import Link from "next/link";
import {
  HeartPulse,
  Menu,
  X,
  Clock,
  HandCoins,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Settings,
  CheckCircle2,
  History as HistoryIcon,
} from "lucide-react";

const iconMap = {
  HeartPulse,
  Menu,
  X,
  Clock,
  HandCoins,
  ArrowRight,
  ChevronRight,
  Settings,
  CheckCircle2,
  HistoryIcon,
};

/** Header situs publik dengan running text hadits, jam digital, dan navigasi responsif. */
export function LayoutHeader({
  children,
  activeTab,
}: {
  children: React.ReactNode;
  activeTab: string;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("Memuat Waktu...");
  const [runningText, setRunningText] = useState(DEFAULT_RUNNING_TEXT);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      const seconds = String(now.getSeconds()).padStart(2, "0");
      const days = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
      setCurrentTime(`${days[now.getDay()]}, ${hours}:${minutes}:${seconds}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pengaturan")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data && typeof data.running_text === "string" && data.running_text.trim()) {
          setRunningText(data.running_text);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  type NavChild = { id: string; label: string };
  type NavLink = NavChild & { children?: NavChild[] };

  const navLinks: NavLink[] = [
    { id: "beranda", label: "Beranda" },
    { id: "tentang", label: "Tentang" },
    { id: "jadwal-sholat", label: "Jadwal Sholat" },
    { id: "alquran", label: "Al-Qur'an" },
    { id: "kegiatan", label: "Kegiatan" },
    { id: "berita", label: "Berita" },
    { id: "galeri", label: "Galeri" },
    { id: "kontak", label: "Kontak" },
    {
      id: "donasi",
      label: "Donasi",
      children: [
        { id: "campaign", label: "Campaign" },
        { id: "donasi", label: "Donasi & Infaq" },
        { id: "donatur-tetap", label: "Donatur Tetap" },
        { id: "tabungan-qurban", label: "Tabungan Qurban" },
      ],
    },
    { id: "games", label: "Games" },
  ];

  /** Grup dropdown yang sedang terbuka (dipakai desktop & mobile). */
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  /** Grup yang aktif berdasarkan tab aktif, untuk menyorot parent sub-menu. */
  const activeGroup = navLinks.find((l) => l.children?.some((c) => c.id === activeTab))?.id;

  return (
    <>
      {/* Top Banner */}
      <div className="print:hidden bg-emerald-950 text-gold-100 py-2 px-4 text-xs font-medium border-b border-gold-500/20">
        <div className="max-w-7xl mx-auto flex justify-between items-center overflow-hidden">
          <div className="flex items-center gap-2 flex-1">
            <span className="bg-gold-500 text-emerald-950 text-[10px] uppercase font-bold px-2 py-0.5 rounded whitespace-nowrap">
              Hadits Hari Ini
            </span>
            <div className="overflow-hidden w-full relative">
              <motion.div
                animate={{ x: ["100%", "-100%"] }}
                transition={{ repeat: Infinity, duration: 30, ease: "linear" }}
                className="whitespace-nowrap text-xs"
              >
                {runningText}
              </motion.div>
            </div>
          </div>
          <div className="hidden sm:block font-mono text-gold-300 ml-4 whitespace-nowrap">
            {currentTime}
          </div>
        </div>
      </div>

      {/* Header Navigation */}
      <header className="print:hidden bg-white/95 backdrop-blur-md shadow-md sticky top-0 z-40 border-b-2 border-gold-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-24">
            <Link
              href="/beranda"
              aria-label="Beranda Masjid Al-Kahfi Cikoneng"
              className="flex items-center group text-left"
            >
              <Image
                src="/logo.png"
                alt="Masjid Al-Kahfi Cikoneng"
                width={192}
                height={64}
                className="h-14 w-auto transition-transform duration-300 group-hover:scale-105"
                priority
              />
            </Link>

            {/* Desktop Nav */}
            <nav aria-label="Menu utama" className="hidden lg:flex items-center space-x-1">
              {navLinks.map((link) =>
                link.children ? (
                  <div key={link.id} className="relative">
                    <button
                      onClick={() => setOpenGroup(openGroup === link.id ? null : link.id)}
                      aria-expanded={openGroup === link.id}
                      aria-haspopup="true"
                      className={`px-3 py-2 rounded-md text-sm font-semibold transition duration-150 flex items-center gap-1 ${activeGroup === link.id ? "text-gold-500 border-b-2 border-gold-500" : "text-gray-600 hover:text-gold-600"}`}
                    >
                      {link.label}
                      <ChevronDown size={14} className={`transition-transform ${openGroup === link.id ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence>
                      {openGroup === link.id && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="absolute left-0 top-full mt-2 w-56 bg-white rounded-lg shadow-xl border border-gold-100 py-2 z-50"
                        >
                          {link.children.map((child) => (
                            <Link
                              key={child.id}
                              href={`/${child.id}`}
                              onClick={() => setOpenGroup(null)}
                              className={`block w-full text-left px-4 py-2.5 text-sm font-semibold ${activeTab === child.id ? "bg-gold-50 text-gold-600" : "text-gray-700 hover:bg-gold-50 hover:text-gold-600"}`}
                            >
                              {child.label}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <Link
                    key={link.id}
                    href={`/${link.id}`}
                    className={`px-3 py-2 rounded-md text-sm font-semibold text-center transition duration-150 ${activeTab === link.id ? "text-gold-500 border-b-2 border-gold-500" : "text-gray-600 hover:text-gold-600"}`}
                  >
                    {link.label}
                  </Link>
                )
              )}
              <Link
                href="/donasi"
                className="ml-4 bg-gradient-to-r from-gold-500 to-gold-600 text-white font-bold text-sm px-5 py-2.5 rounded-lg shadow-md hover:shadow-lg hover:from-gold-600 hover:to-gold-700 transition transform hover:-translate-y-0.5 flex items-center justify-center text-center gap-2"
              >
                <HeartPulse size={16} /> Donasi & Infaq
              </Link>
            </nav>

            {/* Mobile Nav Toggle */}
            <div className="lg:hidden flex items-center">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
                aria-expanded={isMobileMenuOpen}
                className="text-emerald-900 focus:outline-none p-2 rounded-md hover:bg-gold-50"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden bg-white border-t border-gold-100 px-4 shadow-inner overflow-hidden"
            >
              <nav aria-label="Menu utama" className="py-3 flex flex-col space-y-2">
                {navLinks.map((link) =>
                  link.children ? (
                    <div key={link.id}>
                      <button
                        onClick={() => setOpenGroup(openGroup === link.id ? null : link.id)}
                        aria-expanded={openGroup === link.id}
                        aria-haspopup="true"
                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-md text-base font-semibold ${activeGroup === link.id ? "bg-gold-50 text-gold-600" : "text-emerald-950 hover:bg-gold-50"}`}
                      >
                        {link.label}
                        <ChevronDown size={16} className={`transition-transform ${openGroup === link.id ? "rotate-180" : ""}`} />
                      </button>
                      <AnimatePresence>
                        {openGroup === link.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="pl-4 flex flex-col space-y-1 mt-1">
                              {link.children.map((child) => (
                                <Link
                                  key={child.id}
                                  href={`/${child.id}`}
                                  onClick={() => {
                                    setIsMobileMenuOpen(false);
                                    setOpenGroup(null);
                                  }}
                                  className={`block text-left px-4 py-2 rounded-md text-sm font-semibold ${activeTab === child.id ? "bg-gold-50 text-gold-600" : "text-gray-700 hover:bg-gold-50"}`}
                                >
                                  {child.label}
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <Link
                      key={link.id}
                      href={`/${link.id}`}
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                      }}
                      className={`block text-left px-4 py-2.5 rounded-md text-base font-semibold ${activeTab === link.id ? "bg-gold-50 text-gold-600" : "text-emerald-950 hover:bg-gold-50"}`}
                    >
                      {link.label}
                    </Link>
                  )
                )}
                <Link
                  href="/donasi"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                  }}
                  className="block w-full text-center bg-gold-500 text-white font-bold py-3 rounded-md shadow-md mt-2 flex justify-center items-center gap-2"
                >
                  <HeartPulse size={16} /> Donasi & Infaq
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div className="flex-grow islamic-pattern-light relative">{children}</div>
    </>
  );
}
