import assert from 'node:assert/strict';
import { test } from 'node:test';
import robots from '../../../app/robots';

test('robots: blokir /admin /api /tv, izinkan crawler AI, tunjuk sitemap', () => {
  const r: any = robots();
  const umum = r.rules.find((g: any) => g.userAgent === '*');
  assert.deepEqual(umum.disallow, ['/admin', '/api', '/tv']);
  const ai = r.rules.find((g: any) => Array.isArray(g.userAgent));
  for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']) assert.ok(ai.userAgent.includes(bot), bot);
  assert.equal(ai.allow, '/');
  assert.deepEqual(ai.disallow, ['/admin', '/api', '/tv']);
  assert.equal(r.sitemap, 'https://masjid-alkahfi.id/sitemap.xml');
});
