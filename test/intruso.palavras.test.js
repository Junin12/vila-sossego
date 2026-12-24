// Valida words.js: >=150 palavras por categoria, sem duplicatas (ignora acento/caixa), tamanho razoável.
const W = require('../public/intruso/words.js');
const cats = W.CATEGORIES || W.categories || W;
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
let bad = 0;
for (const [name, list] of Object.entries(cats)) {
  const seen = new Map();
  for (const w of list) {
    const k = norm(w);
    if (seen.has(k)) { console.log(`DUP em ${name}: "${w}" = "${seen.get(k)}"`); bad++; }
    seen.set(k, w);
    if (w.length < 2 || w.length > 28 || /[?!]/.test(w)) { console.log(`SUSPEITA em ${name}: "${w}"`); bad++; }
  }
  if (list.length < 150) { console.log(`POUCAS em ${name}: ${list.length}`); bad++; }
  console.log(name.padEnd(20), list.length);
}
// duplicatas entre categorias
const all = new Map();
for (const [name, list] of Object.entries(cats)) for (const w of list) {
  const k = norm(w); if (all.has(k) && all.get(k) !== name) { console.log(`aviso: "${w}" em ${all.get(k)} e ${name}`); } all.set(k, name);
}
// pares do modo palavra parecida: toda categoria tem os seus, cada par com duas palavras diferentes
const PAIRS = require('../public/intruso/pairs.js');
for (const name of Object.keys(cats)) {
  const ps = PAIRS[name] || [];
  if (ps.length < 15) { console.log(`POUCOS PARES em ${name}: ${ps.length}`); bad++; }
  const seen = new Set();
  for (const pr of ps) {
    const [a, b, extra] = pr.split('|');
    if (!a || !b || extra !== undefined || norm(a) === norm(b) || a.length > 28 || b.length > 28) { console.log(`PAR RUIM em ${name}: "${pr}"`); bad++; }
    if (seen.has(norm(pr))) { console.log(`PAR DUPLICADO em ${name}: "${pr}"`); bad++; }
    seen.add(norm(pr));
  }
}
for (const name of Object.keys(PAIRS)) if (!cats[name]) { console.log(`PARES sem categoria: ${name}`); bad++; }
// pergunta diferente: duas perguntas distintas, sem repetição, com respostas de exemplo que cabem no campo
const Q = require('../public/intruso/perguntas.js');
for (const [lang, lista] of Object.entries(Q)) {
  const vistas = new Set();
  for (const q of lista) {
    if (!/\?$/.test(q.a) || !/\?$/.test(q.b) || norm(q.a) === norm(q.b)) { console.log(`PERGUNTA RUIM (${lang}): ${q.a}`); bad++; }
    if (vistas.has(norm(q.a))) { console.log(`PERGUNTA REPETIDA (${lang}): ${q.a}`); bad++; }
    vistas.add(norm(q.a));
    if (q.r.length < 4 || q.r.some((r) => !r || r.length > 40)) { console.log(`RESPOSTAS RUINS (${lang}): ${q.a}`); bad++; }
  }
}
console.log(bad ? `FALHOU (${bad})` : 'OK');
process.exit(bad ? 1 : 0);
