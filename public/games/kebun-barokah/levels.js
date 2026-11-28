/* Kebun Barokah — daftar level.
   goals: [jenis, jumlah]  → 0 Kurma, 1 Madu, 2 Zaitun, 3 Delima, 4 Tin, 5 Susu */
(function () {
  'use strict';
  const L = (moves, colors, target, goals) => ({ moves, colors, target, goals: goals || [] });
  globalThis.LEVELS = [
    L(20, 5, 1500),
    L(20, 5, 2000, [[0, 20]]),
    L(20, 5, 2500, [[1, 25]]),
    L(20, 5, 2500, [[2, 20], [3, 20]]),
    L(20, 5, 3500),
    L(20, 5, 3000, [[4, 35]]),
    L(22, 5, 3500, [[0, 30], [4, 30]]),
    L(20, 5, 4500),
    L(25, 6, 2500, [[1, 25]]),
    L(25, 6, 3000, [[2, 22], [4, 22]]),
    L(24, 6, 4000),
    L(24, 6, 3500, [[3, 30]]),
    L(24, 6, 3500, [[0, 25], [1, 25]]),
    L(24, 6, 4000, [[5, 32]]),
    L(24, 6, 5000),
    L(25, 6, 4000, [[2, 28], [3, 28]]),
    L(25, 6, 4500, [[4, 30], [5, 30]]),
    L(26, 6, 5000, [[0, 25], [1, 25], [2, 25]]),
    L(25, 6, 6000),
    L(28, 6, 6000, [[3, 32], [4, 32], [5, 32]]),
  ];
  // Jaga-jaga: target koleksi harus jenis yang memang muncul di level itu
  globalThis.LEVELS.forEach((lv, i) => lv.goals.forEach(([t]) => {
    if (t >= lv.colors) throw new Error('Level ' + (i + 1) + ': jenis ' + t + ' tidak ada (warna=' + lv.colors + ')');
  }));
})();
