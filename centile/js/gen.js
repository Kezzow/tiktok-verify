// Générateurs d'items : chaque item est produit par des règles, puis vérifié pour n'avoir qu'une seule bonne réponse.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const int = (r, n) => Math.floor(r() * n);
export const pick = (r, a) => a[int(r, a.length)];
export function shuffle(r, a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const key = o => JSON.stringify(o);
function finish(r, good, bad) {
  const opts = shuffle(r, [good, ...bad]);
  return { opts, ans: opts.indexOf(good) };
}

/* ---------- Matrices ---------- */
const grid = f => [0, 1, 2].map(l => [0, 1, 2].map(c => f(l, c)));
const rowc = v => grid(l => v[l]);
const colc = v => grid((l, c) => v[c]);
const latin = (v, d) => grid((l, c) => v[(l * d + c) % 3]);
const prog = (s, k, m) => grid((l, c) => (((s[l] + k * c) % m) + m) % m);
export const OPS = {
  xor: (a, b) => a ^ b, or: (a, b) => a | b, and: (a, b) => a & b,
  amb: (a, b) => a & ~b, bma: (a, b) => b & ~a, a: a => a, b: (a, b) => b
};
// Toute règle compatible avec les lignes (ou colonnes) complètes doit donner la même réponse.
export function opUnique(g) {
  const T = [0, 1, 2].map(i => [0, 1, 2].map(j => g[j][i]));
  return [g, T].every(m => Object.values(OPS).every(f =>
    !(f(m[0][0], m[0][1]) === m[0][2] && f(m[1][0], m[1][1]) === m[1][2]) || f(m[2][0], m[2][1]) === g[2][2]));
}
const bits = n => { let k = 0; while (n) { k += n & 1; n >>= 1; } return k; };
function opGrid(r, op, nb, lo, hi) {
  for (;;) {
    const rnd = () => { let m; do m = int(r, 1 << nb); while (bits(m) < lo || bits(m) > hi); return m; };
    const g = [0, 1, 2].map(() => { const a = rnd(), b = rnd(); return [a, b, OPS[op](a, b)]; });
    const flat = g.flat();
    if (flat.some(v => !v || bits(v) > hi + 1) || new Set(flat).size < 7 || g.some(l => l[0] === l[1])) continue;
    if (opUnique(g)) return g;
  }
}
function opBad(r, g, nb) {
  const [a, b, c] = g[2], s = new Set();
  Object.values(OPS).forEach(f => s.add(f(a, b)));
  for (let i = 0; i < nb; i++) s.add(c ^ (1 << i));
  s.delete(c); s.delete(0);
  return shuffle(r, [...s]);
}
export const MAT_LEVELS = 14;
export function matrix(r, lv) {
  const sh = shuffle(r, [0, 1, 2, 3, 4, 5]), S = sh.slice(0, 3), F = shuffle(r, [0, 1, 2]), Z = shuffle(r, [0, 1, 2]);
  const d = 1 + int(r, 2), e = 3 - d, G = {}, alt = {};
  const st8 = () => shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3);
  if (lv === 0) { G.shape = rowc(S); G.fill = colc(F); }
  if (lv === 1) { G.shape = latin(S, d); G.fill = rowc([F[0], F[0], F[0]]); alt.shape = sh; alt.fill = [F[0]]; }
  if (lv === 2) { G.count = colc(r() < .5 ? [1, 2, 3] : [3, 2, 1]); G.shape = rowc(S); }
  if (lv === 3) { G.shape = latin(S, d); G.fill = colc(F); }
  if (lv === 4) { G.rot = prog(st8(), pick(r, [1, -1, 2, -2]), 8); G.fill = rowc(F); alt.rot = [0, 1, 2, 3, 4, 5, 6, 7]; }
  if (lv === 5) { G.shape = latin(S, d); G.fill = latin(F, e); }
  if (lv === 6) { G.shape = latin(S, d); G.count = latin(shuffle(r, [1, 2, 3]), e); G.fill = colc(F); }
  if (lv === 7) G.seg = opGrid(r, 'or', 8, 1, 3);
  if (lv === 8) { G.shape = latin(S, d); G.fill = latin(F, e); G.size = r() < .5 ? rowc(Z) : colc(Z); }
  if (lv === 9) {
    const k = pick(r, [1, -1]);
    G.rot = prog(st8(), k, 8); G.orb = prog(st8(), -2 * k, 8);
    alt.rot = [0, 1, 2, 3, 4, 5, 6, 7]; alt.orb = alt.rot;
  }
  if (lv === 10) G.seg = opGrid(r, 'xor', 8, 2, 4);
  if (lv === 11) G.seg = opGrid(r, pick(r, ['and', 'amb']), 8, 3, 6);
  if (lv === 12) { G.seg = opGrid(r, 'xor', 8, 2, 4); G.frame = latin(shuffle(r, [0, 1, 2]), d); }
  if (lv === 13) { G.seg = opGrid(r, 'xor', 8, 2, 4); G.dots = opGrid(r, 'xor', 6, 2, 4); }
  const ks = Object.keys(G);
  const cells = grid((l, c) => Object.fromEntries(ks.map(k => [k, G[k][l][c]]))).flat();
  const good = cells.pop();
  for (const k of ks) {
    if (k === 'seg') alt[k] = [good[k], ...opBad(r, G[k], 8)];
    else if (k === 'dots') alt[k] = [good[k], ...opBad(r, G[k], 6)];
    else alt[k] = alt[k] || [...new Set(G[k].flat())];
  }
  // Mauvaises réponses : chaque valeur fausse revient plusieurs fois, pour qu'on ne devine pas par élimination visuelle.
  const near = {}, nv = ks.filter(k => alt[k].length > 1).length;
  ks.forEach(k => near[k] = shuffle(r, alt[k].filter(v => v !== good[k])).slice(0, nv > 1 ? 2 : 5));
  let pool = [{}];
  for (const k of ks) pool = pool.flatMap(o => [good[k], ...near[k]].map(v => ({ ...o, [k]: v })));
  const diff = o => ks.filter(k => o[k] !== good[k]).length;
  pool = shuffle(r, pool.filter(o => diff(o) > 0));
  const one = pool.filter(o => diff(o) === 1), more = pool.filter(o => diff(o) > 1);
  const bad = [...one.slice(0, 3), ...more, ...one.slice(3)].slice(0, 5);
  return { cells, ...finish(r, good, bad) };
}
const INK = '#16213A', FILL = ['#fff', '#A9B4C8', INK];
const poly = (n, R, a0, R2) => Array.from({ length: R2 ? n * 2 : n }, (_, i) => {
  const a = a0 + i * Math.PI * 2 / (R2 ? n * 2 : n), q = R2 && i % 2 ? R2 : R;
  return (q * Math.cos(a)).toFixed(1) + ',' + (q * Math.sin(a)).toFixed(1);
}).join(' ');
function shapeSVG(s, R, fill) {
  const a = `fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  if (s === 0) return `<circle r="${R * .92}" ${a}/>`;
  if (s === 1) return `<rect x="${-R * .82}" y="${-R * .82}" width="${R * 1.64}" height="${R * 1.64}" ${a}/>`;
  if (s === 2) return `<polygon points="${poly(3, R * 1.12, -Math.PI / 2)}" ${a}/>`;
  if (s === 3) return `<polygon points="${poly(4, R * 1.08, 0)}" ${a}/>`;
  if (s === 4) return `<polygon points="${poly(5, R * 1.15, -Math.PI / 2, R * .5)}" ${a}/>`;
  const t = R * .34, q = R * .98;
  return `<path d="M${-t} ${-q}H${t}V${-t}H${q}V${t}H${t}V${q}H${-t}V${t}H${-q}V${-t}H${-t}Z" ${a}/>`;
}
const SEG = ['M50 24V76', 'M24 50H76', 'M24 24L76 76', 'M76 24L24 76', 'M24 24H76', 'M76 24V76', 'M76 76H24', 'M24 76V24'];
const DOT = [[9, 25], [9, 50], [9, 75], [91, 25], [91, 50], [91, 75]];
const POS = { 1: [[50, 50]], 2: [[28, 50], [72, 50]], 3: [[50, 28], [28, 70], [72, 70]] };
export function cellSVG(c) {
  let o = '';
  if (c.frame === 0) o += `<circle cx="50" cy="50" r="46" fill="none" stroke="${INK}" stroke-width="3"/>`;
  if (c.frame === 1) o += `<rect x="6" y="6" width="88" height="88" fill="none" stroke="${INK}" stroke-width="3"/>`;
  if (c.frame === 2) o += `<path d="M50 2L98 50 50 98 2 50Z" fill="none" stroke="${INK}" stroke-width="3"/>`;
  if (c.seg !== undefined) {
    const p = SEG.filter((_, i) => c.seg >> i & 1).join('');
    const t = c.frame !== undefined ? 'translate(50 50) scale(.78) translate(-50 -50)' : 'translate(50 50) scale(1.15) translate(-50 -50)';
    o += `<path transform="${c.dots !== undefined ? '' : t}" d="${p}" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  }
  if (c.dots !== undefined) DOT.forEach(([x, y], i) => { if (c.dots >> i & 1) o += `<circle cx="${x}" cy="${y}" r="6" fill="${INK}"/>`; });
  if (c.shape !== undefined) {
    const n = c.count || 1, R = c.size !== undefined ? [14, 24, 37][c.size] : n > 1 || c.count ? 18 : 32;
    POS[n].forEach(([x, y]) => o += `<g transform="translate(${x} ${y})">${shapeSVG(c.shape, R, FILL[c.fill ?? 1])}</g>`);
  }
  if (c.rot !== undefined) {
    const k = c.orb !== undefined ? .72 : 1;
    o += `<path transform="translate(50 50) rotate(${c.rot * 45}) scale(${k})" d="M0-38L20-8H8V36H-8V-8H-20Z" fill="${FILL[c.fill ?? 1]}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  if (c.orb !== undefined) {
    const a = (c.orb * 45 - 90) * Math.PI / 180;
    o += `<circle cx="50" cy="50" r="41" fill="none" stroke="#C3CBDA" stroke-width="1.5"/><circle cx="${(50 + 41 * Math.cos(a)).toFixed(1)}" cy="${(50 + 41 * Math.sin(a)).toFixed(1)}" r="7" fill="${INK}"/>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${o}</svg>`;
}

/* ---------- Balances ---------- */
const BAL = [ // formes, balances, objets max par plateau, objets de la question, balances nécessaires
  [2, 1, 2, 2, 1], [2, 1, 3, 2, 1], [3, 2, 2, 1, 2], [3, 2, 3, 1, 2], [3, 2, 3, 2, 2],
  [3, 2, 4, 2, 2], [3, 2, 4, 3, 2], [4, 3, 2, 1, 3], [4, 3, 3, 2, 3], [4, 3, 4, 3, 3]];
export const BAL_LEVELS = BAL.length;
export function rank(rows) {
  const m = rows.map(l => l.slice()); let k = 0;
  for (let c = 0; c < m[0].length && k < m.length; c++) {
    const p = m.findIndex((l, i) => i >= k && Math.abs(l[c]) > 1e-9);
    if (p < 0) continue;
    [m[k], m[p]] = [m[p], m[k]];
    for (let i = k + 1; i < m.length; i++) { const f = m[i][c] / m[k][c]; m[i] = m[i].map((v, j) => v - f * m[k][j]); }
    k++;
  }
  return k;
}
function multisets(n, max) {
  const out = [];
  const go = (i, left, cur) => {
    if (i === n) { if (cur.some(Boolean)) out.push(cur); return; }
    for (let k = 0; k <= left; k++) go(i + 1, left - k, [...cur, k]);
  };
  go(0, max, []);
  return out;
}
const sum = a => a.reduce((x, y) => x + y, 0);
const dis = (a, b) => a.every((v, i) => !v || !b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
export const weight = (m, w) => sum(m.map((v, i) => v * w[i]));
export function balance(r, lv) {
  const [n, ns, mx, qs, need] = BAL[lv];
  for (;;) {
    const w = shuffle(r, [1, 2, 3, 4, 5]).slice(0, n), all = multisets(n, mx);
    const pairs = [];
    for (const a of all) for (const b of all) if (dis(a, b) && weight(a, w) === weight(b, w)) pairs.push([a, b]);
    const sc = shuffle(r, pairs).slice(0, ns);
    if (sc.length < ns) continue;
    const rows = sc.map(([a, b]) => sub(a, b));
    if (rank(rows) !== n - 1) continue;
    const big = multisets(n, n === 2 ? 5 : 4);
    const q = pick(r, big.filter(a => sum(a) === qs)), W = weight(q, w);
    const cand = big.filter(b => dis(q, b));
    const goods = shuffle(r, cand.filter(b => weight(b, w) === W)).filter(b => {
      const t = sub(q, b);
      if (sc.some(([x, y]) => key([x, y]) === key([q, b]) || key([y, x]) === key([q, b]))) return false;
      if (need === 1) return true;
      return rows.every((_, i) => rank([...rows.filter((_, j) => j !== i), t]) > ns - 1);
    });
    if (!goods.length) continue;
    const bad = shuffle(r, cand.filter(b => weight(b, w) !== W))
      .sort((a, b) => Math.abs(weight(a, w) - W) - Math.abs(weight(b, w) - W)).slice(0, 7);
    if (bad.length < 4) continue;
    return { n, w, scales: sc, q, col: shuffle(r, [0, 1, 2, 3]).slice(0, n), ...finish(r, goods[0], shuffle(r, bad).slice(0, 4)) };
  }
}
const COL = ['#E8487F', '#2F6FDE', '#0E8F7E', '#F2A413'];
const tok = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` + [
  `<circle r="10" fill="${COL[0]}"/>`, `<rect x="-9" y="-9" width="18" height="18" fill="${COL[1]}"/>`,
  `<polygon points="0,-11 11,9 -11,9" fill="${COL[2]}"/>`, `<polygon points="${poly(5, 12, -Math.PI / 2, 5.4)}" fill="${COL[3]}"/>`][k] + '</g>';
const flat = (m, col) => m.flatMap((v, i) => Array(v).fill(col[i]));
const NAMES = [['rond', 'ronds'], ['carré', 'carrés'], ['triangle', 'triangles'], ['étoile', 'étoiles']];
export const tokText = (m, col) => m.map((v, i) => v ? `${v} ${NAMES[col[i]][v > 1 ? 1 : 0]}` : '').filter(Boolean).join(' et ');
export function tokensSVG(m, col) {
  const t = flat(m, col), w = t.length * 27;
  return `<svg viewBox="0 0 136 30" role="img" aria-label="${tokText(m, col)}">${t.map((k, i) => tok(k, 68 - w / 2 + 13.5 + i * 27, 15, 1)).join('')}</svg>`;
}
export function scaleSVG(l, rgt, col) {
  const side = (m, cx) => { const t = flat(m, col); return t.map((k, i) => tok(k, cx + (i - (t.length - 1) / 2) * 26, 25, 1.05)).join(''); };
  return `<svg viewBox="0 0 260 84" role="img" aria-label="À gauche : ${tokText(l, col)}. À droite : ${rgt ? tokText(rgt, col) : 'à trouver'}.">
<path d="M12 40H122M138 40H248" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M67 40V54H193V40M130 54V74M108 77H152" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
${side(l, 67)}${rgt ? side(rgt, 193) : `<text x="193" y="34" text-anchor="middle" font-size="28" font-weight="700" fill="${INK}">?</text>`}</svg>`;
}

/* ---------- Rotations 3D ---------- */
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const ROT = (() => {
  const out = [];
  for (const x of DIR) for (const y of DIR) {
    if (x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) continue;
    out.push([x, y, [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]]);
  }
  return out;
})();
const turn = (c, m) => c.map(p => m.map(l => l[0] * p[0] + l[1] * p[1] + l[2] * p[2]));
const norm = c => {
  const mn = [0, 1, 2].map(i => Math.min(...c.map(p => p[i])));
  return c.map(p => p.map((v, i) => v - mn[i])).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
};
export const canon = c => ROT.map(m => key(norm(turn(c, m)))).sort()[0];
const mirror = c => c.map(([x, y, z]) => [-x, y, z]);
function snake(r, arms) {
  for (;;) {
    const c = [[0, 0, 0]]; let last = -1, ok = true;
    for (const n of arms) {
      let d; do d = int(r, 6); while (last >= 0 && d >> 1 === last >> 1);
      last = d;
      for (let i = 0; i < n; i++) { const p = c[c.length - 1]; c.push(p.map((v, j) => v + DIR[d][j])); }
    }
    for (let i = 0; i < c.length && ok; i++) for (let j = i + 1; j < c.length; j++) {
      const q = Math.abs(c[i][0] - c[j][0]) + Math.abs(c[i][1] - c[j][1]) + Math.abs(c[i][2] - c[j][2]);
      if (q === 0 || (q === 1 && j !== i + 1)) { ok = false; break; }
    }
    if (ok) return c;
  }
}
const AZ = .56, EL = .5;
const VIEW = [Math.sin(AZ) * Math.cos(EL), -Math.cos(AZ) * Math.cos(EL), Math.sin(EL)]; // vers l'observateur : +x, -y, +z
const proj = ([x, y, z]) => [x * Math.cos(AZ) + y * Math.sin(AZ), -(z * Math.cos(EL) + (-x * Math.sin(AZ) + y * Math.cos(AZ)) * Math.sin(EL))];
const FACES = [[[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]]];
// Part visible du cube le plus caché : une figure n'est gardée que si tous ses cubes se voient bien.
export function worstVisible(c) {
  const set = new Set(c.map(String)); let worst = 1;
  for (const p of c) {
    let seen = 0, tot = 0;
    for (const [, q] of FACES) for (let a = 1; a < 6; a += 2) for (let b = 1; b < 6; b += 2) {
      tot++;
      const s = [0, 1, 2].map(i => p[i] + q[0][i] + (q[1][i] - q[0][i]) * a / 6 + (q[3][i] - q[0][i]) * b / 6);
      let hit = false;
      for (let t = .03; t < 9 && !hit; t += .06) hit = set.has(String(s.map((v, i) => Math.floor(v + VIEW[i] * t))));
      if (!hit) seen++;
    }
    worst = Math.min(worst, seen / tot);
  }
  return worst;
}
function views(r, c, avoid) {
  return shuffle(r, ROT).map(m => norm(turn(c, m))).find(v => !avoid.includes(key(v)) && worstVisible(v) > .3);
}
const ROTL = [[[2, 1], 0], [[1, 2, 1], 0], [[2, 2, 1], 0], [[1, 1, 2], 1], [[1, 2, 1], 1], [[2, 1, 2], 1], [[2, 2, 1], 1], [[1, 2, 1, 1], 1], [[2, 2, 2, 1], 1], [[2, 1, 2, 2], 1]];
export const ROT_LEVELS = ROTL.length;
export function rotation(r, lv) {
  const [arms, mir] = ROTL[lv];
  for (;;) {
    const s = snake(r, arms), ks = canon(s), km = canon(mirror(s)), bad = [];
    if (mir && ks === km) continue;
    if (mir) {
      let v, kv, t = 0;
      do { v = snake(r, shuffle(r, arms)); kv = canon(v); } while ((kv === ks || kv === km || kv === canon(mirror(v))) && ++t < 60);
      if (t >= 60) continue;
      bad.push(mirror(s), v, mirror(v));
    } else {
      const used = [ks, km]; let t = 0;
      while (bad.length < 3 && t++ < 200) {
        const v = snake(r, lv === 0 ? pick(r, [[1, 1, 1], [3], [1, 2, 1], [1, 1]]) : shuffle(r, arms.concat(r() < .4 ? [1] : [])));
        const k = canon(v);
        if (!used.includes(k)) { used.push(k, canon(mirror(v))); bad.push(v); }
      }
      if (bad.length < 3) continue;
    }
    const stem = views(r, s, []);
    if (!stem) continue;
    const good = views(r, s, [key(stem)]), bv = bad.map(b => views(r, b, []));
    if (!good || bv.some(b => !b)) continue;
    return { stem, ...finish(r, good, bv) };
  }
}
export function cubesSVG(c) {
  const f = [];
  const set = new Set(c.map(String));
  c.slice().sort((a, b) => sum(a.map((v, i) => v * VIEW[i])) - sum(b.map((v, i) => v * VIEW[i]))).forEach(p =>
    FACES.forEach(([d, q], i) => {
      if (!set.has(String(p.map((v, j) => v + d[j])))) f.push([q.map(k => proj(k.map((v, j) => v + p[j]))), ['#8FA3CC', '#C9D4EC', '#F4F7FD'][i]]);
    }));
  const xs = f.flatMap(g => g[0].map(p => p[0])), ys = f.flatMap(g => g[0].map(p => p[1]));
  const w = 5.2, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const W = Math.max(w, Math.max(...xs) - Math.min(...xs) + .3, Math.max(...ys) - Math.min(...ys) + .3);
  return `<svg viewBox="${(cx - W / 2).toFixed(2)} ${(cy - W / 2).toFixed(2)} ${W.toFixed(2)} ${W.toFixed(2)}" aria-hidden="true">${f.map(([p, k]) =>
    `<polygon points="${p.map(q => q.map(v => v.toFixed(2)).join()).join(' ')}" fill="${k}" stroke="${INK}" stroke-width=".07" stroke-linejoin="round"/>`).join('')}</svg>`;
}

/* ---------- Pliages ---------- */
const FOL = [[1, 1, 1], [1, 2, 0], [2, 1, 1], [2, 1, 0], [2, 2, 0], [3, 1, 1], [3, 1, 0], [3, 2, 0]]; // plis, trous, plis au milieu seulement
export const FOL_LEVELS = FOL.length;
export function foldSheet(folds) {
  let pos = [], ext = [0, 4, 0, 4]; const states = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) pos.push([x, y]);
  for (const [ax, k, side] of folds) {
    pos = pos.map(p => { const q = p.slice(); if (side ? q[ax] >= k : q[ax] < k) q[ax] = 2 * k - 1 - q[ax]; return q; });
    ext = ext.slice(); ext[ax * 2 + (side ? 1 : 0)] = k;
    states.push({ pos, ext });
  }
  return { pos, ext, states };
}
const unfold = (pos, holes) => pos.map((p, i) => holes.some(h => h[0] === p[0] && h[1] === p[1]) ? i : -1).filter(i => i >= 0);
export function folding(r, lv) {
  const [nf, nh, mid] = FOL[lv];
  for (;;) {
    const folds = []; let ext = [0, 4, 0, 4], ok = true;
    for (let i = 0; i < nf; i++) {
      const c = [];
      for (const ax of [0, 1]) {
        const [a, b] = [ext[ax * 2], ext[ax * 2 + 1]];
        for (let k = a + 1; k < b; k++) for (const s of [0, 1]) {
          const mv = s ? b - k : k - a, rest = b - a - mv;
          if (mid ? mv === rest : mv <= rest) c.push([ax, k, s]);
        }
      }
      if (!c.length) { ok = false; break; }
      const f = pick(r, c); folds.push(f); ext = foldSheet(folds).ext;
    }
    if (!ok || (nf > 1 && folds.every(f => f[0] === folds[0][0]))) continue;
    if (!mid && nf > 1 && folds.every(([ax, k]) => k === 2)) continue;
    const { pos } = foldSheet(folds), lay = {};
    pos.forEach(p => lay[p] = (lay[p] || 0) + 1);
    const cells = shuffle(r, Object.keys(lay)).map(s => s.split(',').map(Number));
    const holes = cells.slice(0, nh);
    if (holes.length < nh || cells.length <= nh) continue;
    if (Math.max(...holes.map(h => lay[h])) < Math.min(2 ** nf, 4)) continue;
    const good = unfold(pos, holes), kg = key(good);
    const at = i => [i % 4, i >> 2], ix = (x, y) => y * 4 + x, uniq = a => [...new Set(a)].sort((a, b) => a - b);
    const cand = [
      uniq(good.map(i => { const [x, y] = at(i); return ix(3 - x, y); })), uniq(good.map(i => { const [x, y] = at(i); return ix(x, 3 - y); })),
      uniq(good.map(i => { const [x, y] = at(i); return ix(y, x); })), uniq(good.map(i => { const [x, y] = at(i); return ix((x + 1) % 4, y); })),
      uniq(good.map(i => { const [x, y] = at(i); return ix(x, (y + 1) % 4); })),
      uniq(holes.map(h => ix(...h))), unfold(foldSheet(folds.slice(1)).pos, holes),
      ...folds.map((_, k) => unfold(foldSheet(folds.filter((_, j) => j !== k)).pos, holes)),
      ...good.map(g => good.filter(i => i !== g))
    ];
    for (let k = 0; k < 12; k++) {
      const g = pick(r, good), free = Array.from({ length: 16 }, (_, i) => i).filter(i => !good.includes(i));
      if (free.length) cand.push(uniq(good.map(i => i === g ? pick(r, free) : i)));
    }
    const seen = new Set([kg]), bad = [];
    for (const c of [...shuffle(r, cand.slice(0, 7 + nf)), ...shuffle(r, cand.slice(7 + nf))]) {
      if (bad.length < 4 && c.length && !seen.has(key(c))) { seen.add(key(c)); bad.push(c); }
    }
    if (bad.length < 4) continue;
    return { folds, holes, ...finish(r, good, bad) };
  }
}
const hole = (x, y, s) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
export function foldSVG(folds, holes) {
  const { pos } = foldSheet(folds), lay = {}, u = 20, o = 4;
  pos.forEach(p => lay[p] = (lay[p] || 0) + 1);
  const L = (x, y) => lay[[x, y]] || 0; let g = '', e = '';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (L(x, y))
    g += `<rect x="${o + x * u}" y="${o + y * u}" width="${u + .4}" height="${u + .4}" fill="${['', '#F1F4FA', '#D5DDEE', '#C2CDE4', '#AFBDDB'][Math.min(4, L(x, y))]}"/>`;
  for (let y = 0; y < 4; y++) for (let x = 0; x <= 4; x++) if (L(x - 1, y) !== L(x, y)) e += `M${o + x * u} ${o + y * u}v${u}`;
  for (let x = 0; x < 4; x++) for (let y = 0; y <= 4; y++) if (L(x, y - 1) !== L(x, y)) e += `M${o + x * u} ${o + y * u}h${u}`;
  let arrow = '';
  if (!holes) {
    const [ax, k, s] = folds[folds.length - 1], pe = foldSheet(folds.slice(0, -1)).ext, d = s ? -1 : 1;
    const m = o + (pe[ax ? 0 : 2] + pe[ax ? 1 : 3]) / 2 * u, c = o + k * u, T = (a, b) => ax ? `${b} ${a}` : `${a} ${b}`;
    arrow = `<path d="M${T(c - d * 13, m)}L${T(c + d * 13, m)}M${T(c + d * 6, m - 6)}L${T(c + d * 13, m)}L${T(c + d * 6, m + 6)}" fill="none" stroke="#C21D58" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<svg viewBox="0 0 88 88" aria-hidden="true"><rect x="${o}" y="${o}" width="80" height="80" fill="none" stroke="#8A95AB" stroke-dasharray="3 3"/>${g}<path d="${e}" stroke="${INK}" stroke-width="1.8" stroke-linecap="square"/>${(holes || []).map(h => hole(o + h[0] * u + 10, o + h[1] * u + 10, 5.5)).join('')}${arrow}</svg>`;
}
export function sheetSVG(h) {
  let l = ''; for (let i = 1; i < 4; i++) l += `M${4 + i * 20} 4v80M4 ${4 + i * 20}h80`;
  return `<svg viewBox="0 0 88 88" aria-hidden="true"><rect x="4" y="4" width="80" height="80" fill="#F1F4FA" stroke="${INK}" stroke-width="1.8"/><path d="${l}" stroke="#CDD5E4" stroke-width="1"/>${h.map(i => hole(14 + (i % 4) * 20, 14 + (i >> 2) * 20, 5.5)).join('')}</svg>`;
}

/* ---------- Mémoire et vitesse ---------- */
export function digits(r, n) {
  for (;;) {
    const d = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    while (d.length < n) d.push(pick(r, d.slice(0, 6)));
    const s = d.slice(0, n);
    if (s.every((v, i) => !i || v !== s[i - 1]) && !s.some((v, i) => i > 1 && Math.abs(v - s[i - 1]) === 1 && v - s[i - 1] === s[i - 1] - s[i - 2])) return s;
  }
}
const GL = ['M5 5v14h14', 'M5 19V5h14', 'M12 4v16M4 12h16', 'M5 5l14 14M19 5L5 19', 'M4 18L12 5l8 13', 'M4 6l8 13 8-13', 'M5 17a7 9 0 0 1 14 0', 'M4 9h16M4 15h16', 'M12 4v15M5 19h14', 'M12 20V5M5 5h14',
  'M12 5a7 7 0 1 0 .01 0', 'M6 5v14M18 5v14M6 12h12', 'M5 6h14L5 18h14', 'M18 5a8 7 0 1 0 0 14', 'M6 6h12v12H6z', 'M5 6h14L12 19z', 'M5 7a7 9 0 0 0 14 0', 'M9 4v16M15 4v16'];
export const glyph = i => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GL[i]}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const codeKey = r => shuffle(r, GL.map((_, i) => i)).slice(0, 9);
export function codeSeq(r, n) {
  const s = []; while (s.length < n) { const v = int(r, 9); if (v !== s[s.length - 1]) s.push(v); } return s;
}
export function symbolItem(r) {
  const g = shuffle(r, GL.map((_, i) => i)), yes = r() < .5, row = g.slice(2, 7);
  if (yes) row[int(r, 5)] = g[int(r, 2)];
  return { targets: g.slice(0, 2), row, yes };
}
