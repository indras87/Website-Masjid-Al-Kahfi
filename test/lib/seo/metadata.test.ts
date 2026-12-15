import assert from 'node:assert/strict';
import { test } from 'node:test';
import { absoluteUrl, SITE_URL } from '../../../lib/seo/site';
import { buildMetadata, ringkas } from '../../../lib/seo/metadata';

test('absoluteUrl: path relatif jadi absolut, URL absolut tetap', () => {
  assert.equal(absoluteUrl('/berita/a'), 'https://masjid-alkahfi.id/berita/a');
  assert.equal(absoluteUrl('uploads/a.webp'), 'https://masjid-alkahfi.id/uploads/a.webp');
  assert.equal(absoluteUrl('https://images.unsplash.com/x.jpg'), 'https://images.unsplash.com/x.jpg');
  assert.equal(SITE_URL, 'https://masjid-alkahfi.id');
});

test('buildMetadata: canonical, OG, twitter dari path', () => {
  const m: any = buildMetadata({ title: 'Kegiatan & Kajian Rutin', description: 'Deskripsi', path: '/kegiatan' });
  assert.equal(m.title, 'Kegiatan & Kajian Rutin');
  assert.equal(m.alternates.canonical, 'https://masjid-alkahfi.id/kegiatan');
  assert.equal(m.alternates.types['application/rss+xml'], 'https://masjid-alkahfi.id/feed.xml');
  assert.equal(m.openGraph.url, 'https://masjid-alkahfi.id/kegiatan');
  assert.equal(m.openGraph.title, 'Kegiatan & Kajian Rutin | Masjid Al-Kahfi Cikoneng');
  assert.equal(m.openGraph.locale, 'id_ID');
  assert.equal(m.openGraph.images[0].url, 'https://masjid-alkahfi.id/og.png');
  assert.equal(m.twitter.card, 'summary_large_image');
  assert.equal(m.robots, undefined);
});

test('buildMetadata: gambar relatif jadi absolut, gambar rusak jadi default', () => {
  const a: any = buildMetadata({ title: 't', description: 'd', path: '/x', image: '/uploads/a.webp' });
  assert.equal(a.openGraph.images[0].url, 'https://masjid-alkahfi.id/uploads/a.webp');
  const b: any = buildMetadata({ title: 't', description: 'd', path: '/x', image: 'i' });
  assert.equal(b.openGraph.images[0].url, 'https://masjid-alkahfi.id/og.png');
});

test('buildMetadata: article, titleAbsolute, noIndex', () => {
  const m: any = buildMetadata({
    title: 'Judul', description: 'd', path: '/berita/judul', type: 'article',
    publishedTime: '2026-12-01T03:00:00.000Z', modifiedTime: '2026-12-02T03:00:00.000Z',
  });
  assert.equal(m.openGraph.type, 'article');
  assert.equal(m.openGraph.publishedTime, '2026-12-01T03:00:00.000Z');
  const h: any = buildMetadata({ title: 'Beranda Utama', description: 'd', path: '/beranda', titleAbsolute: true });
  assert.deepEqual(h.title, { absolute: 'Beranda Utama' });
  assert.equal(h.openGraph.title, 'Beranda Utama');
  const n: any = buildMetadata({ title: 't', description: 'd', path: '/x', noIndex: true });
  assert.deepEqual(n.robots, { index: false, follow: false });
});

test('ringkas: buang tag HTML dan entitas, rapikan spasi, potong di batas kata', () => {
  assert.equal(ringkas('<p>Halo&nbsp;  <b>jamaah</b></p>\n<p>Al-Kahfi &amp; warga</p>'), 'Halo jamaah Al-Kahfi & warga');
  const r = ringkas('kata '.repeat(100), 20);
  assert.ok(r.length <= 20, r);
  assert.ok(r.endsWith('…'));
  assert.equal(ringkas('pendek', 20), 'pendek');
});
