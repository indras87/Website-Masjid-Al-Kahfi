"use client";

import { SkeletonGrid } from "@/components/skeleton";
import { FALLBACK_GALERI, FALLBACK_BERITA } from "./_fallback";
import { isUrlGambar } from "@/lib/url-gambar";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { HeartPulse, QrCode, Landmark } from "lucide-react";
import { useRouter } from "next/navigation";



const FALLBACK_DONASI = {
  namaRekening: "Bank Syariah Indonesia (BSI)",
  nomorRekening: "7710016008",
  atasNamaRekening: "DKM Masjid Al-Kahfi",
  qrisImage: "https://placehold.co/400x400/ffffff/064e3b?text=QRIS+AL-KAHFI",
};

/** Halaman daftar berita masjid yang menampilkan kartu artikel dari API atau data fallback. */
export default function BeritaPage() {
  const [newsData, setNewsData] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [donationData, setDonationData] = useState(FALLBACK_DONASI);
  const router = useRouter();

  useEffect(() => {
    /** Memuat daftar berita dari API; jatuh ke FALLBACK_BERITA bila gagal. */
    const fetchData = async () => {
      try {
        const beritaRes = await fetch("/api/berita");
        if (beritaRes.ok) {
          const beritaJson = await beritaRes.json();
          const valid = (Array.isArray(beritaJson) ? beritaJson : []).filter(
            (b: any) => b && b.title && isUrlGambar(b.img),
          );
          const finalBerita = valid.map((b: any, i: number) => ({
            ...b,
            img: b.img || FALLBACK_GALERI[i % FALLBACK_GALERI.length],
            color:
              b.tag === "Sosial"
                ? "bg-emerald-50 text-emerald-800"
                : b.tag === "Kebersihan"
                  ? "bg-gold-50 text-gold-800"
                  : "bg-emerald-50 text-emerald-800",
          }));
          setNewsData(finalBerita.length > 0 ? finalBerita : FALLBACK_BERITA);
        } else {
          setNewsData(FALLBACK_BERITA);
        }
      } catch (e) {
        console.error("Gagal memuat berita:", e);
        setNewsData(FALLBACK_BERITA);
      }
    };

    fetchData().finally(() => setLoaded(true));
  }, []);

  /** Mengekstrak teks polos dari string HTML untuk pratinjau cuplikan berita. */
  const getPreviewText = (html: string) => {
    if (!html) return "";
    const div = document.createElement("div");
    div.innerHTML = html;
    return div.textContent || div.innerText || "";
  };

  return (
    <div className="pb-16">
      <div className="bg-emerald-900 text-white py-16 text-center relative overflow-hidden border-b-4 border-gold-500">
        <div className="absolute inset-0 opacity-15 islamic-pattern"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4">
          <h2 className="font-serif text-4xl font-bold">
            Kabar Al-Kahfi
          </h2>
          <p className="text-gold-300 mt-2 font-medium">
            Berita Acara, Artikel Islami, dan Dokumentasi Sosial
          </p>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {!loaded && <SkeletonGrid count={6} className="contents" itemClassName="h-80 rounded-2xl" />}
          {newsData.map((news, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl overflow-hidden border border-gold-100 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md transition"
              onClick={() => router.push(`/berita/${news.slug || news.id}`)}
            >
              <div>
                <div className="relative w-full h-48">
                  <Image
                    src={news.img}
                    alt={news.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-6 space-y-3">
                  <span
                    className={`text-[10px] ${news.color} font-bold px-2 py-0.5 rounded`}
                  >
                    {news.tag}
                  </span>
                  <h4 className="font-serif text-lg font-bold text-emerald-950 leading-snug">
                    {news.title}
                  </h4>
                  <p className="text-gray-600 text-xs leading-relaxed line-clamp-3">
                    {getPreviewText(news.content || news.desc)}
                  </p>
                </div>
              </div>
              <div className="p-6 pt-0 border-t border-gold-50/50 flex justify-between items-center text-xs text-gray-500 mt-4">
                <span>{news.date}</span>
                <span className="text-emerald-900 font-bold">
                  Baca selengkapnya
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}