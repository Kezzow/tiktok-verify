// Barème : notes brutes -> notes standard (moyenne 10, écart-type 3) -> indices et QI (moyenne 100, écart-type 15).
export const TESTS = {
  matrices: ['Matrices', 'IRF'], analogies: ['Analogies', 'ICV'], rotations: ['Rotations 3D', 'IVS'], endroit: ['Chiffres à l’endroit', 'IMT'], envers: ['Chiffres à l’envers', 'IMT'],
  balances: ['Balances', 'IRF'], code: ['Code', 'IVT'], vocabulaire: ['Vocabulaire', 'ICV'], pliages: ['Pliages', 'IVS'], symboles: ['Symboles', 'IVT']
};
export const INDICES = {
  ICV: ['Compréhension verbale', 'Raisonner avec les mots et connaître leur sens'], IVS: ['Visuospatial', 'Manipuler des formes et des volumes en pensée'],
  IRF: ['Raisonnement fluide', 'Trouver des règles face à un problème nouveau'], IMT: ['Mémoire de travail', 'Retenir et transformer des informations sur le moment'],
  IVT: ['Vitesse de traitement', 'Traiter vite et sans erreur des informations simples']
};
const TAB = {
  analogies: [2, 3, 5, 6, 7, 9, 10, 11, 13, 15, 17], vocabulaire: [1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 17], rotations: [3, 5, 6, 7, 9, 10, 11, 12, 13, 15, 17], pliages: [3, 5, 6, 8, 9, 11, 12, 14, 16],
  matrices: [2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18], balances: [2, 4, 6, 7, 8, 10, 11, 12, 14, 15, 17], endroit: [1, 1, 1, 1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16, 18], envers: [1, 1, 2, 3, 5, 6, 7, 9, 10, 12, 13, 14, 16, 17, 19]
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function standard(id, raw) {
  if (id === 'code') return clamp(Math.round(10 + (raw - 52) / 9.5 * 3), 1, 19);
  if (id === 'symboles') return clamp(Math.round(10 + (raw - 28) / 2), 1, 19);
  return TAB[id][clamp(raw, 0, TAB[id].length - 1)];
}
// moyenne, écart-type et fidélité de la somme des notes standard
const COMP = { ICV: [19.89, 4.98, .74], IVS: [20.17, 5.02, .74], IRF: [20.2, 5.03, .78], IMT: [20.23, 5.16, .85], IVT: [20.11, 5.23, .91], QIT: [100.6, 20.15, .94], QINV: [80.71, 16.6, .93] };
// Moyennes par âge à la WAIS-5 (étude transversale, PMC12295516) : ICV, IVS, IRF, IMT, IVT, QIT
const AGES = [[25, 100.9, 102, 101.2, 99.3, 103.5, 101.8], [30, 100.7, 100.7, 99.8, 100.4, 102.2, 100.9], [35, 101, 99.3, 99.3, 99.5, 100.3, 99.9], [45, 100.4, 97, 96.3, 96.8, 97.4, 97.5], [55, 103.7, 96.9, 95, 98.1, 97.2, 98.5],
  [65, 102.9, 90.4, 89, 93.2, 90.9, 92.9], [70, 103.3, 89.1, 89, 95.6, 88.3, 92.7], [75, 100.9, 86.5, 85, 90.8, 86.8, 89.2], [80, 103.5, 84.4, 84.5, 91.5, 80.8, 88.2], [85, 96.3, 80.9, 80.1, 86.7, 77, 82.5], [999, 94.1, 78, 78.1, 83.5, 73.2, 79.3]];
const adj = (age, k) => age < 20 ? 0 : 100 - AGES.find(l => age < l[0])[k + 1];
export function cdf(z) {
  const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - d : d;
}
export const centile = iq => clamp(cdf((iq - 100) / 15) * 100, .1, 99.9);
export const below = iq => clamp(Math.round(centile(iq)), 1, 99);
const half = (rel, k) => Math.round(1.96 * Math.sqrt(225 * (1 - rel) + k * k)); // erreur de mesure + incertitude d'étalonnage
export const LEVELS = [[130, 'Très élevé'], [120, 'Élevé'], [110, 'Moyen supérieur'], [90, 'Moyen'], [80, 'Moyen inférieur'], [70, 'Bas'], [0, 'Très bas']];
export const level = iq => LEVELS.find(l => iq >= l[0])[1];
export function compute(raws, age) {
  const std = {}, idx = {};
  for (const id in raws) std[id] = standard(id, raws[id]);
  const verbal = 'analogies' in raws, codes = Object.keys(INDICES).filter(k => verbal || k !== 'ICV');
  const of = (k, s, a) => { const [m, sd, rel] = COMP[k]; return { iq: clamp(Math.round(100 + 15 * (s - m) / sd + a), 55, 145), half: half(rel, 5) }; };
  const all = Object.keys(INDICES);
  codes.forEach(k => idx[k] = of(k, Object.keys(std).filter(t => TESTS[t][1] === k).reduce((s, t) => s + std[t], 0), adj(age, all.indexOf(k))));
  const tot = Object.values(std).reduce((a, b) => a + b, 0);
  const total = of(verbal ? 'QIT' : 'QINV', tot, verbal ? adj(age, 5) : 1.1 * [1, 2, 3, 4].reduce((s, k) => s + adj(age, k), 0) / 4);
  return { std, idx, total, verbal };
}
export const bubbles = n => `<div class="bub" role="img" aria-label="${n} bulles noircies sur 100">${Array.from({ length: 100 }, (_, i) => `<i${i < n ? ' class="on"' : ''} style="--i:${i}"></i>`).join('')}</div>`;
