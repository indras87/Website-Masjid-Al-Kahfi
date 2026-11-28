/* Kebun Barokah — antarmuka, animasi, suara, progres & papan peringkat */
(function () {
  'use strict';

  // === patch integrasi web: registry pembersihan saat komponen React dilepas ===
  const KB = (globalThis.__KB = { intervals: [], listeners: [], ctx: null, stop: null });

  const E = globalThis.Engine;
  const LEVELS = globalThis.LEVELS;
  const N = E.N;

  const TYPE_NAMES = ['Kurma', 'Madu', 'Zaitun', 'Delima', 'Tin', 'Susu'];
  const TYPE_COLORS = ['#b5652e', '#f5b301', '#86b03a', '#e0324d', '#9a58b5', '#e8f3ff'];
  const STAR_MUL = [1, 1.5, 2.2]; // ambang bintang relatif terhadap target skor
  const BONUS_PER_MOVE = 150;
  const HINT_DELAY = 6000;
  const BREAK_SECONDS = 20 * 60;
  const KEYS = { player: 'kb.player', progress: 'kb.progress', lb: 'kb.leaderboard', sound: 'kb.sound' };

  const $ = (sel) => document.querySelector(sel);
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const fmt = (n) => Number(n).toLocaleString('id-ID');

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v; // hanya untuk markup statis milik sendiri
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const svgUse = (id) => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const symFor = (tile) => (tile.special === 'rainbow' ? 'sym-star' : 'sym-' + tile.type);
  const icon = (type) => h('span', { class: 'ico', html: svgUse('sym-' + type) });

  // ---------- Penyimpanan (aman bila localStorage diblokir) ----------
  const store = {
    get(k, def) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? def : JSON.parse(v);
      } catch (e) {
        return def;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {
        /* penyimpanan penuh / diblokir: permainan tetap jalan */
      }
    },
  };

  // ---------- Suara (Web Audio, disintesis — tanpa file, tanpa musik) ----------
  const Sound = (() => {
    let ctx = null;
    let master = null;
    let enabled = store.get(KEYS.sound, true) !== false;
    const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

    function ensure() {
      if (!enabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (e) {
          return null;
        }
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        KB.ctx = ctx;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function tone(freq, dur, opts) {
      const c = ensure();
      if (!c) return;
      const { type = 'sine', vol = 0.3, slide = 0, delay = 0 } = opts || {};
      const t0 = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    }

    function noise(dur, opts) {
      const c = ensure();
      if (!c) return;
      const { vol = 0.3, freq = 1200, delay = 0 } = opts || {};
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      const t0 = c.currentTime + delay;
      src.start(t0);
      src.stop(t0 + dur);
    }

    return {
      get enabled() { return enabled; },
      setEnabled(v) {
        enabled = !!v;
        store.set(KEYS.sound, enabled);
        if (ctx) (enabled ? ctx.resume() : ctx.suspend()).catch(() => {});
      },
      unlock() { ensure(); },
      click() { tone(880, 0.06, { type: 'triangle', vol: 0.15 }); },
      select() { tone(660, 0.07, { vol: 0.18 }); },
      swap() { tone(320, 0.12, { type: 'triangle', vol: 0.18, slide: 520 }); },
      invalid() {
        tone(220, 0.1, { type: 'square', vol: 0.07, slide: 160 });
        tone(180, 0.12, { type: 'square', vol: 0.07, slide: 120, delay: 0.1 });
      },
      match(combo) {
        const f = PENTA[Math.min(combo - 1, PENTA.length - 1)];
        tone(f, 0.18, { vol: 0.22 });
        tone(f * 1.5, 0.14, { vol: 0.1, delay: 0.04 });
      },
      create() { [0, 4, 7].forEach((s, i) => tone(659.25 * Math.pow(2, s / 12), 0.12, { type: 'triangle', vol: 0.15, delay: i * 0.06 })); },
      line() { tone(1200, 0.25, { type: 'sawtooth', vol: 0.07, slide: 200 }); noise(0.2, { vol: 0.15, freq: 3000 }); },
      bomb() { tone(140, 0.35, { vol: 0.35, slide: 40 }); noise(0.35, { vol: 0.35, freq: 900 }); },
      rainbow() { PENTA.forEach((f, i) => tone(f, 0.15, { type: 'triangle', vol: 0.12, delay: i * 0.04 })); },
      bonus(i) { tone(PENTA[i % PENTA.length] * 2, 0.08, { type: 'triangle', vol: 0.1 }); },
      shuffle() { for (let i = 0; i < 6; i++) tone(400 + i * 80, 0.06, { vol: 0.1, delay: i * 0.035 }); },
      win() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.2, delay: i * 0.12 }));
        tone(1046.5, 0.6, { vol: 0.15, delay: 0.5 });
      },
      lose() { [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.18, delay: i * 0.15 })); },
    };
  })();

  // ---------- Pemain & progres ----------
  const cleanName = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 16);
  let player = cleanName(store.get(KEYS.player, ''));
  let progressAll = store.get(KEYS.progress, {});
  if (!progressAll || typeof progressAll !== 'object' || Array.isArray(progressAll)) progressAll = {};

  function prog() {
    const k = 'p:' + (player || 'pemain').toLowerCase(); // awalan mencegah kunci seperti "__proto__"
    let p = progressAll[k];
    if (!p || typeof p !== 'object') p = progressAll[k] = {};
    if (!Number.isInteger(p.unlocked) || p.unlocked < 1) p.unlocked = 1;
    p.unlocked = Math.min(p.unlocked, LEVELS.length);
    if (!p.best || typeof p.best !== 'object') p.best = {};
    if (!p.stars || typeof p.stars !== 'object') p.stars = {};
    return p;
  }
  const saveProgress = () => store.set(KEYS.progress, progressAll);

  // ---------- Papan peringkat (lokal di perangkat ini) ----------
  function getLB() {
    const v = store.get(KEYS.lb, []);
    if (!Array.isArray(v)) return [];
    return v.filter((e) => e && typeof e.name === 'string' && Number.isFinite(e.score) && Number.isInteger(e.level));
  }
  function addLB(entry) {
    const lb = getLB();
    lb.push(entry);
    lb.sort((a, b) => b.score - a.score);
    store.set(KEYS.lb, lb.slice(0, 500));
  }
  // levelFilter 0 = total (jumlah skor terbaik tiap level), selain itu nomor level
  function lbRows(levelFilter) {
    const byName = new Map();
    for (const e of getLB()) {
      const k = e.name.toLowerCase();
      if (!byName.has(k)) byName.set(k, { name: e.name, perLevel: new Map() });
      const rec = byName.get(k);
      const prev = rec.perLevel.get(e.level);
      if (!prev || e.score > prev.score) rec.perLevel.set(e.level, e);
    }
    const rows = [];
    for (const rec of byName.values()) {
      if (levelFilter === 0) {
        let score = 0, stars = 0;
        for (const e of rec.perLevel.values()) { score += e.score; stars += e.stars || 0; }
        rows.push({ name: rec.name, score, stars, levels: rec.perLevel.size });
      } else if (rec.perLevel.has(levelFilter)) {
        const e = rec.perLevel.get(levelFilter);
        rows.push({ name: rec.name, score: e.score, stars: e.stars || 0 });
      }
    }
    return rows.sort((a, b) => b.score - a.score);
  }

  // ---------- Elemen ----------
  const boardEl = $('#board');
  const tilesEl = $('#tiles');
  const fxEl = $('#fx');
  const modalEl = $('#modal');
  const modalCard = $('#modal-card');

  // ---------- State permainan ----------
  const G = {
    session: 0, levelIdx: 0, level: null, grid: null,
    score: 0, moves: 0, goals: [],
    busy: false, playing: false, selected: null, hintTimer: 0,
  };
  const tileEls = new Map();
  let cell = 48;
  let modalDismiss = null;
  let playSeconds = 0;

  // ---------- Layar & modal ----------
  function show(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
    if (name === 'game') layout();
  }
  const screenIs = (name) => $('#screen-' + name).classList.contains('active');

  function openModal(content, dismiss) {
    modalCard.replaceChildren(content);
    modalEl.classList.remove('hidden');
    modalDismiss = dismiss || null;
    const first = modalCard.querySelector('.btn, select');
    if (first) first.focus({ preventScroll: true });
  }
  function closeModal() {
    modalEl.classList.add('hidden');
    modalCard.replaceChildren();
    modalDismiss = null;
  }
  const modalOpen = () => !modalEl.classList.contains('hidden');
  modalEl.addEventListener('click', (e) => { if (e.target === modalEl && modalDismiss) modalDismiss(); });
  const kbOnKeydown = (e) => {
    if (e.key !== 'Escape') return;
    if (modalOpen()) { if (modalDismiss) modalDismiss(); }
    else if (screenIs('game')) openPause();
  };
  document.addEventListener('keydown', kbOnKeydown);
  KB.listeners.push(kbOnKeydown);
  const btn = (label, onclick, secondary) =>
    h('button', { class: 'btn' + (secondary ? ' secondary' : ''), type: 'button', onclick: () => { Sound.click(); onclick(); } }, label);

  // ---------- Tampilan petak ----------
  function place(el, r, c) {
    if (el) el.style.transform = `translate(${c * cell}px, ${r * cell}px)`;
  }
  function setTileVisual(el, tile) {
    el.className = 'tile' + (tile.special ? ' sp-' + tile.special : '');
    el.firstChild.innerHTML = svgUse(symFor(tile));
  }
  function createTileEl(tile) {
    const el = h('div', { class: 'tile' }, h('div', { class: 'gem' }));
    setTileVisual(el, tile);
    tileEls.set(tile.id, el);
    tilesEl.append(el);
    return el;
  }
  function appear(el) {
    el.classList.add('appear');
    setTimeout(() => el.classList.remove('appear'), 400);
  }
  const tileElAt = (r, c) => (G.grid[r][c] ? tileEls.get(G.grid[r][c].id) : null);
  function forEachTile(fn) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (G.grid[r][c]) fn(G.grid[r][c], r, c);
  }

  function renderBoard() {
    tilesEl.replaceChildren();
    fxEl.replaceChildren();
    tileEls.clear();
    boardEl.classList.add('no-anim');
    forEachTile((t, r, c) => place(createTileEl(t), r, c));
    void boardEl.offsetWidth;
    boardEl.classList.remove('no-anim');
  }

  function layout() {
    if (!screenIs('game')) return;
    const top = $('#board-wrap').getBoundingClientRect().top;
    const availW = Math.min(window.innerWidth - 28, 560);
    const availH = window.innerHeight - top - 22;
    cell = Math.max(30, Math.floor(Math.min(availW, availH) / N));
    boardEl.style.setProperty('--cell', cell + 'px');
    if (!G.grid) return;
    boardEl.classList.add('no-anim');
    forEachTile((t, r, c) => place(tileEls.get(t.id), r, c));
    void boardEl.offsetWidth;
    boardEl.classList.remove('no-anim');
  }
  let resizeRaf = 0;
  const kbOnResize = () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(layout);
  };
  window.addEventListener('resize', kbOnResize);
  KB.listeners.push(kbOnResize);

  // ---------- Efek visual ----------
  function addFx(el, ms) {
    fxEl.append(el);
    setTimeout(() => el.remove(), ms || 800);
  }
  function showEffect(fx) {
    if (fx.kind === 'h') {
      const el = h('div', { class: 'fx-beam fx-h' });
      el.style.top = fx.r * cell + 'px';
      el.style.height = cell + 'px';
      addFx(el);
    } else if (fx.kind === 'v') {
      const el = h('div', { class: 'fx-beam fx-v' });
      el.style.left = fx.c * cell + 'px';
      el.style.width = cell + 'px';
      addFx(el);
    } else if (fx.kind === 'bomb' || fx.kind === 'bomb2') {
      const size = (fx.kind === 'bomb' ? 3 : 5) * cell;
      const el = h('div', { class: 'fx-ring' });
      el.style.width = el.style.height = size + 'px';
      el.style.left = (fx.c + 0.5) * cell - size / 2 + 'px';
      el.style.top = (fx.r + 0.5) * cell - size / 2 + 'px';
      addFx(el);
    } else if (fx.kind === 'rainbow') {
      addFx(h('div', { class: 'fx-flash' }));
    }
  }
  function playEffects(effects) {
    if (!effects.length) return;
    effects.forEach(showEffect);
    const kinds = new Set(effects.map((f) => f.kind));
    if (kinds.has('rainbow')) Sound.rainbow();
    if (kinds.has('bomb') || kinds.has('bomb2')) Sound.bomb();
    else if (kinds.has('h') || kinds.has('v')) Sound.line();
  }
  function spawnParticles(r, c, type, count) {
    const color = type >= 0 ? TYPE_COLORS[type] : '#f3d37a';
    for (let i = 0; i < count; i++) {
      const p = h('div', { class: 'particle' });
      const ang = Math.random() * Math.PI * 2;
      const dist = cell * (0.5 + Math.random() * 0.7);
      p.style.left = (c + 0.5) * cell + 'px';
      p.style.top = (r + 0.5) * cell + 'px';
      p.style.background = color;
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
      addFx(p, 600);
    }
  }
  function floatText(text, r, c) {
    const el = h('div', { class: 'float-score', text });
    el.style.left = (c + 0.5) * cell + 'px';
    el.style.top = (r + 0.5) * cell + 'px';
    addFx(el, 950);
  }
  function praise(text) {
    addFx(h('div', { class: 'praise', text }), 1150);
  }
  function popTile(tile, r, c, particles) {
    const el = tileEls.get(tile.id);
    if (!el) return;
    tileEls.delete(tile.id);
    el.classList.remove('selected', 'hint');
    el.classList.add('pop');
    if (particles) spawnParticles(r, c, tile.type, particles);
    setTimeout(() => el.remove(), 320);
  }

  async function animateFall(moves) {
    if (!moves.length) return;
    for (const m of moves) {
      if (!m.isNew) continue;
      const el = createTileEl(m.tile);
      el.style.transition = 'none';
      place(el, m.fromR, m.c);
    }
    void tilesEl.offsetWidth; // paksa reflow agar posisi awal tercatat
    let maxDur = 0;
    for (const m of moves) {
      const el = tileEls.get(m.tile.id);
      if (!el) continue;
      const dur = Math.min(520, 170 + (m.toR - m.fromR) * 55);
      el.style.transition = `transform ${dur}ms cubic-bezier(.3, 1.25, .6, 1)`;
      place(el, m.toR, m.c);
      maxDur = Math.max(maxDur, dur);
    }
    await sleep(maxDur + 20);
    for (const m of moves) {
      const el = tileEls.get(m.tile.id);
      if (el) el.style.transition = '';
    }
  }

  // ---------- HUD ----------
  function updateHUD() {
    const L = G.level;
    $('#hud-level').textContent = 'Level ' + (G.levelIdx + 1);
    const movesEl = $('#hud-moves');
    movesEl.textContent = G.moves;
    movesEl.classList.toggle('low', G.playing && G.moves <= 5);
    $('#hud-score').textContent = fmt(G.score);
    $('#hud-target').textContent = 'Target ' + fmt(L.target);
    const max = L.target * STAR_MUL[2];
    $('#score-fill').style.width = Math.min(100, (G.score / max) * 100) + '%';
    document.querySelectorAll('.star-mark').forEach((el, i) => {
      el.style.left = Math.min(96, (STAR_MUL[i] / STAR_MUL[2]) * 100) + '%';
      el.classList.toggle('on', G.score >= L.target * STAR_MUL[i]);
    });
    const goalsEl = $('#hud-goals');
    if (!G.goals.length) {
      goalsEl.replaceChildren(h('span', { class: 'goal-hint', text: 'Capai target skor!' }));
    } else {
      goalsEl.replaceChildren(...G.goals.map((g) => {
        const done = g.got >= g.count;
        return h('span', { class: 'goal' + (done ? ' done' : ''), title: TYPE_NAMES[g.type] },
          icon(g.type), done ? '✓' : `${Math.min(g.got, g.count)}/${g.count}`);
      }));
    }
  }
  const isWon = () => G.score >= G.level.target && G.goals.every((g) => g.got >= g.count);
  function starsFor(score) {
    return STAR_MUL.reduce((n, m) => (score >= G.level.target * m ? n + 1 : n), 0);
  }

  // ---------- Petunjuk ----------
  function clearHint() {
    clearTimeout(G.hintTimer);
    tilesEl.querySelectorAll('.tile.hint').forEach((el) => el.classList.remove('hint'));
  }
  function resetHint() {
    clearHint();
    if (G.playing) G.hintTimer = setTimeout(showHint, HINT_DELAY);
  }
  function showHint() {
    if (!G.playing || G.busy || modalOpen()) return;
    const moves = E.allMoves(G.grid);
    if (!moves.length) return;
    const m = moves[Math.floor(Math.random() * moves.length)];
    m.forEach(([r, c]) => { const el = tileElAt(r, c); if (el) el.classList.add('hint'); });
  }

  // ---------- Pilihan petak ----------
  function clearSelection() {
    if (G.selected) {
      const el = tileElAt(G.selected[0], G.selected[1]);
      if (el) el.classList.remove('selected');
    }
    G.selected = null;
  }
  function select(r, c) {
    clearSelection();
    G.selected = [r, c];
    const el = tileElAt(r, c);
    if (el) el.classList.add('selected');
    Sound.select();
  }

  // ---------- Inti alur permainan ----------
  async function trySwap(a, b) {
    if (G.busy || !G.playing) return;
    if (!E.inBounds(b[0], b[1]) || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return;
    const A = G.grid[a[0]][a[1]];
    const B = G.grid[b[0]][b[1]];
    if (!A || !B) return;
    const session = G.session;
    G.busy = true;
    clearHint();
    clearSelection();

    E.swap(G.grid, a, b);
    place(tileEls.get(A.id), b[0], b[1]);
    place(tileEls.get(B.id), a[0], a[1]);
    Sound.swap();
    await sleep(210);
    if (session !== G.session) return;

    let plan = null;
    if (E.isSpecialCombo(A, B)) plan = E.planCombo(G.grid, a, b, Math.random);
    else {
      const runs = E.findRuns(G.grid);
      if (runs.length) plan = E.planMatches(G.grid, runs, [b, a]);
    }

    if (!plan) {
      E.swap(G.grid, a, b);
      place(tileEls.get(A.id), a[0], a[1]);
      place(tileEls.get(B.id), b[0], b[1]);
      Sound.invalid();
      await sleep(210);
      if (session !== G.session) return;
      G.busy = false;
      resetHint();
      return;
    }

    G.moves--;
    updateHUD();
    if (plan.convert.length) {
      for (const cv of plan.convert) {
        const el = tileEls.get(cv.tile.id);
        if (el) { setTileVisual(el, cv.tile); appear(el); }
      }
      Sound.create();
      await sleep(380);
      if (session !== G.session) return;
    }
    if (!(await resolve(plan, session))) return;
    G.busy = false;
    checkEnd();
  }

  async function resolve(first, session) {
    const PRAISE = ['', '', '', 'Hebat!', 'Masya Allah!', 'Luar Biasa!', 'Barakallah!'];
    let combo = 1;
    let plan = first;
    while (plan) {
      const effects = plan.effects.concat(E.expandClear(G.grid, plan.clear, plan.triggered));
      playEffects(effects);
      const res = E.applyClear(G.grid, plan.clear, plan.creations, combo);
      const particles = res.removed.length > 24 ? 2 : 4;
      let sr = 0, sc = 0;
      for (const { tile, r, c } of res.removed) { popTile(tile, r, c, particles); sr += r; sc += c; }
      if (res.removed.length) floatText('+' + fmt(res.points), sr / res.removed.length, sc / res.removed.length);
      G.score += res.points;
      for (const g of G.goals) g.got += res.collected[g.type] || 0;
      Sound.match(combo);
      if (res.created.length) Sound.create();
      if (combo >= 3) praise(PRAISE[Math.min(combo, PRAISE.length - 1)]);
      updateHUD();

      await sleep(250);
      if (session !== G.session) return false;
      for (const { tile, r, c } of res.created) {
        const el = createTileEl(tile);
        place(el, r, c);
        appear(el);
      }
      await animateFall(E.applyGravity(G.grid, G.level.colors, Math.random));
      if (session !== G.session) return false;

      combo++;
      const runs = E.findRuns(G.grid);
      plan = runs.length ? E.planMatches(G.grid, runs, null) : null;
    }
    if (!E.findMove(G.grid)) {
      praise('Diacak ulang');
      Sound.shuffle();
      await sleep(600);
      if (session !== G.session) return false;
      if (E.shuffle(G.grid, Math.random)) {
        forEachTile((t, r, c) => place(tileEls.get(t.id), r, c));
        await sleep(350);
      } else {
        G.grid = E.createGrid(G.level.colors, Math.random);
        renderBoard();
      }
    }
    return session === G.session;
  }

  function checkEnd() {
    if (isWon()) finishWin();
    else if (G.moves <= 0) finishLose();
    else resetHint();
  }

  async function finishWin() {
    const session = G.session;
    G.playing = false;
    G.busy = true;
    clearHint();
    clearSelection();
    praise('Alhamdulillah!');
    await sleep(900);
    let i = 0;
    while (G.moves > 0) {
      if (session !== G.session) return;
      G.moves--;
      G.score += BONUS_PER_MOVE;
      const r = Math.floor(Math.random() * N);
      const c = Math.floor(Math.random() * N);
      showEffect({ kind: 'bomb', r, c });
      floatText('+' + BONUS_PER_MOVE, r, c);
      Sound.bonus(i++);
      updateHUD();
      await sleep(140);
    }
    if (session !== G.session) return;
    const lvl = G.levelIdx + 1;
    const stars = starsFor(G.score);
    const p = prog();
    const newBest = G.score > (p.best[lvl] || 0);
    if (newBest) p.best[lvl] = G.score;
    p.stars[lvl] = Math.max(p.stars[lvl] || 0, stars);
    p.unlocked = Math.max(p.unlocked, Math.min(LEVELS.length, lvl + 1));
    saveProgress();
    addLB({ name: player || 'Pemain', level: lvl, score: G.score, stars, date: Date.now() });
    const rank = lbRows(lvl).findIndex((row) => row.name.toLowerCase() === (player || 'Pemain').toLowerCase()) + 1;
    G.busy = false;
    Sound.win();
    showWinModal(stars, newBest, rank);
  }

  function finishLose() {
    G.playing = false;
    clearHint();
    clearSelection();
    updateHUD();
    Sound.lose();
    const missing = [];
    if (G.score < G.level.target) missing.push(`skor kurang ${fmt(G.level.target - G.score)}`);
    for (const g of G.goals) if (g.got < g.count) missing.push(`${TYPE_NAMES[g.type]} kurang ${g.count - g.got}`);
    openModal(h('div', null,
      h('h2', { text: 'Langkah Habis' }),
      h('p', { text: 'Sabar dan coba lagi, insya Allah bisa!' }),
      h('div', { class: 'big-score', text: fmt(G.score) }),
      h('p', { class: 'muted', text: 'Belum tercapai: ' + missing.join(', ') }),
      h('div', { class: 'modal-actions' },
        btn('Coba Lagi', () => startLevel(G.levelIdx)),
        btn('Peta Level', goLevels, true))
    ));
  }

  // ---------- Modal-modal ----------
  function goalChips(goals) {
    return h('div', { class: 'modal-goals' },
      goals.map(([type, count]) => h('span', { class: 'goal' }, icon(type), `${count} ${TYPE_NAMES[type]}`)));
  }

  function showLevelIntro() {
    const L = G.level;
    const best = prog().best[G.levelIdx + 1];
    openModal(h('div', null,
      h('h2', { text: 'Level ' + (G.levelIdx + 1) }),
      h('p', null, 'Raih minimal ', h('strong', { text: fmt(L.target) }), ' poin dalam ', h('strong', { text: String(L.moves) }), ' langkah.'),
      L.goals.length ? h('p', { text: 'Kumpulkan juga:' }) : null,
      L.goals.length ? goalChips(L.goals) : null,
      best ? h('p', { class: 'muted', text: 'Skor terbaikmu: ' + fmt(best) }) : null,
      h('div', { class: 'modal-actions' },
        btn('Mulai', () => {
          closeModal();
          G.playing = true;
          updateHUD();
          resetHint();
        }),
        btn('Peta Level', goLevels, true))
    ));
  }

  function openPause() {
    if (!G.playing || G.busy || modalOpen()) return;
    clearHint();
    const resume = () => { closeModal(); resetHint(); };
    openModal(h('div', null,
      h('h2', { text: 'Jeda' }),
      h('p', { class: 'muted', text: `Level ${G.levelIdx + 1} · Skor ${fmt(G.score)} · ${G.moves} langkah tersisa` }),
      h('div', { class: 'modal-actions' },
        btn('Lanjutkan', resume),
        btn('Ulangi Level', () => startLevel(G.levelIdx), true),
        btn('Cara Bermain', () => showHelp(openPauseAgain), true),
        btn('Peta Level', goLevels, true))
    ), resume);
  }
  function openPauseAgain() { closeModal(); openPause(); }

  function showWinModal(stars, newBest, rank) {
    const lvl = G.levelIdx + 1;
    const last = lvl >= LEVELS.length;
    const reopen = () => showWinModal(stars, newBest, rank);
    openModal(h('div', null,
      h('h2', { text: last ? 'Masya Allah, Tamat!' : 'Alhamdulillah!' }),
      h('p', { text: last ? 'Semua level di Kebun Barokah telah kamu selesaikan.' : `Level ${lvl} selesai.` }),
      h('div', { class: 'stars-big', 'aria-label': stars + ' bintang' },
        [0, 1, 2].map((k) => h('span', { class: k < stars ? 'on' : '', text: '★' }))),
      h('div', { class: 'big-score', text: fmt(G.score) }),
      newBest ? h('span', { class: 'badge', text: 'Rekor baru!' }) : null,
      rank ? h('p', { class: 'muted', text: `Peringkat #${rank} di level ini` }) : null,
      h('div', { class: 'modal-actions' },
        last ? btn('Peta Level', goLevels) : btn('Level Berikutnya', () => startLevel(G.levelIdx + 1)),
        btn('Ulangi', () => startLevel(G.levelIdx), true),
        btn('Peringkat', () => showLeaderboard(lvl, reopen), true))
    ));
  }

  function showLeaderboard(initialLevel, back) {
    let filter = initialLevel || 0;
    const sel = h('select', { 'aria-label': 'Pilih papan peringkat' },
      h('option', { value: '0', text: 'Total semua level' }),
      LEVELS.map((_, i) => h('option', { value: String(i + 1), text: 'Level ' + (i + 1) })));
    sel.value = String(filter);
    const body = h('div');
    const me = (player || '').toLowerCase();
    function render() {
      const rows = lbRows(filter).slice(0, 10);
      if (!rows.length) {
        body.replaceChildren(h('p', { class: 'lb-empty', text: 'Belum ada skor. Selesaikan level untuk masuk papan peringkat!' }));
        return;
      }
      body.replaceChildren(h('table', { class: 'lb-table' },
        h('thead', null, h('tr', null,
          h('th', { text: '#' }), h('th', { text: 'Nama' }),
          h('th', { class: 'num', text: filter === 0 ? 'Level' : '★' }), h('th', { class: 'num', text: 'Skor' }))),
        h('tbody', null, rows.map((row, i) => h('tr', { class: row.name.toLowerCase() === me ? 'me' : null },
          h('td', { class: 'rank', text: String(i + 1) }),
          h('td', { class: 'lb-name', text: row.name, title: row.name }),
          h('td', { class: 'num', text: filter === 0 ? String(row.levels) : '★'.repeat(row.stars) || '–' }),
          h('td', { class: 'num', text: fmt(row.score) }))))));
    }
    sel.addEventListener('change', () => { filter = Number(sel.value) || 0; render(); });
    render();
    const close = back || closeModal;
    openModal(h('div', null,
      h('h2', { text: '🏆 Papan Peringkat' }),
      h('p', { class: 'muted', text: 'Skor tersimpan di perangkat ini.' }),
      h('div', { class: 'lb-controls' }, sel),
      body,
      h('div', { class: 'modal-actions' }, btn(back ? 'Kembali' : 'Tutup', close))
    ), close);
  }

  function demoTile(type, special) {
    const t = { type, special };
    const el = h('div', { class: 'demo tile' + (special ? ' sp-' + special : '') }, h('div', { class: 'gem', html: svgUse(symFor(t)) }));
    el.style.position = 'relative';
    return el;
  }
  function showHelp(back) {
    const close = back || closeModal;
    openModal(h('div', { class: 'help' },
      h('h2', { text: 'Cara Bermain', style: 'text-align:center' }),
      h('p', { text: 'Geser (atau ketuk dua petak bersebelahan) untuk menukar posisi. Sejajarkan 3 atau lebih buah yang sama untuk memanennya. Capai target skor dan kumpulkan buah yang diminta sebelum langkah habis. Sisa langkah menjadi bonus poin!' }),
      h('h3', { text: 'Buah spesial' }),
      h('ul', null,
        h('li', null, demoTile(0, 'h'), h('span', null, h('strong', { text: 'Buah Bergaris' }), ' — sejajarkan 4. Menyapu satu baris atau kolom.')),
        h('li', null, demoTile(3, 'bomb'), h('span', null, h('strong', { text: 'Buah Bercahaya' }), ' — bentuk L atau T. Meledakkan area 3×3.')),
        h('li', null, demoTile(-1, 'rainbow'), h('span', null, h('strong', { text: 'Bintang Barokah' }), ' — sejajarkan 5. Tukar dengan buah apa pun untuk memanen semua buah sejenis.'))),
      h('p', { text: 'Tukar dua buah spesial bersebelahan untuk efek gabungan yang lebih dahsyat.' }),
      h('h3', { text: 'Mengapa halal?' }),
      h('ul', null,
        h('li', null, '🌴 Tema kurma, madu, zaitun, delima, tin, dan susu — makanan baik yang disebut dalam Al-Qur\'an.'),
        h('li', null, '🚫 Tanpa judi/undian berhadiah, tanpa pembelian dalam game, tanpa iklan.'),
        h('li', null, '🔈 Tanpa musik — hanya efek suara singkat yang bisa dimatikan.'),
        h('li', null, '🕌 Pengingat istirahat & ibadah setiap 20 menit bermain.')),
      h('div', { class: 'modal-actions' }, btn(back ? 'Kembali' : 'Mengerti', close))
    ), close);
  }

  function showBreakReminder() {
    clearHint();
    const resume = () => { closeModal(); resetHint(); };
    openModal(h('div', null,
      h('h2', { text: 'Waktunya Rehat Sejenak' }),
      h('p', { text: 'Kamu sudah bermain 20 menit. Istirahatkan mata, minum air, dan jangan lupa shalat bila sudah masuk waktunya.' }),
      h('div', { class: 'modal-actions' }, btn('Lanjut Bermain', resume), btn('Ke Beranda', goHome, true))
    ), resume);
  }

  // ---------- Navigasi ----------
  function stopGame() {
    G.session++;
    G.playing = false;
    G.busy = false;
    clearHint();
    clearSelection();
  }
  function goHome() {
    stopGame();
    closeModal();
    refreshHome();
    show('home');
  }
  function goLevels() {
    stopGame();
    closeModal();
    renderLevels();
    show('levels');
  }

  function startLevel(idx) {
    stopGame();
    closeModal();
    const L = LEVELS[idx];
    G.levelIdx = idx;
    G.level = L;
    G.score = 0;
    G.moves = L.moves;
    G.goals = L.goals.map(([type, count]) => ({ type, count, got: 0 }));
    G.grid = E.createGrid(L.colors, Math.random);
    show('game');
    renderBoard();
    updateHUD();
    layout();
    showLevelIntro();
  }

  function renderLevels() {
    const p = prog();
    let total = 0;
    const grid = $('#levels-grid');
    grid.replaceChildren(...LEVELS.map((L, i) => {
      const n = i + 1;
      const unlocked = n <= p.unlocked;
      const stars = Math.min(3, Number(p.stars[n]) || 0);
      total += stars;
      return h('button', {
        class: 'lvl' + (unlocked ? '' : ' locked') + (n === p.unlocked ? ' current' : ''),
        type: 'button',
        disabled: unlocked ? null : 'disabled',
        'aria-label': unlocked ? `Level ${n}, ${stars} bintang` : `Level ${n} terkunci`,
        onclick: unlocked ? () => { Sound.click(); startLevel(i); } : null,
      },
      h('span', { class: 'lvl-num', text: unlocked ? String(n) : '🔒' }),
      h('span', { class: 'lvl-stars' }, [0, 1, 2].map((k) => h('span', { class: k < stars ? 'on' : null, text: '★' }))));
    }));
    $('#levels-player').textContent = player || 'Pemain';
    $('#levels-stars').textContent = `★ ${total}/${LEVELS.length * 3}`;
  }

  function refreshSoundLabels() {
    $('#btn-sound-home').textContent = 'Suara: ' + (Sound.enabled ? 'Nyala' : 'Mati');
    $('#btn-sound-game').textContent = Sound.enabled ? '🔊' : '🔇';
  }
  function toggleSound() {
    Sound.setEnabled(!Sound.enabled);
    refreshSoundLabels();
    Sound.click();
  }
  function refreshHome() {
    $('#player-name').value = player;
  }
  function commitName() {
    const n = cleanName($('#player-name').value);
    const err = $('#name-error');
    if (!n) {
      err.textContent = 'Tulis namamu dulu ya.';
      $('#player-name').focus();
      return false;
    }
    err.textContent = '';
    player = n;
    $('#player-name').value = n;
    store.set(KEYS.player, n);
    return true;
  }

  // ---------- Input papan (geser / ketuk) ----------
  let drag = null;
  function cellFromEvent(e) {
    const rect = boardEl.getBoundingClientRect();
    const r = Math.floor((e.clientY - rect.top) / cell);
    const c = Math.floor((e.clientX - rect.left) / cell);
    return E.inBounds(r, c) ? [r, c] : null;
  }
  boardEl.addEventListener('pointerdown', (e) => {
    if (!G.playing || G.busy || modalOpen() || e.button > 0) return;
    const pos = cellFromEvent(e);
    if (!pos) return;
    e.preventDefault();
    drag = { x: e.clientX, y: e.clientY, r: pos[0], c: pos[1], id: e.pointerId };
    try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* tidak wajib */ }
  });
  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.35) return;
    const from = [drag.r, drag.c];
    const to = Math.abs(dx) > Math.abs(dy) ? [drag.r, drag.c + Math.sign(dx)] : [drag.r + Math.sign(dy), drag.c];
    drag = null;
    trySwap(from, to);
  });
  boardEl.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const pos = [drag.r, drag.c];
    drag = null;
    if (!G.playing || G.busy) return;
    const s = G.selected;
    if (s && s[0] === pos[0] && s[1] === pos[1]) clearSelection();
    else if (s && Math.abs(s[0] - pos[0]) + Math.abs(s[1] - pos[1]) === 1) trySwap(s, pos);
    else select(pos[0], pos[1]);
    resetHint();
  });
  boardEl.addEventListener('pointercancel', () => { drag = null; });

  // ---------- Tombol ----------
  $('#btn-play').addEventListener('click', () => {
    if (!commitName()) return;
    Sound.click();
    goLevels();
  });
  $('#player-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-play').click(); });
  $('#btn-leaderboard').addEventListener('click', () => { Sound.click(); showLeaderboard(0); });
  $('#btn-help').addEventListener('click', () => { Sound.click(); showHelp(); });
  $('#btn-sound-home').addEventListener('click', toggleSound);
  $('#btn-sound-game').addEventListener('click', toggleSound);
  $('#btn-levels-back').addEventListener('click', () => { Sound.click(); goHome(); });
  $('#btn-levels-lb').addEventListener('click', () => { Sound.click(); showLeaderboard(0); });
  $('#btn-pause').addEventListener('click', () => { Sound.click(); openPause(); });

  // Web Audio baru boleh dibuat setelah interaksi pertama pengguna
  const kbUnlock = () => Sound.unlock();
  document.addEventListener('pointerdown', kbUnlock, { once: true });
  KB.listeners.push(kbUnlock);

  // Pengingat istirahat: hanya menghitung waktu bermain aktif
  KB.intervals.push(setInterval(() => {
    if (!G.playing || document.hidden || modalOpen() || !screenIs('game')) return;
    playSeconds++;
    if (playSeconds >= BREAK_SECONDS && !G.busy) {
      playSeconds = 0;
      showBreakReminder();
    }
  }, 1000));

  refreshSoundLabels();
  refreshHome();

  // === patch integrasi web: hentikan game sepenuhnya saat komponen dilepas ===
  KB.stop = () => {
    KB.intervals.forEach((t) => clearInterval(t));
    KB.listeners.forEach((fn) => {
      window.removeEventListener('resize', fn);
      window.removeEventListener('keydown', fn);
      window.removeEventListener('pointerdown', fn);
      document.removeEventListener('keydown', fn);
      document.removeEventListener('pointerdown', fn);
    });
    if (KB.ctx && KB.ctx.state !== 'closed') {
      try { KB.ctx.close(); } catch (e) { /* abaikan */ }
    }
  };
})();
