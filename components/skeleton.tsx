import React from "react";

/** Blok abu berdenyut pengganti konten yang sedang dimuat. */
export function Skeleton({ className = "", inline = false }: { className?: string; inline?: boolean }) {
  return (
    <span aria-hidden="true" className={`${inline ? "inline-block" : "block"} animate-pulse rounded-md bg-gray-200/80 ${className}`} />
  );
}

/** Pembungkus a11y: pembaca layar mendengar "Memuat…" sekali, bukan tiap blok. */
function Status({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">Memuat…</span>
      {children}
    </div>
  );
}

const LEBAR = ["w-full", "w-11/12", "w-4/5", "w-2/3"];

/** Beberapa baris teks dengan lebar bervariasi. */
export function SkeletonLines({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <Status className={`space-y-2.5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${LEBAR[i % LEBAR.length]}`} />
      ))}
    </Status>
  );
}

/** Daftar baris ala tabel admin (thumbnail + dua baris teks + label di kanan). */
export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <Status className="divide-y divide-gray-100">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-6 py-4">
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </Status>
  );
}

/** Baris <tr> pengganti untuk <tbody> tabel (jumlah kolom = cols). */
export function SkeletonTableRows({ rows = 5, cols }: { rows?: number; cols: number }) {
  return (
    <>
      <tr>
        <td colSpan={cols} className="sr-only" role="status" aria-busy="true">Memuat…</td>
      </tr>
      {Array.from({ length: rows }, (_, i) => (
        <tr key={i} aria-hidden="true">
          {Array.from({ length: cols }, (_, j) => (
            <td key={j} className="px-6 py-4">
              <Skeleton className={`h-4 ${j === 0 ? "w-12" : j === 1 ? "w-40" : "w-20"}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Tabel jadwal: baris judul + baris data (untuk jadwal sholat sebulan/imsakiyah). */
export function SkeletonTable({ rows = 10, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <Status className="space-y-1.5">
      <Skeleton className="h-9 w-full" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3 py-1.5">
          {Array.from({ length: cols }, (_, j) => (
            <Skeleton key={j} className={`h-4 ${j < 2 ? "flex-[2]" : "flex-1"}`} />
          ))}
        </div>
      ))}
    </Status>
  );
}

/** Grid kotak (galeri, kartu). Atur kolom lewat className dan bentuk lewat itemClassName. */
export function SkeletonGrid({
  count = 8,
  className = "grid grid-cols-2 md:grid-cols-4 gap-4",
  itemClassName = "aspect-square rounded-xl",
}: {
  count?: number;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <Status className={className}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={itemClassName} />
      ))}
    </Status>
  );
}

/** Kartu dengan gambar di atas dan teks di bawah (daftar campaign). */
export function SkeletonCards({ count = 6 }: { count?: number }) {
  return (
    <Status className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        </div>
      ))}
    </Status>
  );
}

/** Halaman detail: gambar utama, label, judul, info, lalu paragraf. */
export function SkeletonDetail() {
  return (
    <Status className="space-y-6">
      <Skeleton className="h-64 w-full rounded-2xl md:h-80" />
      <div className="space-y-3">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-9 w-4/5" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <div className="space-y-2.5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className={`h-3.5 ${LEBAR[i % LEBAR.length]}`} />
        ))}
      </div>
    </Status>
  );
}

/** Formulir: pasangan label + kolom isian. */
export function SkeletonForm({ fields = 4 }: { fields?: number }) {
  return (
    <Status className="space-y-5">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </Status>
  );
}
