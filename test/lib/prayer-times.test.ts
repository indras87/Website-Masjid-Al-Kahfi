import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MASJID_COORDS,
  FALLBACK_PRAYERS,
  mapAladhanToPrayers,
  buildCacheKey,
  prayerTimesToMinutes,
  computeNextPrayer,
  computeCurrentPrayer,
  formatHijri,
  mapAladhanCalendarDay,
  aladhanBulananUrl,
  aladhanRamadhanUrl,
  hijriParts,
  tahunRamadhan,
  tanggalKeDate,
  computeTvPhase,
  formatCountdown,
} from '../../lib/prayer-times';

test('MASJID_COORDS is Cikoneng', () => {
  assert.equal(MASJID_COORDS.lat, -6.9856);
  assert.equal(MASJID_COORDS.lng, 107.6589);
});

test('FALLBACK_PRAYERS has 6 HH:MM entries', () => {
  assert.match(FALLBACK_PRAYERS.subuh, /^\d{2}:\d{2}$/);
  assert.match(FALLBACK_PRAYERS.isya, /^\d{2}:\d{2}$/);
});

test('mapAladhanToPrayers maps fields and strips suffix', () => {
  const timings = {
    Fajr: '04:40',
    Sunrise: '06:03',
    Dhuhr: '11:55',
    Asr: '15:17',
    Maghrib: '17:48',
    Isha: '19:02',
  };
  assert.deepEqual(mapAladhanToPrayers(timings), {
    subuh: '04:40',
    terbit: '06:03',
    dzuhur: '11:55',
    ashar: '15:17',
    maghrib: '17:48',
    isya: '19:02',
  });
});

test('mapAladhanToPrayers extracts HH:MM even if zone suffix present', () => {
  const out = mapAladhanToPrayers({ Fajr: '04:40 (WIB)', Dhuhr: '11:55', Asr: '15:17', Maghrib: '17:48', Isha: '19:02', Sunrise: '06:03' });
  assert.equal(out.subuh, '04:40');
});

test('buildCacheKey rounds to 2 decimals and uses ISO date', () => {
  assert.equal(
    buildCacheKey(-6.98564, 107.65891, '2026-07-13'),
    'jadwal:-6.99,107.66:2026-07-13',
  );
});

test('prayerTimesToMinutes parses HH:MM to total minutes', () => {
  const m = prayerTimesToMinutes({ subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' });
  assert.equal(m.subuh, 4 * 60 + 40);
  assert.equal(m.isya, 19 * 60 + 2);
});

test('computeNextPrayer returns next upcoming prayer', () => {
  const times = { subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' };
  // 12:00 → next is Ashar 15:17
  const r = computeNextPrayer(times, new Date(2026, 6, 13, 12, 0));
  assert.equal(r.name, 'Ashar');
  assert.equal(r.key, 'ashar');
  assert.equal(r.minutes, 15 * 60 + 17);
});

test('computeNextPrayer after Isya wraps to next-day Subuh', () => {
  const times = { subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' };
  const r = computeNextPrayer(times, new Date(2026, 6, 13, 21, 0));
  assert.equal(r.name, 'Subuh');
  assert.equal(r.minutes, 4 * 60 + 40 + 24 * 60);
});

test('computeCurrentPrayer returns last passed entry (Terbit in morning)', () => {
  const times = { subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' };
  assert.deepEqual(computeCurrentPrayer(times, new Date(2026, 6, 13, 10, 0)), { name: 'Terbit', key: 'terbit' });
});

test('computeCurrentPrayer at noon is Dzuhur window', () => {
  const times = { subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' };
  assert.deepEqual(computeCurrentPrayer(times, new Date(2026, 6, 13, 12, 0)), { name: 'Dzuhur', key: 'dzuhur' });
});

test('computeCurrentPrayer before Subuh wraps to Isya', () => {
  const times = { subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' };
  assert.deepEqual(computeCurrentPrayer(times, new Date(2026, 6, 13, 2, 0)), { name: 'Isya', key: 'isya' });
});

test('computeCurrentPrayer exactly at Isya time is Isya', () => {
  const times = { subuh: '04:40', terbit: '06:03', dzuhur: '11:55', ashar: '15:17', maghrib: '17:48', isya: '19:02' };
  assert.deepEqual(computeCurrentPrayer(times, new Date(2026, 6, 13, 19, 2)), { name: 'Isya', key: 'isya' });
});

// === Jadwal bulanan & imsakiyah (PLAN-JSB) ===

test('formatHijri: 30 Nov 2026 = 20 Jumadilakhir 1448 H', () => {
  assert.equal(formatHijri(new Date('2026-11-30T12:00:00+07:00')), '20 Jumadilakhir 1448 H');
  assert.equal(formatHijri(new Date('2026-11-30T12:00:00+07:00'), 1), '21 Jumadilakhir 1448 H');
});

test('mapAladhanCalendarDay memetakan tanggal, imsak, dan 6 waktu', () => {
  const entry = {
    timings: { Imsak: '04:22 (WIB)', Fajr: '04:32 (WIB)', Sunrise: '05:47 (WIB)', Dhuhr: '12:02 (WIB)', Asr: '15:17 (WIB)', Maghrib: '18:15 (WIB)', Isha: '19:27 (WIB)' },
    date: { gregorian: { date: '08-02-2027' } },
  };
  assert.deepEqual(mapAladhanCalendarDay(entry), {
    tanggal: '2027-02-08', imsak: '04:22',
    subuh: '04:32', terbit: '05:47', dzuhur: '12:02', ashar: '15:17', maghrib: '18:15', isya: '19:27',
  });
});

test('aladhanBulananUrl memakai koordinat masjid & metode Kemenag', () => {
  assert.equal(
    aladhanBulananUrl(2026, 12),
    'https://api.aladhan.com/v1/calendar/2026/12?latitude=-6.9856&longitude=107.6589&method=20&school=0',
  );
});

test('aladhanRamadhanUrl meminta bulan Hijriah ke-9', () => {
  assert.match(aladhanRamadhanUrl(1448), /\/v1\/hijriCalendar\/1448\/9\?/);
});

test('hijriParts: 30 Nov 2026 = 20/6/1448', () => {
  assert.deepEqual(hijriParts(new Date('2026-11-30T12:00:00+07:00')), { day: 20, month: 6, year: 1448 });
});

test('tahunRamadhan: sebelum & saat Ramadhan -> tahun ini, sesudahnya -> tahun depan', () => {
  assert.equal(tahunRamadhan(new Date('2026-11-30T12:00:00+07:00')), 1448); // Jumadil Akhir 1448
  assert.equal(tahunRamadhan(new Date('2027-03-08T12:00:00+07:00')), 1448); // 29 Ramadhan 1448
  assert.equal(tahunRamadhan(new Date('2027-03-12T12:00:00+07:00')), 1449); // 4 Syawal 1448
});

test('tanggalKeDate tidak bergeser hari', () => {
  assert.equal(tanggalKeDate('2027-02-08').toISOString(), '2027-02-08T05:00:00.000Z');
});

// === Mode TV & hitung mundur iqomah (PLAN-TVM) ===

const T = { subuh: '04:00', terbit: '05:20', dzuhur: '11:40', ashar: '15:00', maghrib: '17:50', isya: '19:05' };
// 1 Des 2026 = Selasa, 4 Des 2026 = Jum'at. Konstruktor lokal agar tidak tergantung TZ mesin.
const selasa = (h: number, m: number, s = 0) => new Date(2026, 11, 1, h, m, s);
const jumat = (h: number, m: number, s = 0) => new Date(2026, 11, 4, h, m, s);

test('computeTvPhase: 30 detik sebelum adzan Dzuhur -> menunggu', () => {
  assert.deepEqual(computeTvPhase(T, selasa(11, 39, 30)), { kind: 'menunggu', name: 'Dzuhur', key: 'dzuhur', secondsLeft: 30 });
});
test('computeTvPhase: tepat adzan -> iqomah 10 menit', () => {
  assert.deepEqual(computeTvPhase(T, selasa(11, 40, 0)), { kind: 'iqomah', name: 'Dzuhur', key: 'dzuhur', secondsLeft: 600 });
});
test('computeTvPhase: 1 detik sebelum iqomah', () => {
  assert.equal(computeTvPhase(T, selasa(11, 49, 59)).secondsLeft, 1);
});
test('computeTvPhase: tepat iqomah -> sholat 10 menit', () => {
  assert.deepEqual(computeTvPhase(T, selasa(11, 50, 0)), { kind: 'sholat', name: 'Dzuhur', key: 'dzuhur', secondsLeft: 600 });
});
test('computeTvPhase: setelah sholat -> menunggu Ashar', () => {
  assert.deepEqual(computeTvPhase(T, selasa(12, 0, 0)), { kind: 'menunggu', name: 'Ashar', key: 'ashar', secondsLeft: 3 * 3600 });
});
test('computeTvPhase: Maghrib iqomah 7 menit', () => {
  assert.deepEqual(computeTvPhase(T, selasa(17, 56, 0)), { kind: 'iqomah', name: 'Maghrib', key: 'maghrib', secondsLeft: 60 });
});
test("computeTvPhase: Jum'at saat Dzuhur -> jumat 45 menit", () => {
  assert.deepEqual(computeTvPhase(T, jumat(11, 45, 0)), { kind: 'jumat', name: "Jum'at", key: 'dzuhur', secondsLeft: 40 * 60 });
});
test("computeTvPhase: Jum'at setelah 45 menit -> menunggu Ashar", () => {
  assert.equal(computeTvPhase(T, jumat(12, 25, 0)).kind, 'menunggu');
});
test('computeTvPhase: setelah Isya -> menunggu Subuh besok', () => {
  assert.deepEqual(computeTvPhase(T, selasa(22, 0, 0)), { kind: 'menunggu', name: 'Subuh', key: 'subuh', secondsLeft: 6 * 3600 });
});
test('formatCountdown', () => {
  assert.equal(formatCountdown(3725), '01:02:05');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(-5), '00:00');
});
