import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRssXml } from '../../../lib/seo/rss';

test('buildRssXml: escape XML, link absolut, pubDate RFC 822', () => {
  const xml = buildRssXml([{ title: 'Kajian & Silaturahmi <Akbar>', slug: 'kajian', desc: 'Ringkas "isi"', createdAt: new Date('2026-12-01T00:00:00Z') }]);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('<title>Kajian &amp; Silaturahmi &lt;Akbar&gt;</title>'));
  assert.ok(xml.includes('<link>https://masjid-alkahfi.id/berita/kajian</link>'));
  assert.ok(xml.includes('<pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>'));
  assert.ok(xml.includes('Ringkas &quot;isi&quot;'));
  assert.ok(!xml.includes('<Akbar>'));
});

test('buildRssXml: tanpa item tetap XML valid dengan channel', () => {
  const xml = buildRssXml([]);
  assert.ok(xml.includes('<channel>') && xml.includes('</channel>'));
  assert.ok(!xml.includes('<item>'));
});
