import test from 'node:test';
import assert from 'node:assert/strict';
import { isUrlGambar } from '../../lib/url-gambar';

test('isUrlGambar menerima http(s) dan path /uploads/ lokal', () => {
  assert.equal(isUrlGambar('https://x.com/a.jpg'), true);
  assert.equal(isUrlGambar('http://x.com/a.jpg'), true);
  assert.equal(isUrlGambar('/uploads/a.jpg'), true);
});

test('isUrlGambar menolak kosong, //host, javascript:, dan bukan string', () => {
  for (const v of ['', '  ', '//evil.com/a.jpg', 'javascript:alert(1)', 'a.jpg', null, undefined, 5]) {
    assert.equal(isUrlGambar(v), false);
  }
});
