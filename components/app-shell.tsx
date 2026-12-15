"use client";

import React from "react";
import { LayoutHeader } from "@/components/layout-header";
import { Footer } from "@/components/layout-footer";
import { ThemeSettings } from "@/components/layout-theme";
import { usePathname } from "next/navigation";

/** Kerangka utama situs publik yang menyusun header, footer, dan pengaturan tema. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  /** Menentukan tab navigasi yang aktif berdasarkan path URL saat ini. */
  const getActiveTab = () => {
    if (pathname === "/" || pathname === "/beranda") return "beranda";
    const segments = pathname.split("/").filter(Boolean);
    return segments[0] || "beranda";
  };

  return (
    <>
      <LayoutHeader activeTab={getActiveTab()}>
        {children}
      </LayoutHeader>
      <Footer />
      <ThemeSettings />
    </>
  );
}
