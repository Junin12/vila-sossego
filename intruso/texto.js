'use strict';
// Comparação de palavras do Intruso: ignora acento, maiúscula, hífen e pontuação, aceita plural
// e 1 letra de diferença (erro de digitação). Usada no palpite do intruso e para barrar dica que entrega a palavra.

const base = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

// plural simples do português (e do espanhol/inglês no "s" final): pastéis → pastel, limões → limao, jardins → jardim
function singular(w) {
  if (w.length <= 3) return w;
  if (/oes$|aes$/.test(w)) return w.slice(0, -3) + 'ao';
  if (/eis$/.test(w)) return w.slice(0, -3) + 'el';
  if (/ais$/.test(w)) return w.slice(0, -3) + 'al';
  if (/ois$/.test(w)) return w.slice(0, -3) + 'ol';
  if (/ns$/.test(w)) return w.slice(0, -2) + 'm';
  if (/[rz]es$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
  return w;
}
const forma = (s) => base(s).split(' ').filter(Boolean).map(singular).join('');

function distancia(a, b, max) {   // Levenshtein com corte (para cedo quando passa de max)
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let menor = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < menor) menor = cur[j];
    }
    if (menor > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// Palpite do intruso: "cachorro quente" = "Cachorro-quente"; "abacaxe" = "Abacaxi"; "pastéis" = "Pastel".
// `outras`: palavras da categoria. Um chute que é outra palavra de verdade (Cabra para Cobra) não vale como erro de digitação.
function mesmaPalavra(palpite, palavra, outras) {
  const a = forma(palpite), b = forma(palavra);
  if (!a || !b) return false;
  if (a === b) return true;
  if (b.length < 6 || distancia(a, b, 1) > 1) return false;   // palavra curta: um erro já vira outra palavra (Pente, Dente)
  return !(outras || []).some((w) => forma(w) === a);
}

// Dica que entrega a palavra: igual (com as folgas acima) ou contendo a palavra inteira ("pastelaria" para Pastel).
function entrega(dica, palavra, outras) {
  if (!palavra) return false;
  const a = forma(dica), b = forma(palavra);
  if (!a || !b) return false;
  if (mesmaPalavra(dica, palavra, outras)) return true;
  return b.length >= 5 && a.includes(b);
}

module.exports = { mesmaPalavra, entrega, forma };
