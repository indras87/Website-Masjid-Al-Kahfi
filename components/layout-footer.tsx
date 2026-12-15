"use client";

import React from "react";
import {
  Youtube,
  Instagram,
  MessageCircle,
  Mail,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const navLinks = [
  { id: "beranda", label: "Beranda" },
  { id: "tentang", label: "Tentang" },
  { id: "jadwal-sholat", label: "Jadwal Sholat" },
  { id: "kegiatan", label: "Kegiatan" },
  { id: "berita", label: "Berita" },
  { id: "galeri", label: "Galeri" },
  { id: "kontak", label: "Kontak" },
  // Sub-menu Donasi di header hanya dirender saat dibuka → tautkan di sini agar bisa dirayap.
  { id: "campaign", label: "Galang Dana" },
  { id: "donatur-tetap", label: "Donatur Tetap" },
  { id: "tabungan-qurban", label: "Tabungan Qurban" },
];

/** Footer situs publik berisi identitas masjid, peta navigasi, dan tautan media sosial. */
export function Footer() {
  return (
    <footer className="print:hidden bg-emerald-950 text-white border-t border-gold-500/20">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="bg-white/95 rounded-lg px-3 py-2 inline-block">
              <Image
                src="/logo.png"
                alt="Masjid Al-Kahfi Cikoneng"
                width={144}
                height={48}
                className="h-11 w-auto"
              />
            </div>
            <p className="text-xs text-emerald-100 leading-relaxed max-w-sm">
              Lembaga Dakwah, Sosial, Pendidikan, dan Kemaslahatan Ummat di
              Cikoneng, Kabupaten Bandung. Berkhidmat melayani jamaah dengan
              ikhlas dan transparan.
            </p>
          </div>
          <div className="space-y-4">
            <h5 className="font-serif text-sm font-bold uppercase tracking-wider text-gold-400">
              Peta Navigasi
            </h5>
            <nav aria-label="Peta navigasi" className="grid grid-cols-2 gap-2 text-xs text-emerald-100">
              {navLinks.map((link) => (
                <Link
                  key={`footer-${link.id}`}
                  href={`/${link.id}`}
                  className="text-left hover:text-gold-300 transition"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="space-y-4">
            <h5 className="font-serif text-sm font-bold uppercase tracking-wider text-gold-400">
              Media Interaksi
            </h5>
            <div className="flex gap-4">
              <span aria-hidden="true" className="w-8 h-8 rounded-full bg-white/10 hover:bg-gold-500 hover:text-emerald-950 flex items-center justify-center text-sm transition">
                <Youtube size={14} />
              </span>
              <span aria-hidden="true" className="w-8 h-8 rounded-full bg-white/10 hover:bg-gold-500 hover:text-emerald-950 flex items-center justify-center text-sm transition">
                <Instagram size={14} />
              </span>
              <span aria-hidden="true" className="w-8 h-8 rounded-full bg-white/10 hover:bg-gold-500 hover:text-emerald-950 flex items-center justify-center text-sm transition">
                <MessageCircle size={14} />
              </span>
              <span aria-hidden="true" className="w-8 h-8 rounded-full bg-white/10 hover:bg-gold-500 hover:text-emerald-950 flex items-center justify-center text-sm transition">
                <Mail size={14} />
              </span>
            </div>
            <p className="text-[10px] text-emerald-200/60 leading-relaxed">
              &copy; 2026 DKM Masjid Al-Kahfi Cikoneng. <br />
              All Rights Reserved. Membina Ummat Secara Istiqomah.
            </p>
            <div className="mt-4">
              <Link
                href="/admin"
                className="text-xs text-gold-500/80 hover:text-gold-400 flex items-center gap-1 transition"
              >
                <ChevronRight size={12} /> Login Administrator
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
