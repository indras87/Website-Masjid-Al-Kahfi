import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serializeJsonLd, mosqueJsonLd, newsArticleJsonLd, breadcrumbJsonLd } from '../../../lib/seo/jsonld';

test('serializeJsonLd meng-escape "<" agar </script> tidak memecah tag', () => {
  const s = serializeJsonLd({ judul: '</script><script>alert(1)</script>' });
  assert.ok(!s.includes('</script'));
  assert.ok(s.includes('\\u003c/script'));
  assert.deepEqual(JSON.parse(s), { judul: '</script><script>alert(1)</script>' });
});

test('mosqueJsonLd memuat kontak resmi dan koordinat', () => {
  const m: any = mosqueJsonLd();
  assert.equal(m['@type'], 'Mosque');
  assert.equal(m.telephone, '+62 851-5862-2343');
  assert.equal(m.email, 'alkahfi.cikoneng@gmail.com');
  assert.equal(m.address.postalCode, '40288');
  assert.equal(m.geo.latitude, -6.9856);
  assert.equal(m.geo.longitude, 107.6589);
  assert.equal(m.sameAs, undefined);
});

test('newsArticleJsonLd: gambar absolut, tanggal ISO, URL artikel', () => {
  const a: any = newsArticleJsonLd({
    title: 'Judul', desc: 'Ringkas', img: '/uploads/a.webp', slug: 'judul', author: 'Admin Sosial',
    createdAt: '2026-12-01T03:00:00.000Z', updatedAt: '2026-12-02T03:00:00.000Z',
  });
  assert.equal(a['@type'], 'NewsArticle');
  assert.deepEqual(a.image, ['https://masjid-alkahfi.id/uploads/a.webp']);
  assert.equal(a.datePublished, '2026-12-01T03:00:00.000Z');
  assert.equal(a.dateModified, '2026-12-02T03:00:00.000Z');
  assert.equal(a.author.name, 'Admin Sosial');
  assert.equal(a.mainEntityOfPage, 'https://masjid-alkahfi.id/berita/judul');
  const rusak: any = newsArticleJsonLd({ title: 't', desc: 'd', img: 'i', slug: 's', author: 'a', createdAt: 'x', updatedAt: 'y' });
  assert.deepEqual(rusak.image, ['https://masjid-alkahfi.id/og.png']);
});

test('breadcrumbJsonLd: posisi berurutan dan URL absolut', () => {
  const b: any = breadcrumbJsonLd([
    { name: 'Beranda', path: '/beranda' },
    { name: 'Berita', path: '/berita' },
    { name: 'Judul', path: '/berita/judul' },
  ]);
  assert.equal(b['@type'], 'BreadcrumbList');
  assert.equal(b.itemListElement.length, 3);
  assert.deepEqual(b.itemListElement[2], { '@type': 'ListItem', position: 3, name: 'Judul', item: 'https://masjid-alkahfi.id/berita/judul' });
});
