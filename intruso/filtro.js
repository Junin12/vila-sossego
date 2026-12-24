'use strict';
// Filtro de palavrões e ofensas pesadas (o jogo é 13+ e as salas aceitam quem tiver o código).
// Compara palavra inteira, sem acento e com as trocas comuns (p0rr4, caraaalho), para não censurar palavra inocente
// que contém outra ("computador", "disputa"). Ficam de fora as que também são bicho, comida ou objeto do jogo.
const FEIAS = new Set(`
caralho porra buceta boceta puta puto putaria foder fodase foda fodido arrombado arrombada cuzao cuzuda viado viadinho bicha sapatao
vadia vagabunda piroca punheta punheteiro boquete xoxota xereca estuprador estupro crioulo retardado retardada mongoloide fdp vsf vtnc pqp
fuck fucking fucker motherfucker shit bitch cunt whore slut faggot fag nigger nigga retard rapist
mierda pendejo pendeja maricon verga polla follar gilipollas hijueputa hdp
`.trim().split(/\s+/).map((w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')));

const TROCAS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const reta = (p) => p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[013457@$]/g, (c) => TROCAS[c]);
const encurta = (p) => p.replace(/(.)\1+/g, '$1');   // caraaalho → caralho
const CURTAS = new Set([...FEIAS].map(encurta));
const feia = (p) => {
  if (/^\d+$/.test(p)) return false;
  const r = reta(p);
  return FEIAS.has(r) || (/(.)\1\1/.test(r) && CURTAS.has(encurta(r)));
};
const PALAVRA = /[\p{L}\p{M}\d@$]+/gu;

const temFeia = (texto) => (String(texto).match(PALAVRA) || []).some(feia);
const mascarar = (texto) => String(texto).replace(PALAVRA, (p) => (feia(p) ? '*'.repeat(Math.min(p.length, 6)) : p));
module.exports = { temFeia, mascarar };
