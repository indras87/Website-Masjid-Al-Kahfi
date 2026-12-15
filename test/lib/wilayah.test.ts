import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildWilayahCacheKey, nominatimReverseUrl, formatWilayah } from '../../lib/wilayah';

// Bentuk `address` di bawah diambil dari respons Nominatim (accept-language=id) untuk koordinat uji.
const addr = (address: Record<string, string>) => ({ address });

test('buildWilayahCacheKey membulatkan koordinat ke 3 desimal', () => {
  assert.equal(buildWilayahCacheKey(-6.98561, 107.65894), 'wilayah:-6.986,107.659');
});

test('nominatimReverseUrl: koordinat dibulatkan, bahasa Indonesia', () => {
  assert.equal(
    nominatimReverseUrl(-6.98561, 107.65894),
    'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=-6.986&lon=107.659&zoom=16&addressdetails=1&accept-language=id',
  );
});

test('formatWilayah: desa (village) + kecamatan (town)', () => {
  assert.equal(
    formatWilayah(addr({ village: 'Sukapura', town: 'Dayeuhkolot', county: 'Kabupaten Bandung', state: 'Jawa Barat' })),
    'Sukapura, Dayeuhkolot',
  );
});

test('formatWilayah: hamlet + town (Lembang)', () => {
  assert.equal(formatWilayah(addr({ hamlet: 'Sukalaksana', town: 'Lembang', county: 'Bandung Barat' })), 'Sukalaksana, Lembang');
});

test('formatWilayah: kota — kelurahan di suburb, kecamatan di district', () => {
  assert.equal(
    formatWilayah(addr({ suburb: 'Lebak Siliwangi', district: 'Coblong', city: 'Kota Bandung', state: 'Jawa Barat' })),
    'Lebak Siliwangi, Coblong',
  );
});

test('formatWilayah: Surabaya — village + municipality', () => {
  assert.equal(
    formatWilayah(addr({ neighbourhood: 'RW 01', village: 'Ketabang', municipality: 'Genteng', city: 'Surabaya' })),
    'Ketabang, Genteng',
  );
});

test('formatWilayah: Jakarta — suburb adalah kecamatan bila ada village', () => {
  assert.equal(
    formatWilayah(addr({ city_block: 'RW 05', village: 'Kebon Melati', suburb: 'Tanah Abang', city: 'Jakarta Pusat' })),
    'Kebon Melati, Tanah Abang',
  );
});

test('formatWilayah: hanya kecamatan -> kecamatan saja', () => {
  assert.equal(formatWilayah(addr({ town: 'Cangkuang', county: 'Kabupaten Bandung', state: 'Jawa Barat' })), 'Cangkuang');
});

test('formatWilayah: tanpa desa/kecamatan -> kota/kabupaten', () => {
  assert.equal(formatWilayah(addr({ county: 'Kabupaten Bandung', state: 'Jawa Barat' })), 'Kabupaten Bandung');
  assert.equal(formatWilayah(addr({ city: 'Kota Bandung' })), 'Kota Bandung');
});

test('formatWilayah: tidak ada data / bentuk tak dikenal -> null', () => {
  assert.equal(formatWilayah(null), null);
  assert.equal(formatWilayah({}), null);
  assert.equal(formatWilayah({ address: { road: 'Jalan X' } }), null);
  assert.equal(formatWilayah({ error: 'Unable to geocode' }), null);
});

test('formatWilayah: nama desa dan kecamatan sama tidak diulang', () => {
  assert.equal(formatWilayah(addr({ village: 'Cangkuang', town: 'Cangkuang' })), 'Cangkuang');
});
