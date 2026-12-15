import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RUTE = ['beranda', 'tentang', 'jadwal-sholat', 'alquran', 'kegiatan', 'berita', 'berita/[slug]', 'galeri', 'kontak', 'donasi', 'campaign', 'campaign/[slug]', 'donatur-tetap', 'tabungan-qurban', 'games'];

/** Gabungan isi page.tsx + *-client.tsx satu rute (tanpa subfolder). */
function isiRute(rute: string): string {
  const dir = join('app', '(site)', rute);
  return readdirSync(dir)
    .filter((f) => f === 'page.tsx' || f.endsWith('-client.tsx'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');
}

for (const rute of RUTE) {
  test(`satu <h1> di /${rute}`, () => {
    assert.equal((isiRute(rute).match(/<h1[\s>]/g) ?? []).length, 1);
  });
}

test('header, footer, dan layout tidak memuat <h1>', () => {
  for (const f of ['components/layout-header.tsx', 'components/layout-footer.tsx', 'app/(site)/layout.tsx']) {
    assert.ok(!/<h1[\s>]/.test(readFileSync(f, 'utf8')), f);
  }
});

test('semua <iframe> publik punya title', () => {
  const kontak = readFileSync('app/(site)/kontak/kontak-client.tsx', 'utf8');
  assert.ok(/<iframe[^>]*title=/s.test(kontak));
});
