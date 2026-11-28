/* Kebun Barokah — engine logika match-3 (murni, tanpa DOM; dipakai browser & tes Node) */
(function () {
  'use strict';

  const N = 8;
  const TILE_POINTS = 20;
  const CREATE_BONUS = { h: 100, v: 100, bomb: 200, rainbow: 300 };
  let nextId = 1;

  const key = (r, c) => r * N + c;
  const rcOf = (k) => [Math.floor(k / N), k % N];
  const inBounds = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
  // Warna yang bisa dicocokkan; -1 untuk sel kosong / Bintang (rainbow)
  const colorOf = (t) => (t && t.special !== 'rainbow' ? t.type : -1);
  const randType = (colors, rng) => Math.floor(rng() * colors);

  function makeTile(type, special) {
    return { id: nextId++, type, special: special || null };
  }

  function swap(grid, a, b) {
    const t = grid[a[0]][a[1]];
    grid[a[0]][a[1]] = grid[b[0]][b[1]];
    grid[b[0]][b[1]] = t;
  }

  function findRuns(grid) {
    const runs = [];
    for (let r = 0; r < N; r++) {
      let c = 0;
      while (c < N) {
        const t = colorOf(grid[r][c]);
        let e = c + 1;
        if (t >= 0) {
          while (e < N && colorOf(grid[r][e]) === t) e++;
          if (e - c >= 3) {
            const cells = [];
            for (let k = c; k < e; k++) cells.push([r, k]);
            runs.push({ dir: 'h', type: t, cells });
          }
        }
        c = e;
      }
    }
    for (let c = 0; c < N; c++) {
      let r = 0;
      while (r < N) {
        const t = colorOf(grid[r][c]);
        let e = r + 1;
        if (t >= 0) {
          while (e < N && colorOf(grid[e][c]) === t) e++;
          if (e - r >= 3) {
            const cells = [];
            for (let k = r; k < e; k++) cells.push([k, c]);
            runs.push({ dir: 'v', type: t, cells });
          }
        }
        r = e;
      }
    }
    return runs;
  }

  function matchAt(grid, r, c) {
    const t = colorOf(grid[r][c]);
    if (t < 0) return false;
    let n = 1;
    for (let k = c - 1; k >= 0 && colorOf(grid[r][k]) === t; k--) n++;
    for (let k = c + 1; k < N && colorOf(grid[r][k]) === t; k++) n++;
    if (n >= 3) return true;
    n = 1;
    for (let k = r - 1; k >= 0 && colorOf(grid[k][c]) === t; k--) n++;
    for (let k = r + 1; k < N && colorOf(grid[k][c]) === t; k++) n++;
    return n >= 3;
  }

  // Tukar dua spesial, atau Bintang dengan apa pun, selalu sah tanpa perlu membentuk deret
  function isSpecialCombo(a, b) {
    if (!a || !b) return false;
    return a.special === 'rainbow' || b.special === 'rainbow' || (!!a.special && !!b.special);
  }

  function isValidSwap(grid, a, b) {
    const A = grid[a[0]][a[1]];
    const B = grid[b[0]][b[1]];
    if (!A || !B) return false;
    if (isSpecialCombo(A, B)) return true;
    swap(grid, a, b);
    const ok = matchAt(grid, a[0], a[1]) || matchAt(grid, b[0], b[1]);
    swap(grid, a, b);
    return ok;
  }

  function allMoves(grid, firstOnly) {
    const out = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r2 = r + dr, c2 = c + dc;
          if (!inBounds(r2, c2)) continue;
          if (isValidSwap(grid, [r, c], [r2, c2])) {
            out.push([[r, c], [r2, c2]]);
            if (firstOnly) return out;
          }
        }
      }
    }
    return out;
  }

  function findMove(grid) {
    return allMoves(grid, true)[0] || null;
  }

  function createGrid(colors, rng) {
    for (let attempt = 0; attempt < 1000; attempt++) {
      const g = [];
      for (let r = 0; r < N; r++) {
        const row = [];
        for (let c = 0; c < N; c++) {
          let t;
          do {
            t = randType(colors, rng);
          } while (
            (c >= 2 && row[c - 1].type === t && row[c - 2].type === t) ||
            (r >= 2 && g[r - 1][c].type === t && g[r - 2][c].type === t)
          );
          row.push(makeTile(t));
        }
        g.push(row);
      }
      if (findMove(g)) return g;
    }
    throw new Error('Gagal membuat papan');
  }

  // Ubah deret-deret menjadi rencana: sel yang dihapus + petak spesial yang dibuat
  function planMatches(grid, runs, swapCells) {
    const clear = new Set();
    const creations = [];
    const taken = new Set();
    const used = new Set();
    const addCreation = (r, c, type, special) => {
      const k = key(r, c);
      if (taken.has(k)) return;
      taken.add(k);
      creations.push({ r, c, type, special });
    };
    const pick = (cells) => {
      if (swapCells) {
        for (const s of swapCells) {
          for (const cell of cells) if (cell[0] === s[0] && cell[1] === s[1]) return cell;
        }
      }
      return cells[Math.floor((cells.length - 1) / 2)];
    };

    // Bentuk L / T: deret mendatar & tegak yang berpotongan
    for (let i = 0; i < runs.length; i++) {
      if (runs[i].dir !== 'h' || used.has(i)) continue;
      for (let j = 0; j < runs.length; j++) {
        if (runs[j].dir !== 'v' || used.has(j) || runs[j].type !== runs[i].type) continue;
        const shared = runs[i].cells.find((a) => runs[j].cells.some((b) => a[0] === b[0] && a[1] === b[1]));
        if (!shared) continue;
        used.add(i);
        used.add(j);
        const big = runs[i].cells.length >= 5 || runs[j].cells.length >= 5;
        addCreation(shared[0], shared[1], runs[i].type, big ? 'rainbow' : 'bomb');
        break;
      }
    }

    runs.forEach((run, i) => {
      for (const [r, c] of run.cells) clear.add(key(r, c));
      if (used.has(i)) return;
      const len = run.cells.length;
      if (len >= 4) {
        const [r, c] = pick(run.cells);
        addCreation(r, c, run.type, len >= 5 ? 'rainbow' : run.dir);
      }
    });

    return { clear, creations, effects: [], triggered: new Set(), convert: [] };
  }

  function mostCommonColor(grid) {
    const counts = {};
    let best = -1, bestN = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const t = colorOf(grid[r][c]);
        if (t < 0) continue;
        counts[t] = (counts[t] || 0) + 1;
        if (counts[t] > bestN) { bestN = counts[t]; best = t; }
      }
    }
    return best;
  }

  function effectCells(grid, tile, r, c) {
    const out = [];
    switch (tile.special) {
      case 'h':
        for (let k = 0; k < N; k++) out.push(key(r, k));
        break;
      case 'v':
        for (let k = 0; k < N; k++) out.push(key(k, c));
        break;
      case 'bomb':
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) if (inBounds(r + dr, c + dc)) out.push(key(r + dr, c + dc));
        }
        break;
      case 'rainbow': {
        const col = mostCommonColor(grid);
        for (let rr = 0; rr < N; rr++) {
          for (let cc = 0; cc < N; cc++) if (col >= 0 && colorOf(grid[rr][cc]) === col) out.push(key(rr, cc));
        }
        break;
      }
    }
    return out;
  }

  // Petak spesial yang ikut terhapus akan meledak berantai
  function expandClear(grid, clear, triggered) {
    const effects = [];
    const queue = Array.from(clear);
    while (queue.length) {
      const k = queue.shift();
      const [r, c] = rcOf(k);
      const t = grid[r][c];
      if (!t || !t.special || triggered.has(t.id)) continue;
      triggered.add(t.id);
      effects.push({ kind: t.special, r, c });
      for (const kk of effectCells(grid, t, r, c)) {
        if (!clear.has(kk)) {
          clear.add(kk);
          queue.push(kk);
        }
      }
    }
    return effects;
  }

  // Grid SUDAH ditukar: petak yang digeser kini di `to`, pasangannya di `from`
  function planCombo(grid, from, to, rng) {
    const A = grid[to[0]][to[1]];
    const B = grid[from[0]][from[1]];
    const clear = new Set();
    const effects = [];
    const triggered = new Set();
    const convert = [];
    const add = (r, c) => { if (inBounds(r, c)) clear.add(key(r, c)); };
    add(to[0], to[1]);
    add(from[0], from[1]);
    const [r, c] = to;

    if (A.special === 'rainbow' && B.special === 'rainbow') {
      triggered.add(A.id); triggered.add(B.id);
      for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) add(rr, cc);
      effects.push({ kind: 'rainbow', r, c });
    } else if (A.special === 'rainbow' || B.special === 'rainbow') {
      const rb = A.special === 'rainbow' ? A : B;
      const rbPos = rb === A ? to : from;
      const other = rb === A ? B : A;
      triggered.add(rb.id);
      effects.push({ kind: 'rainbow', r: rbPos[0], c: rbPos[1] });
      for (let rr = 0; rr < N; rr++) {
        for (let cc = 0; cc < N; cc++) {
          const t = grid[rr][cc];
          if (colorOf(t) !== other.type) continue;
          if (other.special && !t.special) {
            t.special = other.special === 'bomb' ? 'bomb' : (rng() < 0.5 ? 'h' : 'v');
            convert.push({ tile: t, r: rr, c: cc });
          }
          add(rr, cc);
        }
      }
    } else {
      triggered.add(A.id); triggered.add(B.id);
      const lineA = A.special !== 'bomb';
      const lineB = B.special !== 'bomb';
      if (lineA && lineB) {
        for (let k = 0; k < N; k++) { add(r, k); add(k, c); }
        effects.push({ kind: 'h', r, c }, { kind: 'v', r, c });
      } else if (!lineA && !lineB) {
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) add(r + dr, c + dc);
        effects.push({ kind: 'bomb2', r, c });
      } else {
        for (let d = -1; d <= 1; d++) {
          for (let k = 0; k < N; k++) { add(r + d, k); add(k, c + d); }
          if (inBounds(r + d, c)) effects.push({ kind: 'h', r: r + d, c });
          if (inBounds(r, c + d)) effects.push({ kind: 'v', r, c: c + d });
        }
      }
    }
    return { clear, creations: [], effects, triggered, convert };
  }

  function applyClear(grid, clear, creations, combo) {
    const removed = [];
    const collected = {};
    for (const k of clear) {
      const [r, c] = rcOf(k);
      const t = grid[r][c];
      if (!t) continue;
      removed.push({ tile: t, r, c });
      if (t.type >= 0) collected[t.type] = (collected[t.type] || 0) + 1;
      grid[r][c] = null;
    }
    const created = [];
    let bonus = 0;
    for (const cr of creations) {
      if (grid[cr.r][cr.c]) continue;
      const t = makeTile(cr.special === 'rainbow' ? -1 : cr.type, cr.special);
      grid[cr.r][cr.c] = t;
      created.push({ tile: t, r: cr.r, c: cr.c });
      bonus += CREATE_BONUS[cr.special];
    }
    return { removed, created, collected, points: removed.length * TILE_POINTS * combo + bonus };
  }

  function applyGravity(grid, colors, rng) {
    const moves = [];
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        const t = grid[r][c];
        if (!t) continue;
        if (r !== write) {
          grid[write][c] = t;
          grid[r][c] = null;
          moves.push({ tile: t, fromR: r, toR: write, c, isNew: false });
        }
        write--;
      }
      const missing = write + 1;
      for (let r = write; r >= 0; r--) {
        const t = makeTile(randType(colors, rng));
        grid[r][c] = t;
        moves.push({ tile: t, fromR: r - missing, toR: r, c, isNew: true });
      }
    }
    return moves;
  }

  function shuffle(grid, rng) {
    const tiles = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) tiles.push(grid[r][c]);
    for (let attempt = 0; attempt < 200; attempt++) {
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
      }
      tiles.forEach((t, k) => { grid[Math.floor(k / N)][k % N] = t; });
      if (!findRuns(grid).length && findMove(grid)) return true;
    }
    return false;
  }

  globalThis.Engine = {
    N, key, rcOf, inBounds, colorOf, makeTile, swap,
    findRuns, isSpecialCombo, isValidSwap, allMoves, findMove, createGrid,
    planMatches, planCombo, expandClear, applyClear, applyGravity, shuffle,
  };
})();
