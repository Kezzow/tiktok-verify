import * as G from './gen.js';
import { ANALOGIES, VOCABULAIRE } from './words.js';
import { TESTS, INDICES, compute, centile, below, level, bubbles } from './score.js';

const app = document.getElementById('app'), KEY = 'centile-v1', SPAN = { endroit: [3, 9], envers: [2, 8] };
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* navigation privée : le test marche sans sauvegarde */ } }
};
const T = {
  matrices: { n: G.MAT_LEVELS, sec: 90, gen: G.matrix, help: 'Une case manque dans le tableau. Trouvez la règle qui relie les cases, puis choisissez celle qui complète le tableau.', why: 'Chaque ligne garde la même forme et chaque colonne garde le même remplissage.' },
  analogies: { n: 10, sec: 30, gen: (r, l) => word(r, ANALOGIES[l]), help: 'Deux mots sont liés d’une certaine façon. Trouvez le mot qui crée le même lien avec le troisième.', why: '« Chaud » est le contraire de « froid », comme « haut » est le contraire de « bas ».' },
  rotations: { n: G.ROT_LEVELS, sec: 60, gen: G.rotation, help: 'Observez la figure du haut. Une seule réponse montre la même figure, tournée dans l’espace. Attention : une figure en miroir n’est pas la même figure.', why: 'La bonne figure a les mêmes blocs dans la même disposition. Seul l’angle de vue change.' },
  endroit: { help: 'Des chiffres s’affichent un par un. Retenez-les, puis tapez-les dans le même ordre. Les suites s’allongent peu à peu. N’écrivez rien.', why: 'Tapez les chiffres dans l’ordre où ils sont apparus.' },
  envers: { help: 'Des chiffres s’affichent un par un. Cette fois, tapez-les en commençant par le dernier. Si vous voyez 4 puis 7, tapez 7 puis 4.', why: 'Commencez par le dernier chiffre vu et remontez jusqu’au premier.' },
  balances: { n: G.BAL_LEVELS, sec: 60, gen: G.balance, help: 'Une même forme a toujours le même poids. Les premières balances sont en équilibre. Choisissez ce qui équilibre la dernière.', why: 'Remplacez les formes de gauche par ce qu’elles valent sur la balance du haut.' },
  code: { help: 'Chaque symbole correspond à un chiffre, indiqué dans la grille du haut. Tapez le chiffre du symbole affiché. Vous avez 90 secondes : allez vite, sans vous tromper. Une erreur retire un point.' },
  vocabulaire: { n: 10, sec: 25, gen: (r, l) => word(r, VOCABULAIRE[l]), help: 'Choisissez le mot dont le sens est le plus proche du mot affiché.', why: '« Content » est le mot le plus proche de « heureux ».' },
  pliages: { n: G.FOL_LEVELS, sec: 60, gen: G.folding, help: 'Une feuille carrée est pliée dans le sens des flèches, puis percée de part en part. Choisissez l’aspect de la feuille une fois dépliée.', why: 'Le trou traverse toutes les épaisseurs. En dépliant, il se répète en miroir de chaque côté du pli.' },
  symboles: { help: 'Regardez les deux symboles de gauche. L’un des deux est-il présent dans la rangée ? Répondez par oui ou non. Vous avez 90 secondes. Une erreur retire un point.' }
};
const ORDER = Object.keys(TESTS), LET = 'ABCDEF';
function word(r, forms) {
  const f = G.pick(r, forms), o = f[f.length - 1].split(' '), opts = G.shuffle(r, o);
  return { w: f.slice(0, -1), opts, ans: opts.indexOf(o[0]) };
}
let S = store.get(), tick = 0, jobs = [], onkey = null;
const save = () => store.set(S);
const later = (f, ms) => jobs.push(setTimeout(f, ms));
const $ = q => app.querySelector(q), $$ = q => [...app.querySelectorAll(q)];
function show(html, cls = '') {
  clearInterval(tick); jobs.forEach(clearTimeout); jobs = []; onkey = null;
  app.className = cls; app.innerHTML = html; scrollTo(0, 0);
  const h = $('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
document.addEventListener('keydown', e => { if (onkey && !e.ctrlKey && !e.metaKey && !e.altKey) onkey(e); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && S.run) { S.away++; save(); } });
function countdown(sec, end) {
  const t0 = Date.now(), bar = $('.time b'), txt = $('.time span');
  const f = () => {
    const left = sec - (Date.now() - t0) / 1000;
    if (left <= 0) { clearInterval(tick); end(); return; }
    bar.style.transform = `scaleX(${left / sec})`; txt.textContent = Math.ceil(left) + ' s';
    bar.parentNode.classList.toggle('low', left <= 10);
  };
  f(); tick = setInterval(f, 200);
}
const TIME = '<div class="time"><i><b></b></i><span></span></div>';
const head = (id, right, time) => `<div class="bar"><p><strong>${TESTS[id][0]}</strong><span>${right}</span></p>${time ? TIME : ''}</div>`;
const tests = () => ORDER.filter(id => S.fr || TESTS[id][1] !== 'ICV');

/* ---------- Accueil du test ---------- */
function home() {
  if (S && S.end) return results();
  const go = S && S.age;
  show(`<h1>${go ? 'Reprendre votre test' : 'Avant de commencer'}</h1>
${go ? `<p>Vous en étiez à l’épreuve ${S.t + 1} sur ${tests().length}. Vos réponses sont conservées sur cet appareil.</p><div class="acts"><button class="btn" id="res">Reprendre le test</button><button class="btn ghost" id="new">Tout recommencer</button></div>` :
    `<ul class="plain"><li>Comptez 30 à 40 minutes, au calme, sans interruption.</li><li>N’utilisez ni papier, ni calculatrice, ni aide.</li><li>Les questions deviennent de plus en plus difficiles. Personne ne réussit tout : c’est normal.</li><li>Une pause est possible entre deux épreuves, pas pendant.</li></ul>
<form id="f" novalidate><label for="age">Votre âge</label><p class="hint" id="ah">Le score est comparé à celui des personnes de votre âge. Le test est prévu de 16 à 90 ans.</p><input id="age" type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-describedby="ah ae"><p class="err" id="ae" role="alert"></p>
<fieldset><legend>Parlez-vous français couramment depuis l’enfance ?</legend><p class="hint">Sinon, les deux épreuves de mots sont retirées et le score devient un QI non verbal.</p><label class="rad"><input type="radio" name="fr" value="1" checked><span>Oui</span></label><label class="rad"><input type="radio" name="fr" value="0"><span>Non</span></label></fieldset>
<button class="btn">Commencer la première épreuve</button></form>`}`, 'page');
  if (go) {
    $('#res').onclick = intro;
    $('#new').onclick = () => { S = { runs: S.runs || 0 }; save(); home(); };
    return;
  }
  $('#f').onsubmit = e => {
    e.preventDefault();
    const v = $('#age').value.trim(), a = +v;
    if (!/^\d+$/.test(v) || a < 16 || a > 90) {
      $('#ae').textContent = /^\d+$/.test(v) && a < 16 ? 'Le barème commence à 16 ans. Avant cet âge, seul un test pour enfants, passé avec un psychologue, a un sens.' : 'Indiquez un âge en chiffres, entre 16 et 90.';
      $('#age').setAttribute('aria-invalid', 'true'); $('#age').focus(); return;
    }
    S = { runs: (S && S.runs) || 0, seed: Math.floor(Math.random() * 2 ** 31), age: a, fr: $('input[name=fr]:checked').value === '1', t: 0, i: 0, miss: 0, raw: {}, log: {}, away: 0 };
    save(); intro();
  };
}

/* ---------- Consigne + exemple ---------- */
function intro() {
  S.run = false; save();
  const id = tests()[S.t], t = T[id], n = tests().length;
  show(`<p class="step">Épreuve ${S.t + 1} sur ${n}</p><h1>${TESTS[id][0]}</h1><p class="lead">${t.help}</p>${t.sec ? `<p class="hint">${t.sec} secondes au maximum par question.</p>` : ''}<div class="acts"><button class="btn" id="ex">Essayer un exemple</button></div>`, 'page');
  $('#ex').onclick = () => practice(id);
}
const ready = (id, msg) => {
  show(`<p class="step">${TESTS[id][0]}</p><h1>À vous</h1><p class="lead">${msg || 'L’exemple est terminé.'} À partir de maintenant, le site ne vous dira plus si vos réponses sont justes.</p><div class="acts"><button class="btn" id="go">Commencer l’épreuve</button><button class="btn ghost" id="again">Revoir la consigne</button></div>`, 'page');
  $('#go').onclick = () => { S.run = true; save(); run(id); };
  $('#again').onclick = intro;
};
const run = id => SPAN[id] ? span(id) : id === 'code' ? code() : id === 'symboles' ? symbols() : item(id);
function practice(id) {
  const t = T[id];
  if (SPAN[id]) return spanTrial(id, [[5, 2, 9], [3, 8]][id === 'endroit' ? 0 : 1], 'Exemple', ok => ok ? ready(id, 'C’est juste.') : note(id, 'Ce n’est pas la bonne suite. ' + t.why));
  if (id === 'code') return code(true);
  if (id === 'symboles') return symbols(true);
  const it = id === 'analogies' ? { w: ['Chaud', 'froid', 'haut'], opts: ['sommet', 'bas', 'grand', 'ciel', 'montagne'], ans: 1 } : id === 'vocabulaire' ? { w: ['Heureux'], opts: ['calme', 'triste', 'content', 'riche', 'jeune'], ans: 2 } : t.gen(G.rng(id.length * 77), 0);
  ask(id, it, 'Exemple', 0, k => k === it.ans ? ready(id, 'C’est juste. ' + t.why) : note(id, `La bonne réponse était ${LET[it.ans]}. ${t.why}`));
}
function note(id, msg) {
  show(`<p class="step">${TESTS[id][0]}</p><h1>Pas tout à fait</h1><p class="lead">${msg}</p><div class="acts"><button class="btn" id="r">Refaire l’exemple</button><button class="btn ghost" id="s">Passer à l’épreuve</button></div>`, 'page');
  $('#r').onclick = () => practice(id); $('#s').onclick = () => ready(id, 'L’exemple est passé.');
}

/* ---------- Questions à choix ---------- */
const stem = {
  matrices: it => `<div class="mat">${it.cells.map(c => `<div>${G.cellSVG(c)}</div>`).join('')}<div class="q">?</div></div>`,
  analogies: it => `<p class="ana"><b>${it.w[0]}</b> est à <b>${it.w[1]}</b><br>ce que <b>${it.w[2]}</b> est à…</p>`,
  vocabulaire: it => `<p class="ana"><b class="big">${it.w[0]}</b></p>`,
  rotations: it => `<div class="fig">${G.cubesSVG(it.stem)}</div>`,
  balances: it => `<div class="bal">${it.scales.map(s => G.scaleSVG(s[0], s[1], it.col)).join('')}<div class="last">${G.scaleSVG(it.q, null, it.col)}</div></div>`,
  pliages: it => `<div class="fol">${it.folds.map((_, i) => G.foldSVG(it.folds.slice(0, i + 1))).join('')}${G.foldSVG(it.folds, it.holes)}</div>`
};
const opt = { matrices: o => G.cellSVG(o), rotations: o => G.cubesSVG(o), pliages: o => G.sheetSVG(o), balances: (o, it) => G.tokensSVG(o, it.col), analogies: o => `<em>${o}</em>`, vocabulaire: o => `<em>${o}</em>` };
function ask(id, it, right, sec, done) {
  let sel = -1, over = false; const t0 = Date.now();
  show(`${head(id, right, sec)}<h2 class="sr">${TESTS[id][0]}, ${right}</h2><div class="stem">${stem[id](it)}</div><div class="opts o-${id}" role="radiogroup" aria-label="Réponses">${it.opts.map((o, i) =>
    `<button type="button" role="radio" aria-checked="false" aria-label="Réponse ${LET[i]}${typeof o === 'string' ? ' : ' + o : ''}">${opt[id](o, it)}<i class="dot">${LET[i]}</i></button>`).join('')}</div>
<div class="foot"><button class="btn ghost" id="idk">Je ne sais pas</button><button class="btn" id="ok" disabled>Valider</button></div>`, 'test');
  const B = $$('.opts button');
  const choose = i => { if (!B[i]) return; sel = i; B.forEach((b, j) => b.setAttribute('aria-checked', j === i)); $('#ok').disabled = false; };
  const end = k => { if (over) return; over = true; clearInterval(tick); done(k, Date.now() - t0); };
  B.forEach((b, i) => b.onclick = () => choose(i));
  $('#ok').onclick = () => { if (sel >= 0) end(sel); };
  $('#idk').onclick = () => end(-1);
  onkey = e => {
    const k = LET.indexOf(e.key.toUpperCase()), n = k >= 0 && e.key.length === 1 ? k : /^[1-6]$/.test(e.key) ? e.key - 1 : -1;
    if (n >= 0) choose(n);
    else if (/^Arrow/.test(e.key)) { e.preventDefault(); const j = sel < 0 ? 0 : (sel + (/Right|Down/.test(e.key) ? 1 : B.length - 1)) % B.length; choose(j); B[j].focus(); }
    else if (e.key === 'Enter' && sel >= 0 && !e.repeat && e.target.id !== 'idk' && !(B.includes(e.target) && e.target !== B[sel])) { e.preventDefault(); end(sel); }
  };
  if (sec) countdown(sec, () => end(sel));
}
function item(id) {
  const t = T[id], it = t.gen(G.rng(S.seed + S.t * 1009 + S.i * 31), S.i);
  ask(id, it, `Question ${S.i + 1} sur ${t.n}`, t.sec, (k, ms) => {
    const ok = k === it.ans; (S.log[id] ||= []).push([ok ? 1 : 0, k, Math.round(ms / 100) / 10]);
    S.i++; S.miss = ok ? 0 : S.miss + 1;
    if (S.i >= t.n || S.miss >= 3) return finish(id, S.log[id].reduce((a, l) => a + l[0], 0));
    save(); awake(() => item(id));
  });
}
// Si l'onglet est masqué au moment de passer à la suite, on attend le retour de la personne.
function awake(next) {
  if (!document.hidden) return next();
  show('<h1>Test en pause</h1><p class="lead">Vous avez quitté la page. La question suivante attend votre retour.</p><div class="acts"><button class="btn" id="c">Continuer</button></div>', 'page');
  $('#c').onclick = next;
}
function finish(id, raw) {
  S.raw[id] = Math.max(0, raw); S.t++; S.i = 0; S.miss = 0; S.run = false;
  if (S.t < tests().length) { save(); return intro(); }
  S.end = Date.now(); S.runs = (S.runs || 0) + 1; save(); results(true);
}

/* ---------- Mémoire des chiffres ---------- */
const pad = extra => `<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}${extra || ''}</div>`;
function spanTrial(id, seq, right, done) {
  show(`${head(id, right)}<h2 class="sr">${TESTS[id][0]}, ${right}</h2><div class="digit" aria-live="assertive">Prêt ?</div>`, 'test');
  const D = $('.digit');
  seq.forEach((d, i) => { later(() => D.innerHTML = `<b>${d}</b>`, 1400 + i * 1000); later(() => D.textContent = '', 2200 + i * 1000); });
  later(() => {
    let v = [], over = false;
    show(`${head(id, right)}<h2 class="ask">${id === 'endroit' ? 'Tapez les chiffres dans le même ordre' : 'Tapez les chiffres en commençant par le dernier'}</h2><div class="slots" aria-live="polite"></div>${pad('<button type="button" id="del">Effacer</button>')}<div class="foot"><button class="btn ghost" id="idk">Je ne sais plus</button><button class="btn" id="ok" disabled>Valider</button></div>`, 'test');
    const draw = () => { $('.slots').innerHTML = seq.map((_, i) => `<i class="${v[i] ? 'on' : ''}">${v[i] || ''}</i>`).join(''); $('#ok').disabled = v.length !== seq.length; };
    const add = n => { if (v.length < seq.length) { v.push(n); draw(); } }, del = () => { v.pop(); draw(); };
    const end = () => { if (over) return; over = true; done(v.join() === (id === 'endroit' ? seq : [...seq].reverse()).join()); };
    $$('.pad [data-n]').forEach(b => b.onclick = () => add(+b.dataset.n));
    $('#del').onclick = del; $('#ok').onclick = end; $('#idk').onclick = () => { v = []; end(); };
    onkey = e => { if (/^[1-9]$/.test(e.key)) add(+e.key); else if (e.key === 'Backspace') { e.preventDefault(); del(); } else if (e.key === 'Enter' && v.length === seq.length && !e.repeat && e.target.id !== 'idk') { e.preventDefault(); end(); } };
    draw();
  }, 1400 + seq.length * 1000);
}
function span(id) {
  const [lo, hi] = SPAN[id], len = lo + (S.i >> 1), max = (hi - lo + 1) * 2, L = S.log[id] ||= [];
  spanTrial(id, G.digits(G.rng(S.seed + S.t * 1009 + S.i * 31), len), `Suite ${S.i + 1}`, ok => {
    L.push([ok ? 1 : 0]); S.i++;
    const two = S.i % 2 === 0 && !L[S.i - 1][0] && !L[S.i - 2][0];
    if (S.i >= max || two) return finish(id, L.reduce((a, l) => a + l[0], 0));
    save(); awake(() => span(id));
  });
}

/* ---------- Code et symboles ---------- */
function code(ex) {
  const r = G.rng(ex ? 4 : S.seed + 7), k = G.codeKey(r), seq = G.codeSeq(r, 600); let p = 0, good = 0, bad = 0;
  show(`${head('code', ex ? 'Exemple' : '90 secondes', !ex)}<h2 class="sr">Code</h2><div class="keys">${k.map((g, i) => `<div>${G.glyph(g)}<b>${i + 1}</b></div>`).join('')}</div><div class="now" aria-live="off"></div><p class="msg" role="status"></p>${pad()}`, 'test fast');
  const draw = () => $('.now').innerHTML = [0, 1, 2, 3].map(j => `<span>${G.glyph(k[seq[p + j]])}</span>`).join('');
  const hit = n => {
    const ok = seq[p] === n - 1;
    if (ex && !ok) { $('.msg').textContent = `Ce symbole correspond au ${seq[p] + 1}.`; return; }
    ok ? good++ : bad++; p++;
    if (ex) { $('.msg').textContent = p < 4 ? 'Juste. Au suivant.' : ''; if (p === 4) return ready('code', 'C’est juste.'); }
    draw();
  };
  $$('.pad button').forEach(b => b.onpointerdown = e => { if (e.button) return; e.preventDefault(); hit(+b.dataset.n); });
  $$('.pad button').forEach(b => b.onclick = e => { if (e.detail === 0) hit(+b.dataset.n); });
  onkey = e => { if (/^[1-9]$/.test(e.key) && !e.repeat) hit(+e.key); };
  draw();
  if (!ex) countdown(90, () => { S.log.code = [[good, bad]]; awake(() => finish('code', good - bad)); });
}
function symbols(ex) {
  const r = G.rng(ex ? 12 : S.seed + 13); let it, p = 0, good = 0, bad = 0;
  show(`${head('symboles', ex ? 'Exemple' : '90 secondes', !ex)}<h2 class="sr">Symboles</h2><div class="sym"></div><p class="msg" role="status"></p><div class="yn"><button type="button" data-y="1">Oui</button><button type="button" data-y="">Non</button></div>`, 'test fast');
  const next = () => { it = G.symbolItem(r); $('.sym').innerHTML = `<div class="tg">${it.targets.map(G.glyph).join('')}</div><div class="row">${it.row.map(G.glyph).join('')}</div>`; };
  const hit = y => {
    const ok = y === it.yes;
    if (ex && !ok) { $('.msg').textContent = it.yes ? 'Regardez bien : l’un des deux symboles est dans la rangée.' : 'Aucun des deux symboles n’est dans la rangée.'; return; }
    ok ? good++ : bad++; p++;
    if (ex) { $('.msg').textContent = 'Juste. Au suivant.'; if (p === 3) return ready('symboles', 'C’est juste.'); }
    next();
  };
  $$('.yn button').forEach(b => { b.onpointerdown = e => { if (e.button) return; e.preventDefault(); hit(!!b.dataset.y); }; b.onclick = e => { if (e.detail === 0) hit(!!b.dataset.y); }; });
  onkey = e => { if (e.repeat) return; if (/^[oO]$|^ArrowLeft$/.test(e.key)) hit(true); if (/^[nN]$|^ArrowRight$/.test(e.key)) hit(false); };
  next();
  if (!ex) countdown(90, () => { S.log.symboles = [[good, bad]]; awake(() => finish('symboles', good - bad)); });
}

/* ---------- Résultats ---------- */
const fmt = v => (v < 1 || v > 99 ? v.toFixed(1) : Math.round(v)).toString().replace('.', ',');
const cap = v => v >= 145 ? '145 ou plus' : v <= 55 ? '55 ou moins' : v;
function curve(iq, h) {
  const X = v => 20 + (v - 55) / 90 * 560, Y = v => 150 - 125 * Math.exp(-(((v - 100) / 15) ** 2) / 2), pts = (a, b) => { let s = ''; for (let v = a; v <= b + .01; v += .5) s += `L${X(v).toFixed(1)} ${Y(v).toFixed(1)}`; return s.slice(1); };
  const a = Math.max(55, iq - h), b = Math.min(145, iq + h);
  return `<svg class="curve" viewBox="0 0 600 185" role="img" aria-label="Courbe de répartition des QI. Votre score : ${cap(iq)}."><path d="M${X(a)} 150L${pts(a, b)}L${X(b)} 150Z" fill="#F6C3D4"/><path d="M${pts(55, 145)}" fill="none" stroke="#16213A" stroke-width="2.5"/><path d="M20 150H580" stroke="#16213A" stroke-width="1.5"/><path d="M${X(iq)} 150V${Math.min(Y(iq), 142) - 6}" stroke="#C21D58" stroke-width="3.5"/>${[55, 70, 85, 100, 115, 130, 145].map(v => `<text x="${X(v)}" y="174" text-anchor="middle">${v}</text>`).join('')}</svg>`;
}
function quality() {
  const out = [], L = S.log, vis = ['matrices', 'balances', 'rotations', 'pliages'].flatMap(k => L[k] || []);
  if (S.away) out.push(`Vous avez quitté la page ${S.away} fois pendant une épreuve.`);
  if (vis.filter(l => !l[0] && l[1] >= 0 && l[2] < 4).length >= 4) out.push('Plusieurs réponses fausses ont été données en moins de 4 secondes.');
  if (vis.filter(l => l[1] < 0).length > vis.length / 2) out.push('Plus de la moitié des questions visuelles sont restées sans réponse.');
  if (['code', 'symboles'].some(k => L[k] && L[k][0][1] > .15 * (L[k][0][0] + L[k][0][1]))) out.push('Les épreuves de vitesse contiennent beaucoup d’erreurs.');
  if (S.runs > 1) out.push(`C’est votre passation n° ${S.runs}. Refaire un test de QI fait gagner quelques points par simple entraînement.`);
  return out;
}
function results(fresh) {
  const R = compute(S.raw, S.age), iq = R.total.iq, h = R.total.half, n = below(iq), ks = Object.keys(R.idx), q = quality();
  const sorted = ks.slice().sort((a, b) => R.idx[b].iq - R.idx[a].iq), hi = sorted[0], lo = sorted[sorted.length - 1], gap = R.idx[hi].iq - R.idx[lo].iq;
  const P = v => (v - 55) / 90 * 100, name = R.verbal ? 'QI total' : 'QI non verbal';
  const word = gap >= 23 ? `L’écart entre vos indices est large (${gap} points). Le profil ci-dessous vous décrit mieux que le chiffre global.` : gap >= 12 ? `Votre point fort est « ${INDICES[hi][0].toLowerCase()} ». Votre score le plus bas est « ${INDICES[lo][0].toLowerCase()} ».` : 'Vos indices sont proches les uns des autres : votre profil est homogène.';
  show(`<section class="res"><div><h1>Votre ${name} estimé</h1><p class="iq">${cap(iq)}</p><p class="lead">Niveau ${level(iq).toLowerCase()}. Votre score réel se situe très probablement ${iq >= 145 ? `au-dessus de ${iq - h}` : iq <= 55 ? `en dessous de ${iq + h}` : `entre ${iq - h} et ${iq + h}`}.</p></div>
<div><p class="cap">Sur 100 personnes de votre âge, votre score dépasse celui de <b>${n}</b>.</p>${bubbles(n)}</div></section>${curve(iq, h)}
<h2>Votre profil</h2><p>${word}</p><div class="prof">${ks.map(k => { const { iq: v, half: e } = R.idx[k], a = Math.max(0, P(v - e)), b = Math.min(100, P(v + e)); return `<div class="pr"><div><strong>${INDICES[k][0]}</strong><small>${INDICES[k][1]}</small></div><div class="track"><i class="mid"></i><i class="ci" style="left:${a}%;width:${b - a}%"></i><i class="pt" style="left:${P(v)}%"></i></div><b>${v >= 145 ? '145+' : v}</b></div>`; }).join('')}</div><p class="hint">Le trait vertical marque la moyenne, 100. La bande montre la marge d’erreur.</p>
<h2>Détail des épreuves</h2><div class="tw"><table><thead><tr><th>Épreuve</th><th>Points</th><th>Note sur 19</th></tr></thead><tbody>${tests().map(id => `<tr><td>${TESTS[id][0]}</td><td>${S.raw[id]}</td><td>${R.std[id]}</td></tr>`).join('')}</tbody></table></div><p class="hint">Une note de 10 correspond à la moyenne. Deux personnes sur trois ont entre 7 et 13.</p>
<h2>Qualité de la passation</h2>${q.length ? `<p>Ces points rendent le score moins fiable :</p><ul class="plain">${q.map(t => `<li>${t}</li>`).join('')}</ul>` : '<p>Rien d’anormal n’a été détecté.</p>'}
<h2>Ce que vaut ce score</h2><p>C’est une estimation. Le barème vient de la recherche publiée et d’une simulation, pas d’un étalonnage sur un échantillon réel. Il ne vaut ni diagnostic ni preuve officielle : seul un psychologue peut établir un QI reconnu.</p>${iq < 85 ? '<p>Un score bas en ligne a souvent une cause banale : fatigue, petit écran, interruption, consigne mal comprise. Il ne dit rien de votre valeur. Si vous rencontrez des difficultés au quotidien, un psychologue peut faire un vrai bilan avec vous.</p>' : ''}<p><a href="methode.html">Voir comment le score est calculé</a></p>
<div class="acts noprint"><button class="btn" id="pr">Imprimer ou enregistrer en PDF</button><button class="btn ghost" id="sh">Partager le score</button><button class="btn ghost" id="re">Refaire le test</button></div><p class="msg" role="status"></p>`, 'page wide' + (fresh ? ' fresh' : ''));
  $('#pr').onclick = () => print();
  $('#sh').onclick = async () => {
    const text = `Mon ${name} estimé sur Centile : ${cap(iq)} (centile ${fmt(centile(iq))}).`, url = new URL('./', location.href).href;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); $('.msg').textContent = 'Score copié. Collez-le où vous voulez.'; }
    } catch (e) { if (e.name !== 'AbortError') $('.msg').textContent = text; }
  };
  let sure = false;
  $('#re').onclick = e => {
    if (!sure) { sure = true; e.target.textContent = 'Effacer ce résultat et recommencer'; return; }
    S = { runs: S.runs }; save(); home();
  };
}
home();
