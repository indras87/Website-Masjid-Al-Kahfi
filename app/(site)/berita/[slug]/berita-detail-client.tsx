"use client";

import { SkeletonDetail } from "@/components/skeleton";
import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Share2, Copy, MessageCircle, Twitter, Facebook, ArrowLeft, X, ChevronLeft, ChevronRight } from "lucide-react";
import { FALLBACK_BERITA, FALLBACK_GALERI } from "../_fallback";
import { isUrlGambar } from "@/lib/url-gambar";

/** Halaman detail berita yang menampilkan konten lengkap dan tombol berbagi artikel. */
export default function BeritaDetailClient({ initial }: { initial: any | null }) {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(initial);
  const [loading, setLoading] = useState(!initial);
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null); // indeks di semuaGambar
  const sentuhX = useRef<number | null>(null);

  const slugParam = params.slug as string;

  useEffect(() => {
    if (initial) return;
    /** Memuat detail berita berdasarkan slug dari URL; menangani state loading. */
    const fetchData = async () => {
      if (!slugParam) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/berita/${slugParam}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        } else {
          // API tidak punya berita ini (mis. konten fallback): cocokkan data fallback lokal.
          const fb = FALLBACK_BERITA.find((b) => b.slug === slugParam);
          if (fb) setData(fb);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [slugParam]);

  /** Menyalin URL artikel saat ini ke clipboard dan menampilkan indikator sukses sementara. */
  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

/** Membuka aplikasi WhatsApp dengan teks dan URL artikel untuk dibagikan. */
  const handleShareWhatsApp = () => {
    const url = window.location.href;
    const text = `${data?.title || "Berita"}\n\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

/** Membuka dialog tweet Twitter/X berisi judul dan URL artikel. */
  const handleShareTwitter = () => {
    const url = window.location.href;
    const text = data?.title || "Berita";
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank"
    );
  };

/** Membuka dialog bagikan Facebook dengan URL artikel. */
  const handleShareFacebook = () => {
    const url = window.location.href;
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank"
    );
  };

  const sumberGaleri: unknown[] = Array.isArray(data?.galeri) && data.galeri.length > 0 ? data.galeri : FALLBACK_GALERI;
  const galeriPelengkap: string[] = sumberGaleri
    .filter(isUrlGambar)
    .slice(0, 4);
  // Semua gambar artikel (utama + galeri, tanpa duplikat) untuk navigasi di pratinjau.
  const semuaGambar: string[] = Array.from(new Set([data?.img, ...galeriPelengkap].filter(isUrlGambar)));

  /** Pindah gambar di pratinjau secara melingkar (delta -1 / +1). */
  const geser = (delta: number) =>
    setZoom((z) => (z === null ? z : (z + delta + semuaGambar.length) % semuaGambar.length));

  /** Pratinjau: Escape menutup, panah kiri/kanan berpindah gambar. */
  useEffect(() => {
    if (zoom === null) return;
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
      else if (e.key === "ArrowLeft") geser(-1);
      else if (e.key === "ArrowRight") geser(1);
    };
    document.addEventListener("keydown", tombol);
    return () => document.removeEventListener("keydown", tombol);
  }, [zoom, semuaGambar.length]); // eslint-disable-line react-hooks/exhaustive-deps -- geser hanya memakai setZoom & panjang daftar

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-8 pb-16 min-h-screen"><SkeletonDetail /></div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800">Berita tidak ditemukan</h2>
          <button
            onClick={() => router.push("/berita")}
            className="mt-4 text-emerald-900 font-semibold hover:underline"
          >
            Kembali ke Berita
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      <div className="max-w-4xl mx-auto px-4 pt-8">
        {isUrlGambar(data.img) && (
          /* eslint-disable-next-line @next/next/no-img-element -- rasio asli gambar tidak diketahui; img polos menampilkan gambar utuh tanpa terpotong */
          <img
            src={data.img}
            alt={data.title}
            className="w-full h-auto rounded-2xl mb-8 border border-gray-100 cursor-zoom-in"
            onClick={() => setZoom(semuaGambar.indexOf(data.img))}
          />
        )}

        {/* Header Info */}
        <div className="mb-8">
          <span
            className={`text-[10px] md:text-xs ${data.color || "bg-emerald-50 text-emerald-800"} font-bold px-3 py-1 rounded-full mb-4 inline-block`}
          >
            {data.tag}
          </span>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-emerald-950 leading-tight mb-4">
            {data.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 border-b border-gray-100 pb-6">
            <span className="font-semibold text-gray-700">{data.author}</span>
            <span className="text-gray-300">|</span>
            <span>{data.date}</span>
          </div>
        </div>

        {/* Content */}
        <div
          className="prose prose-sm sm:prose lg:prose-lg xl:prose-xl text-gray-700 leading-relaxed mb-12"
          dangerouslySetInnerHTML={{ __html: data.content || data.desc }}
        />

        {/* Galeri pelengkap: klik untuk memperbesar */}
        {galeriPelengkap.length > 0 && (
          <section className="mb-12">
            <h2 className="font-serif text-xl font-bold text-emerald-950 mb-4">Galeri Dokumentasi</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {galeriPelengkap.map((src, i) => (
                /* eslint-disable-next-line @next/next/no-img-element -- dimensi remote tidak diketahui */
                <img
                  key={i}
                  src={src}
                  alt={"Dokumentasi " + (i + 1)}
                  className="w-full h-32 sm:h-36 object-cover rounded-xl border border-gold-100 cursor-zoom-in hover:opacity-90 transition"
                  onClick={() => setZoom(semuaGambar.indexOf(src))}
                />
              ))}
            </div>
          </section>
        )}

        {/* Pratinjau gambar diperbesar */}
        {zoom !== null && semuaGambar[zoom] && (
          <div
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
            onClick={() => setZoom(null)}
            onTouchStart={(e) => { sentuhX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              // Geser jari >50px: kiri = berikutnya, kanan = sebelumnya.
              const dx = e.changedTouches[0].clientX - (sentuhX.current ?? 0);
              if (semuaGambar.length > 1 && Math.abs(dx) > 50) geser(dx < 0 ? 1 : -1);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau gambar"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={semuaGambar[zoom]} alt={"Gambar " + (zoom + 1) + " dari " + semuaGambar.length} className="max-w-full max-h-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
            <button
              type="button"
              onClick={() => setZoom(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
            >
              <X size={20} />
            </button>
            {semuaGambar.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); geser(-1); }}
                  aria-label="Gambar sebelumnya"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); geser(1); }}
                  aria-label="Gambar berikutnya"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
                >
                  <ChevronRight size={24} />
                </button>
                <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs font-semibold text-white bg-black/50 px-3 py-1 rounded-full">
                  {zoom + 1} / {semuaGambar.length}
                </span>
              </>
            )}
          </div>
        )}

        {/* Share Section */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-8">
          <h3 className="font-serif text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Share2 size={20} className="text-emerald-600" />
            Bagikan Artikel Ini
          </h3>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-semibold transition"
            >
              {copied ? (
                <>
                  <Copy size={16} className="text-emerald-600" />
                  Tersalin!
                </>
              ) : (
                <>
                  <Copy size={16} />
                  Copy Link
                </>
              )}
            </button>
            <button
              onClick={handleShareWhatsApp}
              className="flex items-center gap-2 px-4 py-2.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-sm font-semibold transition"
            >
              <MessageCircle size={16} />
              WhatsApp
            </button>
            <button
              onClick={handleShareTwitter}
              className="flex items-center gap-2 px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-sm font-semibold transition"
            >
              <Twitter size={16} />
              Twitter
            </button>
            <button
              onClick={handleShareFacebook}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold transition"
            >
              <Facebook size={16} />
              Facebook
            </button>
          </div>
        </div>

        {/* Back Button */}
        <div className="text-center">
          <button
            onClick={() => router.push("/berita")}
            className="inline-flex items-center gap-2 text-emerald-900 font-semibold hover:text-gold-600 transition"
          >
            <ArrowLeft size={18} />
            Kembali ke Berita
          </button>
        </div>
      </div>
    </div>
  );
}
