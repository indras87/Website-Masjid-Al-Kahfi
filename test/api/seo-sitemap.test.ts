import assert from 'node:assert/strict';
import { test, after, beforeEach } from 'node:test';
import { reset, closeDb, berita, db } from '../helpers/db';
import { campaign, campaignDonasi, campaignUpdate } from '../../lib/db/schema';
import sitemap from '../../app/sitemap';
import { getBeritaDetail } from '../../lib/queries/berita';
import { getCampaignDetail } from '../../lib/queries/campaign';

after(closeDb);
beforeEach(async () => {
  await reset(campaignUpdate, campaignDonasi, campaign, berita);
  const b = { tag: 'Sosial', author: 'Admin', date: '1 Desember 2026', img: '/uploads/a.webp', desc: 'Ringkas' };
  await db.insert(berita).values({ ...b, title: 'Kabar Baik', slug: 'kabar-baik' });
  await db.insert(berita).values({ ...b, title: 'Tanpa Slug', slug: null });
  const c = { kategori: 'sedekah' as const, deskripsiSingkat: 'Bantu', img: '/uploads/c.webp', targetNominal: 1_000_000 };
  await db.insert(campaign).values({ ...c, judul: 'Renovasi', slug: 'renovasi', status: 'aktif' });
  await db.insert(campaign).values({ ...c, judul: 'Rahasia', slug: 'rahasia', status: 'draft' });
});

test('sitemap: rute statis, berita ber-slug, campaign publik saja', async () => {
  const urls = (await sitemap()).map((e) => e.url);
  assert.ok(urls.includes('https://masjid-alkahfi.id/beranda'));
  assert.ok(urls.includes('https://masjid-alkahfi.id/berita/kabar-baik'));
  assert.equal(urls.filter((u) => u.startsWith('https://masjid-alkahfi.id/berita/')).length, 1);
  assert.ok(urls.includes('https://masjid-alkahfi.id/campaign/renovasi'));
  assert.ok(!urls.includes('https://masjid-alkahfi.id/campaign/rahasia'));
  assert.ok(!urls.some((u) => u.includes('/admin') || u.includes('/tv')));
});

test('getBeritaDetail: slug ada → objek dengan slug, tidak ada → null', async () => {
  const d: any = await getBeritaDetail('kabar-baik');
  assert.equal(d.slug, 'kabar-baik');
  assert.equal(d.title, 'Kabar Baik');
  assert.equal(await getBeritaDetail('penyaluran-sembako-rutin-bulanan-janda-lansia-dhuafa'), null);
});

test('getBeritaDetail: judul berakhiran spasi di-trim', async () => {
  await db.insert(berita).values({ tag: 'Sosial', author: 'Admin', date: '1 Desember 2026', img: '/uploads/a.webp', desc: 'Ringkas', title: '  Judul Berspasi   ', slug: 'judul-berspasi' });
  const d: any = await getBeritaDetail('judul-berspasi');
  assert.equal(d.title, 'Judul Berspasi');
});

test('getCampaignDetail: publik vs draft vs admin', async () => {
  const pub: any = await getCampaignDetail('renovasi', false);
  assert.equal(pub.campaign.judul, 'Renovasi');
  assert.equal(pub.progres.persentase, 0);
  assert.equal(await getCampaignDetail('rahasia', false), null);
  assert.ok(await getCampaignDetail('rahasia', true));
  assert.equal(await getCampaignDetail('tidak-ada', true), null);
});
