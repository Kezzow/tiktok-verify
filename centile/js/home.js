import { matrix, rng, cellSVG } from './gen.js';
import { bubbles, below } from './score.js';
const it = matrix(rng(Math.floor(Math.random() * 1e9)), 5), demo = document.getElementById('demo'), msg = document.getElementById('dm');
demo.innerHTML = `<div class="mat">${it.cells.map(c => `<div>${cellSVG(c)}</div>`).join('')}<div class="q">?</div></div><div class="opts o-matrices" role="radiogroup" aria-label="Réponses">${it.opts.map((o, i) => `<button type="button" role="radio" aria-checked="false" aria-label="Réponse ${'ABCDEF'[i]}">${cellSVG(o)}<i class="dot">${'ABCDEF'[i]}</i></button>`).join('')}</div>`;
const B = [...demo.querySelectorAll('button')];
B.forEach((b, i) => b.onclick = () => {
  B.forEach((x, j) => x.setAttribute('aria-checked', j === i));
  msg.textContent = i === it.ans ? 'Juste. Pendant le test, on ne vous le dira pas.' : 'Non. Regardez la forme et la couleur séparément.';
});
const iq = document.getElementById('iq');
iq.oninput = () => {
  const n = below(+iq.value);
  document.getElementById('out').innerHTML = `Un QI de <b>${iq.value}</b> dépasse <b>${n}</b> personne${n > 1 ? 's' : ''} sur 100.`;
  document.getElementById('bub').innerHTML = bubbles(n);
};
iq.oninput();
