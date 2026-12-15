export const metadata = {
  title: { absolute: 'Admin Dashboard - Masjid Al-Kahfi' }, // tanpa template judul situs publik
  robots: { index: false, follow: false },
};

/** Layout root admin yang meneruskan children tanpa pembungkus tambahan. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
