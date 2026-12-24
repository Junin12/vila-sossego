'use strict';
// Intruso dentro da Vila Sossego: regras e salas do jogo (HTTP + SSE), montado pelo server.js em /intruso/api/...
// Veio do repositório Junin12/Intruso, que agora guarda só o app Android e a loja. Estado em memória.

const crypto = require('crypto');
const { GameError } = require('../salas');
const WORDS = require('../public/intruso/words');
const PAIRS = require('../public/intruso/pairs');
// Outros idiomas: o mesmo formato, categorias próprias (sem as muito brasileiras)
const WORDS_LANG = { pt: WORDS, en: require('../public/intruso/words-en'), es: require('../public/intruso/words-es') };
const PAIRS_LANG = { pt: PAIRS, en: require('../public/intruso/pairs-en'), es: require('../public/intruso/pairs-es') };
const PRENDAS = require('../public/comum/prendas');
const PERGUNTAS = require('../public/intruso/perguntas');
const { mesmaPalavra, entrega, forma } = require('./texto');
const DICAS_BOTS = require('./dicas-bots');
const { temFeia, mascarar } = require('./filtro');
const CLUE_LAPS = 2;       // quantas dicas cada jogador dá por rodada
const SEC = Number(process.env.SEC_MS) || 1000;           // 1 "segundo" do jogo em ms (testes usam valor menor)
const GUESS_SECS = 20;
const TWO_IMPOSTORS_FROM = 7;
const OPTIONS = { total: [3, 5, 10, 20], clueSecs: [0, 10, 15, 20, 30, 45, 60], voteSecs: [0, 30, 45, 60, 90, 120],   // 0 = sem limite
  mode: [0, 1, 2], accomplice: [0, 1],   // mode 1 = palavra parecida, 2 = pergunta diferente; accomplice 1 = cúmplice ligado
  familia: [0, 1], draw: [0, 1], teams: [0, 1],   // Modo Família; dica desenhada; dois times
  branco: [0, 1],   // Sem-Palavra: com palavra parecida, mais um intruso que não recebe palavra nenhuma (a partir de BRANCO_FROM)
  elim: [0, 1],     // eliminação: o mais votado sai e a rodada continua até pegarem os intrusos (ou eles dominarem)
  nenhum: [0, 1],   // às vezes ninguém é o intruso (1 em 5 rodadas); dá para votar "ninguém"
  lista: [0, 1],    // mostra a todos uma lista de palavras possíveis (a certa está no meio)
  lang: ['pt', 'en', 'es'] };   // idioma das palavras e perguntas
const LOBBY_ONLY = ['total', 'mode', 'accomplice', 'familia', 'draw', 'teams', 'branco', 'elim', 'nenhum', 'lista', 'lang'];
const BRANCO_FROM = 5;
const SEM_DICA = new Set(['—', '⏰', '⏭']);   // vez pulada: offline, tempo esgotado, anfitrião passou
const NINGUEM = 'ninguem';      // voto em "ninguém é o intruso"
const MAX_VOLTAS = 4;           // eliminação: no máximo 4 votações por rodada
const POSSIVEIS = 12;           // tamanho da lista de palavras possíveis
// Modo Família: categorias que ficam de fora (bebidas e memes de internet)
const FORA_FAMILIA = new Set(['Bebidas', 'Internet e memes']);
const TEAMS_FROM = 4;
const DRAW_MAX = 2500;   // tamanho do rabisco (pontos 0..99, traços separados por |)
const BOT_NAMES = ['Zé Bot', 'Dona Bitinha', 'Robertão', 'Lurdinha', 'Tião', 'Cida', 'Nestor', 'Jurema', 'Valdisney', 'Creusa'];
const FOTO_MAX = 12000;
// pacotes que vêm com o Passe da Noite / Vila Completa (ver salas.js: premium da sala)
const PREMIUM_CATS = new Set(['Brinquedos e brincadeiras', 'Coisas de vó']);
const PREMIUM_MAX_MS = 48 * 60 * 60 * 1000;
const PRESENTE_MS = 3 * 60 * 60 * 1000;
let festa = null;   // Noite de Festa (festa.js), ligado pelo server.js
let nuvem = null;   // A Turma (nuvem.js): partidas contam no hall da fama
const validPp = (v) => (typeof v === 'string' && /^[a-z0-9]{8}$/.test(v) ? v : null);
const ACCOMPLICE_FROM = 6;
const CUSTOM = 'Personalizada';
const MISTURA = 'Mistura';   // várias categorias escolhidas pelo anfitrião
const CUSTOM_MIN = 6;
const CUSTOM_MAX = 60;
const EMOJIS = ['🤔', '😂', '😱', '🔥', '👀', '👍'];
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 10;
const MAX_ROOMS = 500;
const CUTUCAR_MS = 8000;
const EXTRA_SECS = 30, MAX_EXTRAS = 3;
const CHAT_MAX = 5, CHAT_JANELA_MS = 8000;
const MAX_TVS = 4;
const LOBBY_GRACE_MS = 20000;
const QUEDA_MS = Number(process.env.QUEDA_MS) || 12000;   // quem caiu (trocou de app, sinal ruim) segura a vez e a coroa por este tempo
const INTRO_MS = Number(process.env.INTRO_MS) || 6000;   // tempo do placar no início de cada rodada
const AVATAR_BASE = 12;                                   // livres para todos
const AVATAR_TOTAL = 20;                                  // 8 exclusivos desbloqueados jogando (deve bater com public/avatars.js)
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVXZ';

const rooms = new Map();

// ---------- utilidades ----------
const newId = () => crypto.randomBytes(8).toString('hex');
const pick = (arr) => arr[crypto.randomInt(arr.length)];
// tira caracteres invisíveis e de controle (nome "vazio", texto invertido) e corta sem partir emoji no meio
// (o U+200D fica: é ele que monta emojis como 👩‍🚀)
const clean = (s, max) => {
  const t = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\s]+/g, ' ')
    .replace(/[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\u3164\ufeff\uffa0]/g, '').trim();
  const c = t.slice(0, max);
  return (/[\ud800-\udbff]$/.test(c) ? c.slice(0, -1) : c).trim().replace(/^\u200d+|\u200d+$/g, '');
};
const norm = (s) => clean(s, 60).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function newCode() {
  for (let tries = 0; tries < 50; tries++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}

const fail = (msg) => { throw new GameError(msg); };

// ---------- modelo ----------
// Personagem escolhido se estiver livre; senão um dos livres do conjunto básico (MAX_PLAYERS < AVATAR_BASE, sempre sobra um).
function pickAvatar(room, wanted) {
  const taken = new Set(room ? room.players.map((p) => p.avatar) : []);
  if (Number.isInteger(wanted) && wanted >= 0 && wanted < AVATAR_TOTAL && !taken.has(wanted)) return wanted;
  return pick([...Array(AVATAR_BASE).keys()].filter((i) => !taken.has(i)));
}

function blankStats() { return { impWins: 0, votesGot: 0, rightVotes: 0, wrongVotes: 0, clueMs: 0, clues: 0 }; }

function makePlayer(name, avatar) {
  return { id: newId(), name, avatar, score: 0, res: null, timer: null, waiting: false, stats: blankStats(), lastReact: 0 };
}

function makeRoom(host) {
  return {
    code: newCode(), hostId: host.id, players: [host], phase: 'lobby', category: 'Todas', mistura: [],
    settings: { total: 5, clueSecs: 30, voteSecs: 60, mode: 0, accomplice: 0, familia: 0, draw: 0, teams: 0, branco: 0, elim: 0, nenhum: 0, lista: 0, lang: 'pt' },
    matchRound: 0, customWords: [], kind: 'palavra', brancoId: null, out: [], lastOut: null, voltas: 0, laps: CLUE_LAPS, lapBase: 0, possible: null, botFalou: {},
    tvs: new Set(), festa: null, prenda: null, next: null, coroaDe: null, pausa: null, historia: [], botTimers: [], botKey: '', premium: 0, presenteDe: null,
    usedWords: new Set(), wordCategory: null, word: null, altWord: null, impostorIds: [], accompliceId: null, roster: [], order: [], turn: 0,
    clues: [], votes: {}, guesses: {}, chat: [], reactions: [], reactSeq: 0, result: null, awards: null,
    deadline: 0, timer: null, armKey: '', turnStart: 0, criadaEm: Date.now(), vistaEm: 0,
  };
}

const findPlayer = (room, pid) => room.players.find((p) => p.id === pid);
const connected = (room) => room.players.filter((p) => p.res);   // humanos conectados
const caindo = (p) => !!p.caiu && Date.now() - p.caiu < QUEDA_MS;   // caiu agora há pouco: pode voltar
const ativo = (p) => !!p && (p.bot || !!p.res || caindo(p));      // joga agora (bot sempre)
const rosterOnline = (room) => room.roster.filter((id) => ativo(findPlayer(room, id)));
const banco = (room) => WORDS_LANG[room.settings.lang] || WORDS;
const pares = (room) => PAIRS_LANG[room.settings.lang] || PAIRS;
const categorias = (room) => Object.keys(banco(room)).filter((c) => (!room.settings.familia || !FORA_FAMILIA.has(c)) && (room.premium > Date.now() || !PREMIUM_CATS.has(c)));
const vivos = (room) => room.roster.filter((id) => !room.out.includes(id));
const faltamVotar = (room) => rosterOnline(room).filter((id) => !room.out.includes(id) && !room.votes[id]).map((id) => findPlayer(room, id));
const dicasBots = (room) => DICAS_BOTS.por(room.settings.lang);
const pergunta = (room) => room.kind === 'pergunta';
const misturaValida = (room) => room.mistura.filter((c) => categorias(room).includes(c));   // o Modo Família ou o fim do passe podem tirar alguma
// "Todas" com bots na sala: sorteia entre as categorias que os bots conhecem (as dicas deles fazem sentido)
function catsDaRodada(room) {
  const todas = categorias(room);
  if (!room.players.some((p) => p.bot)) return todas;
  const conhecidas = todas.filter((c) => dicasBots(room).categorias.includes(c));
  return conhecidas.length ? conhecidas : todas;
}

// O que cada jogador pode ver. Impostores nunca recebem a palavra antes do resultado (nem quem está só assistindo).
function view(room, pid) {
  const playing = room.phase !== 'lobby' && room.phase !== 'final';
  const reveal = room.phase === 'result';
  const me = findPlayer(room, pid);
  const isImp = playing && room.impostorIds.includes(pid);
  const isAcc = playing && room.accompliceId === pid;
  const spectator = playing && (!me || me.waiting);   // sem `me` = telão
  // palavra parecida: até ser descoberto, o intruso se vê como tripulante (só que com a outra palavra)
  const disguised = isImp && !!room.altWord && pid !== room.brancoId && room.phase !== 'guess' && !reveal;
  const v = {
    code: room.code, you: pid, hostId: room.hostId, phase: room.phase,
    categories: ['Todas', ...categorias(room), CUSTOM], category: room.category, mistura: room.mistura, tv: room.tvs.size > 0, teamsFrom: TEAMS_FROM,
    festa: festa && room.festa ? festa.resumo(festa.get(room.festa)) : null, prenda: room.prenda, next: room.next,
    premium: room.premium > Date.now() ? room.premium : 0, presenteDe: room.premium > Date.now() ? room.presenteDe : null, premiumCats: [...PREMIUM_CATS].filter((c) => banco(room)[c]),
    minPlayers: MIN_PLAYERS, laps: CLUE_LAPS, settings: room.settings, options: OPTIONS, emojis: EMOJIS,
    matchRound: room.matchRound, twoFrom: TWO_IMPOSTORS_FROM, accompliceFrom: ACCOMPLICE_FROM,
    customCount: room.customWords.length, customMin: CUSTOM_MIN,
    players: room.players.map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, score: p.score, online: ativo(p), waiting: p.waiting, impWins: p.stats.impWins,
      bot: !!p.bot, team: p.team == null ? null : p.team,
    })),
  };
  v.pausada = !!room.pausa;
  v.leftMs = room.deadline ? Math.max(0, room.deadline - Date.now()) : 0;
  if (room.phase === 'lobby' && pid === room.hostId) v.customWords = room.customWords;   // só o anfitrião vê a lista
  if (room.phase === 'final') { v.awards = room.awards; v.chat = room.chat; v.reactions = room.reactions; v.historia = room.historia; return v; }
  if (!playing) return v;
  v.role = spectator ? 'spectator' : disguised ? 'crew' : isImp ? 'impostor' : isAcc ? 'accomplice' : 'crew';
  // "pode não ter intruso": ninguém sabe se a rodada tem 0 ou 1 (o número só aparece no resultado)
  v.maybeNone = !!room.settings.nenhum && !room.settings.elim;
  v.impostorCount = v.maybeNone && !reveal ? Math.max(1, room.impostorIds.length) : room.impostorIds.length;
  v.similar = !!room.altWord && !pergunta(room);
  v.pergunta = pergunta(room);
  v.branco = isImp && pid === room.brancoId && !reveal;   // Sem-Palavra (só ele sabe)
  v.hasBranco = !!room.brancoId;
  v.out = room.out;
  v.lastOut = room.lastOut;
  v.voltas = room.voltas;
  v.possible = room.possible;
  v.hasAccomplice = !!room.accompliceId;
  v.wordCategory = room.wordCategory;
  v.word = reveal ? room.word : disguised ? room.altWord : (isImp || spectator) ? null : room.word;
  if (isImp && !reveal && !disguised) v.partnerIds = room.altWord ? [] : room.impostorIds.filter((id) => id !== pid);
  if (isAcc && !reveal) v.knownImpostors = room.impostorIds;
  v.order = room.order;
  v.turn = room.turn;
  v.laps = room.laps;
  v.totalTurns = room.order.length * room.laps;
  v.clues = room.clues;
  v.chat = room.chat;
  v.reactions = room.reactions;
  v.voted = Object.keys(room.votes);        // quem já votou (sem revelar em quem)
  v.myVote = room.votes[pid] || null;
  if (room.phase === 'guess') { v.accusedIds = room.impostorIds; v.guessed = Object.keys(room.guesses); }
  if (reveal) { v.impostorIds = room.impostorIds; v.accompliceId = room.accompliceId; v.altWord = room.altWord; v.brancoId = room.brancoId; v.result = room.result; }
  return v;
}

function push(player, data) {
  if (player.res) player.res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcast(room) {
  for (const p of room.players) push(p, view(room, p.id));
  if (room.tvs.size) {   // telão: só o que é público
    const data = `data: ${JSON.stringify(view(room, null))}\n\n`;
    for (const res of room.tvs) res.write(data);
  }
}

// ---------- regras ----------
// Sorteia sem repetir na sala; quando a lista esgota, recomeça só ela.
function pickFresh(room, key, list) {
  let free = list.filter((x) => !room.usedWords.has(key + '|' + x));
  if (!free.length) {
    for (const x of list) room.usedWords.delete(key + '|' + x);
    free = list;
  }
  const x = pick(free);
  room.usedWords.add(key + '|' + x);
  return x;
}

// No modo palavra parecida volta também a palavra do intruso (alt).
function pickWord(room) {
  if (room.settings.mode === 2) {   // pergunta diferente: a turma responde `a`, o intruso responde `b`
    const lista = PERGUNTAS[room.settings.lang] || PERGUNTAS.pt;
    const i = Number(pickFresh(room, 'pergunta:' + room.settings.lang, lista.map((_, n) => String(n))));
    return { cat: null, word: lista[i].a, alt: lista[i].b, respostas: lista[i].r };
  }
  const similar = room.settings.mode === 1;
  const WORDS = banco(room), PAIRS = pares(room);
  if (room.category === CUSTOM) {
    const list = room.customWords;
    const word = pickFresh(room, CUSTOM, list);
    return { cat: CUSTOM, word, alt: similar ? pick(list.filter((w) => w !== word)) : null };
  }
  const cat = room.category === 'Todas' ? pick(catsDaRodada(room)) : room.category === MISTURA ? pick(misturaValida(room).length ? misturaValida(room) : catsDaRodada(room)) : room.category;
  if (!similar) return { cat, word: pickFresh(room, cat, WORDS[cat]), alt: null };
  const pair = pickFresh(room, 'par:' + cat, PAIRS[cat]).split('|');
  const flip = crypto.randomInt(2);
  return { cat, word: pair[flip], alt: pair[1 - flip] };
}

// Sorteio justo: quem foi intruso agora há pouco tem menos chance de ser de novo, e quem está há muito tempo sem ser tem mais.
// Continua sendo sorteio: ninguém fica impossível, para a mesa não deduzir por eliminação.
const pesoIntruso = (p, n) => (p.seguidas >= 2 ? 0.15 : p.seguidas === 1 ? 0.5 : (p.semSer || 0) >= n ? 1.8 : 1);
function sortearPapeis(room) {
  const urna = room.roster.map((id) => ({ id, peso: pesoIntruso(findPlayer(room, id), room.roster.length) }));
  const saida = [];
  while (urna.length) {
    let r = crypto.randomInt(1e6) / 1e6 * urna.reduce((t, x) => t + x.peso, 0);
    let i = urna.findIndex((x) => (r -= x.peso) < 0);
    if (i < 0) i = urna.length - 1;
    saida.push(urna.splice(i, 1)[0].id);
  }
  return saida;
}
function anotarPapeis(room) {
  for (const id of room.roster) {
    const p = findPlayer(room, id);
    if (room.impostorIds.includes(id)) { p.seguidas = (p.seguidas || 0) + 1; p.semSer = 0; } else { p.seguidas = 0; p.semSer = (p.semSer || 0) + 1; }
  }
}

function startRound(room) {
  room.players = room.players.filter((p) => !p.saiu && (ativo(p) || !p.waiting));
  for (const p of room.players) p.waiting = false;
  room.roster = room.players.map((p) => p.id);
  const s = room.settings;
  room.kind = s.mode === 2 ? 'pergunta' : 'palavra';
  const { cat, word, alt, respostas } = pickWord(room);
  room.wordCategory = cat;
  room.word = word;
  room.altWord = alt;
  room.respostas = respostas || null;
  let k = room.roster.length >= TWO_IMPOSTORS_FROM ? 2 : 1;
  const branco = !!s.branco && s.mode === 1 && room.roster.length >= BRANCO_FROM;
  if (branco) k = 2;   // um com a palavra parecida + o Sem-Palavra
  const nenhum = !!s.nenhum && !s.elim && crypto.randomInt(5) === 0;
  if (nenhum) k = 0;
  const drawn = sortearPapeis(room);
  room.impostorIds = drawn.slice(0, k);
  room.brancoId = branco && !nenhum ? room.impostorIds[1] : null;
  room.accompliceId = k && s.accomplice && room.roster.length >= ACCOMPLICE_FROM ? drawn[k] : null;
  anotarPapeis(room);
  room.order = shuffle(room.roster);
  room.turn = 0;
  room.out = [];
  room.lastOut = null;
  room.voltas = 0;
  room.lapBase = 0;
  room.laps = pergunta(room) ? 1 : CLUE_LAPS;   // na pergunta cada um responde uma vez
  room.botFalou = {};
  room.possible = s.lista && !pergunta(room) ? possiveis(room) : null;
  room.clues = [];
  room.votes = {};
  room.guesses = {};
  room.acertos = [];
  room.chat = [];
  room.reactions = [];
  room.result = null;
  room.matchRound++;
  room.phase = 'intro';          // todos veem o placar antes das dicas
}

// Lista de palavras possíveis: a certa (e a do intruso, no modo parecida) no meio de outras da categoria.
function possiveis(room) {
  const lista = listaDaRodada(room).filter((w) => norm(w) !== norm(room.word) && norm(w) !== norm(room.altWord || ''));
  return shuffle([room.word, ...(room.altWord ? [room.altWord] : []), ...shuffle(lista).slice(0, POSSIVEIS - (room.altWord ? 2 : 1))]);
}

function finish(room, reason, guess) {
  if (!room.impostorIds.length) {   // rodada sem intruso: quem votou "ninguém" acertou
    const delta = {};
    for (const id of room.roster) {
      delta[id] = room.votes[id] === NINGUEM ? 2 : 0;
      const p = findPlayer(room, id);
      if (p) { p.score += delta[id]; if (delta[id]) p.stats.rightVotes++; else if (room.votes[id]) p.stats.wrongVotes++; }
    }
    for (const t of Object.values(room.votes)) { const tp = findPlayer(room, t); if (tp) tp.stats.votesGot++; }
    room.result = { impostorWins: false, reason, guesses: {}, votes: { ...room.votes }, delta, accompliceId: null, out: room.out, last: room.matchRound >= room.settings.total };
    room.phase = 'result';
    guardarRodada(room);
    return;
  }
  const impostorWins = reason !== 'caught';
  const delta = {};
  for (const id of room.roster) {
    const isImp = room.impostorIds.includes(id), isAcc = id === room.accompliceId;
    delta[id] = impostorWins ? (isImp || isAcc ? 2 : 0) : (isImp || isAcc ? 0 : 1);   // o cúmplice vence junto com o intruso
    // intruso escapou da votação: quem votou num intruso de verdade ainda leva +1
    if (reason === 'escaped' && !isImp && !isAcc && room.impostorIds.includes(room.votes[id])) delta[id] = 1;
    const p = findPlayer(room, id);
    if (p) { p.score += delta[id]; if (impostorWins && isImp) p.stats.impWins++; }
  }
  for (const [voter, target] of Object.entries(room.votes)) {
    const t = findPlayer(room, target);
    if (t) t.stats.votesGot++;
    const vp = findPlayer(room, voter);
    if (vp && room.impostorIds.includes(target)) vp.stats.rightVotes++;
    else if (vp && !room.impostorIds.includes(voter) && voter !== room.accompliceId) vp.stats.wrongVotes++;   // o cúmplice erra de propósito
  }
  room.result = { impostorWins, reason, guesses: { ...room.guesses }, acertos: reason === 'guessed' ? room.acertos || [] : [], votes: { ...room.votes }, delta, accompliceId: room.accompliceId, out: room.out, last: room.matchRound >= room.settings.total };
  room.phase = 'result';
  guardarRodada(room);
}

// resumo da partida (placar final): nomes copiados, porque alguém pode ter saído
function guardarRodada(room) {
  room.historia.push({ n: room.matchRound, palavra: room.word, intruso: room.impostorIds.length ? room.altWord : null, pergunta: pergunta(room),
    intrusos: room.impostorIds.map((id) => { const p = findPlayer(room, id); return p ? p.name : '?'; }), fim: room.result.reason, venceu: room.result.impostorWins });
}

function tally(room) {
  const k = room.impostorIds.length;
  const counts = {};
  for (const target of Object.values(room.votes)) counts[target] = (counts[target] || 0) + 1;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const unico = ranked.length > 0 && (ranked.length === 1 || ranked[1][1] < ranked[0][1]);   // um mais votado, sem empate
  if (!k) { finish(room, unico && ranked[0][0] === NINGUEM ? 'none' : 'paranoia'); return; }
  if (room.settings.elim) { eliminar(room, unico ? ranked[0][0] : null); return; }
  // Só vale se os k mais votados forem inequívocos (sem empate na fronteira) e forem exatamente os impostores.
  const clear = ranked.length >= k && ranked[k - 1][1] > 0 && (ranked.length === k || ranked[k][1] < ranked[k - 1][1]);
  const top = ranked.slice(0, k).map((r) => r[0]);
  if (clear && top.every((id) => room.impostorIds.includes(id))) pegos(room);
  else finish(room, 'escaped');
}

// Intrusos descobertos: na palavra eles ainda chutam a palavra; na pergunta não há o que chutar.
function pegos(room) {
  if (pergunta(room)) finish(room, 'caught');
  else room.phase = 'guess';
}

// Eliminação: o mais votado sai (sem empate). Pegou todos os intrusos → palpite; sobrou intruso demais → eles vencem;
// senão, mais uma volta de dicas só com quem ficou.
function eliminar(room, alvo) {
  room.voltas++;
  if (alvo && alvo !== NINGUEM) { room.out.push(alvo); room.lastOut = { id: alvo, imp: room.impostorIds.includes(alvo), branco: alvo === room.brancoId, n: room.voltas }; }
  else room.lastOut = { id: null, n: room.voltas };
  const imps = room.impostorIds.filter((id) => !room.out.includes(id));
  const turma = vivos(room).filter((id) => !room.impostorIds.includes(id));
  if (!imps.length) { pegos(room); return; }
  if (turma.length <= imps.length || room.voltas >= MAX_VOLTAS) { finish(room, 'escaped'); return; }
  room.lapBase = Math.max(0, ...room.clues.map((c) => c.round || 0));
  room.order = shuffle(vivos(room));
  room.turn = 0;
  room.laps = 1;
  room.votes = {};
  room.phase = 'clues';
}

function buildAwards(room) {
  const best = (fn, lowest) => {
    let top = null;
    for (const p of room.players) {
      const val = fn(p);
      if (val == null || val <= 0) continue;
      if (!top || (lowest ? val < top.value : val > top.value)) top = { pid: p.id, value: val };
    }
    return top;
  };
  return {
    bluffer: best((p) => p.stats.impWins),                                                      // vitórias como intruso
    suspect: best((p) => p.stats.votesGot),                                                     // votos recebidos
    detective: best((p) => p.stats.rightVotes),                                                 // votos certos no intruso
    fastest: best((p) => (p.stats.clues >= 2 ? Math.round(p.stats.clueMs / p.stats.clues) : null), true),   // ms por dica
    lost: best((p) => p.stats.wrongVotes),                                                      // votou no inocente
  };
}

// Avança fases automaticamente (pula jogadores offline, fecha votação, etc.).
function advance(room) {
  const total = room.order.length * room.laps;
  if (room.phase === 'clues') {
    while (room.turn < total && !ativo(findPlayer(room, room.order[room.turn % room.order.length]))) {
      room.clues.push({ pid: room.order[room.turn % room.order.length], text: '—', round: volta(room) });
      room.turn++;
    }
    if (room.turn >= total) room.phase = 'vote';
  }
  if (room.phase === 'vote') {
    const online = rosterOnline(room).filter((id) => !room.out.includes(id));
    if (!online.length || online.every((id) => room.votes[id])) tally(room);
  }
  if (room.phase === 'guess') {
    const pending = room.impostorIds.filter((id) => rosterOnline(room).includes(id) && !(id in room.guesses));
    if (!pending.length) finish(room, 'caught');
  }
}

// Marca o prazo da fase atual. Só recalcula quando a fase/vez muda.
function arm(room) {
  const key = `${room.matchRound}|${room.voltas}|${room.phase}|${room.turn}`;
  if (key === room.armKey) return;
  room.armKey = key;
  clearTimeout(room.timer);
  room.deadline = 0;
  room.turnStart = Date.now();
  let ms = 0;
  if (room.phase === 'intro') ms = INTRO_MS;
  else if (room.phase === 'clues') ms = room.settings.clueSecs * SEC;
  else if (room.phase === 'vote') ms = room.settings.voteSecs * SEC;
  else if (room.phase === 'guess') ms = GUESS_SECS * SEC;
  if (ms) marcar(room, ms);
}

function marcar(room, ms) {
  clearTimeout(room.timer);
  const dl = Date.now() + ms;
  room.deadline = dl;
  room.timer = setTimeout(() => {
    if (rooms.get(room.code) !== room || room.deadline !== dl) return;
    timeout(room);
    settle(room);
    broadcast(room);
  }, ms);
}

function timeout(room) {
  if (room.phase === 'intro') room.phase = 'clues';
  else if (room.phase === 'clues') {
    room.clues.push({ pid: room.order[room.turn % room.order.length], text: '⏰', round: volta(room) });
    room.turn++;
  } else if (room.phase === 'vote') tally(room);
  else if (room.phase === 'guess') finish(room, 'caught');
}

// Pausa: guarda quanto faltava no relógio e segura os bots.
const FASES_DE_JOGO = ['intro', 'clues', 'vote', 'guess'];
function pausar(room) {
  room.pausa = { falta: room.deadline ? Math.max(1, room.deadline - Date.now()) : 0, em: Date.now() };
  clearTimeout(room.timer);
  room.deadline = 0;
  for (const t of room.botTimers) clearTimeout(t);
  room.botTimers = [];
  room.botKey = '';
}
function continuar(room) {
  const { falta, em } = room.pausa;
  room.pausa = null;
  room.turnStart += Date.now() - em;   // o tempo parado não conta na "dica mais rápida"
  if (falta) marcar(room, falta);
}

const volta = (room) => room.lapBase + Math.floor(room.turn / room.order.length) + 1;

function settle(room) {
  if (room.pausa) return;   // pausada: nada anda até o anfitrião continuar
  advance(room);
  arm(room);
  bots(room);
}

// ---------- bots ----------
// Jogam pelo banco de palavras: a dica é outra palavra da mesma categoria (assim até o intruso disfarça),
// o voto desconfia de quem não deu dica e o palpite é um chute da categoria.
const botMs = (a, b) => (a + crypto.randomInt(b)) * SEC / 1000;
function listaDaRodada(room) { return room.wordCategory === CUSTOM ? room.customWords : banco(room)[room.wordCategory] || []; }
function botClue(room, p) {
  if (pergunta(room)) {   // resposta de exemplo que ainda ninguém deu
    const livres = (room.respostas || ['Sei lá']).filter((r) => !room.clues.some((c) => c.text === r));
    return clean(pick(livres.length ? livres : room.respostas || ['Hmm']), 40);
  }
  if (room.brancoId === p.id && room.clues.length && crypto.randomInt(2)) {   // Sem-Palavra imita a dica de alguém
    const dada = room.clues.filter((c) => c.text && c.text.length > 1 && !SEM_DICA.has(c.text) && !c.draw);
    if (dada.length) return clean(pick(dada).text, 24);
  }
  const own = room.impostorIds.includes(p.id) ? room.altWord : room.word;
  const todas = listaDaRodada(room);
  const dada = (d) => room.clues.some((c) => forma(c.text) === forma(d));
  // dica ligada à própria palavra (turma, ou intruso da palavra parecida); intruso sem palavra: dica vaga da categoria
  // (quando as ligadas acabam, a turma também passa para as vagas)
  const vagas = dicasBots(room).VAGAS[room.wordCategory] || [];
  const ok = (d) => !dada(d) && !entrega(d, room.word, todas) && !entrega(d, own || '', todas);
  const ligadas = (own ? dicasBots(room).ligadas(own) : []).filter(ok);
  const boas = ligadas.length ? ligadas : (own && !dicasBots(room).ligadas(own).length ? [] : vagas.filter(ok));
  if (boas.length) return clean(pick(boas), 24);
  const lista = todas.filter((w) => !entrega(w, own || '', todas) && !entrega(w, room.word, todas) && !room.clues.some((c) => c.text === w));
  return clean(lista.length ? pick(lista) : 'hmm', 24);
}
// Palpite do bot intruso: a palavra que mais combina com as dicas da mesa (1 em 4 vezes chuta qualquer uma, para não ser infalível)
function botPalpite(room) {
  const lista = room.possible || listaDaRodada(room);
  const dicas = new Set(room.clues.filter((c) => !c.draw && !SEM_DICA.has(c.text) && !room.impostorIds.includes(c.pid)).map((c) => forma(c.text)));
  const nota = (w) => dicasBots(room).ligadas(w).filter((d) => dicas.has(forma(d))).length;
  const top = Math.max(0, ...lista.map(nota));
  const boas = top && crypto.randomInt(4) ? lista.filter((w) => nota(w) === top) : lista;
  return pick(boas.length ? boas : ['hmm']);
}
function botVote(room, p) {
  if (p.alvo && p.alvoKey === `${room.matchRound}|${room.voltas}`) return p.alvo;   // vota em quem acusou no chat
  const others = vivos(room).filter((id) => id !== p.id);
  const podeNinguem = room.settings.nenhum && !room.settings.elim;
  let alvo;
  if (room.impostorIds.includes(p.id) || room.accompliceId === p.id) {
    const inocentes = others.filter((id) => !room.impostorIds.includes(id));
    alvo = pick(inocentes.length ? inocentes : others);
  } else if (podeNinguem && crypto.randomInt(room.impostorIds.length ? 6 : 3) === 0) alvo = NINGUEM;
  else if (desconfiado(room, p, others)) alvo = desconfiado(room, p, others);
  else {
    const sumido = others.filter((id) => room.clues.some((c) => c.pid === id && SEM_DICA.has(c.text)));
    // quem já foi acusado no chat chama mais atenção
    const falados = others.filter((id) => { const n = findPlayer(room, id); return n && room.chat.some((m) => m.pid !== p.id && norm(m.text).includes(norm(n.name).split(' ')[0])); });
    alvo = sumido.length && crypto.randomInt(2) ? pick(sumido) : falados.length && crypto.randomInt(2) ? pick(falados) : pick(others);
  }
  p.alvo = alvo; p.alvoKey = `${room.matchRound}|${room.voltas}`;
  return alvo;
}

// Bot da turma que conhece a palavra: desconfia de quem deu dica fora das ligadas a ela (metade das vezes, para não ser infalível)
function desconfiado(room, p, others) {
  const chave = `${room.matchRound}|${room.voltas}|${p.id}`;
  if (p.descKey === chave) return p.desc;
  p.descKey = chave; p.desc = null;
  const ligadas = new Set(dicasBots(room).ligadas(p.id === room.brancoId ? '' : room.word).map(forma));
  if (!ligadas.size || crypto.randomInt(2)) return null;
  const fora = (id) => room.clues.filter((c) => c.pid === id && !c.draw && !SEM_DICA.has(c.text) && !ligadas.has(forma(c.text))).length;
  const notas = others.map((id) => [id, fora(id)]).sort((a, b) => b[1] - a[1]);
  if (notas.length && notas[0][1] > 0 && (notas.length === 1 || notas[0][1] > notas[1][1])) p.desc = notas[0][0];
  return p.desc;
}

// ---------- bots que conversam ----------
// Cada bot tem um jeito (desconfiado, brincalhão, dramático, calmo) e fala no chat da votação: acusa quem vai votar,
// se defende quando citam o nome dele e reage quando é pego. Intruso bot também acusa (é blefe).
const FALAS = {
  acusa: [
    ['Tô de olho em {T} 👀', 'A dica de {T} não bateu com nada.', '{T}, explica essa aí!', 'Desconfio de {T}. Muito quieto.'],
    ['{T} tá suando frio 😂', 'Aposto meu pastel que é {T}.', '{T} deu dica de quem não sabe nada kkk', 'Ih, {T} ficou vermelho!'],
    ['Eu SINTO que é {T}!', 'Gente, {T} hesitou! Eu vi!', 'Nunca confiei em {T}. Nunca!', '{T}... como você pôde?! 😱'],
    ['Pensando bem... vou de {T}.', 'A dica de {T} foi vaga demais.', 'Voto em {T}, mas sem certeza.', 'Analisando tudo: {T}.'],
  ],
  dica: ['"{C}"? Que dica foi essa, {T}?', '{T} falou "{C}"... estranho, hein?', 'Quem fala "{C}" tá perdido. Né, {T}?'],
  ninguem: ['Sei não... acho que não tem intruso.', 'Tá todo mundo falando a mesma coisa. Ninguém!', 'Vou arriscar: não tem intruso nessa.'],
  defende: ['Eu?! Minha dica foi perfeita!', 'Calma, eu sou inocente! 😤', 'Tá me acusando por quê?', 'Se for eu, eu como meu chapéu.', 'Olha quem fala!', 'Foi mal, mas não sou eu não.'],
  pego: ['Eita, me pegaram! 😅', 'Deixa eu pensar na palavra...', 'Ainda dá para virar!'],
  eliminado: ['Injustiça! 😭', 'Vocês vão se arrepender...', 'Tá bom, eu saio. Mas fiquem espertos!'],
};
// mesmas falas em inglês e espanhol (a sala escolhe pelo idioma das palavras)
const FALAS_LANG = {
  pt: FALAS,
  en: {
    acusa: [
      ['I’m watching {T} 👀', '{T}’s clue didn’t fit at all.', '{T}, explain that one!', 'I suspect {T}. Way too quiet.'],
      ['{T} is sweating 😂', 'I bet my lunch it’s {T}.', '{T} gave a clue like they know nothing lol', 'Ooh, {T} is blushing!'],
      ['I FEEL it’s {T}!', 'Guys, {T} hesitated! I saw it!', 'I never trusted {T}. Never!', '{T}... how could you?! 😱'],
      ['On second thought... I’ll go with {T}.', '{T}’s clue was too vague.', 'Voting {T}, but not sure.', 'Looking at everything: {T}.'],
    ],
    dica: ['"{C}"? What kind of clue is that, {T}?', '{T} said "{C}"... weird, huh?', 'Whoever says "{C}" is lost. Right, {T}?'],
    ninguem: ['Not sure... I think there’s no impostor.', 'Everyone is saying the same thing. Nobody!', 'I’ll risk it: no impostor this time.'],
    defende: ['Me?! My clue was perfect!', 'Easy, I’m innocent! 😤', 'Why are you accusing me?', 'If it’s me, I’ll eat my hat.', 'Look who’s talking!', 'Sorry, but it’s not me.'],
    pego: ['Oops, you got me! 😅', 'Let me think about the word...', 'I can still turn this around!'],
    eliminado: ['That’s unfair! 😭', 'You’ll regret this...', 'Fine, I’m out. But stay sharp!'],
  },
  es: {
    acusa: [
      ['Tengo el ojo en {T} 👀', 'La pista de {T} no encaja con nada.', '{T}, ¡explica esa!', 'Sospecho de {T}. Muy callado.'],
      ['{T} está sudando 😂', 'Apuesto mi empanada a que es {T}.', '{T} dio pista de quien no sabe nada jaja', '¡Uy, {T} se puso rojo!'],
      ['¡SIENTO que es {T}!', '¡Gente, {T} dudó! ¡Lo vi!', 'Nunca confié en {T}. ¡Nunca!', '{T}... ¿cómo pudiste? 😱'],
      ['Pensándolo bien... voy por {T}.', 'La pista de {T} fue muy vaga.', 'Voto por {T}, pero no estoy seguro.', 'Analizando todo: {T}.'],
    ],
    dica: ['¿"{C}"? ¿Qué pista fue esa, {T}?', '{T} dijo "{C}"... raro, ¿no?', 'Quien dice "{C}" está perdido. ¿Verdad, {T}?'],
    ninguem: ['No sé... creo que no hay intruso.', 'Todos dicen lo mismo. ¡Nadie!', 'Voy a arriesgar: no hay intruso esta vez.'],
    defende: ['¿Yo? ¡Mi pista fue perfecta!', '¡Calma, soy inocente! 😤', '¿Por qué me acusas?', 'Si soy yo, me como el sombrero.', '¡Mira quién habla!', 'Perdón, pero no soy yo.'],
    pego: ['¡Uy, me atraparon! 😅', 'Déjame pensar la palabra...', '¡Todavía puedo dar vuelta esto!'],
    eliminado: ['¡Injusticia! 😭', 'Se van a arrepentir...', 'Bueno, salgo. ¡Pero atentos!'],
  },
};
const falas = (room) => FALAS_LANG[room.settings.lang] || FALAS;
const persona = (b) => (typeof b.persona === 'number' ? b.persona : 0);
const fala = (lista, t, c) => pick(lista).replace(/\{T\}/g, t || '').replace(/\{C\}/g, c || '');
function botDiz(room, b, text) {
  if (room.phase !== 'vote' && room.phase !== 'guess') return;
  room.chat.push({ pid: b.id, text: clean(text, 120) });
  if (room.chat.length > 60) room.chat.shift();
}
function falaDoBot(room, b) {
  const alvo = botVote(room, b);
  if (alvo === NINGUEM) return fala(falas(room).ninguem);
  const t = findPlayer(room, alvo);
  if (!t) return null;
  const dicas = room.clues.filter((c) => c.pid === alvo && c.text && c.text.length > 1 && !c.draw && !SEM_DICA.has(c.text));
  if (dicas.length && crypto.randomInt(3) === 0) return fala(falas(room).dica, t.name, dicas[dicas.length - 1].text);
  return fala(falas(room).acusa[persona(b) % FALAS.acusa.length], t.name);
}
// alguém citou o nome do bot no chat: ele se defende (uma vez por votação)
function botsRespondem(room, autor, text) {
  if (room.phase !== 'vote') return;
  const t = norm(text);
  const key = `${room.matchRound}|${room.voltas}`;
  for (const b of room.players.filter((x) => x.bot && vivos(room).includes(x.id))) {
    const nome = norm(b.name).split(' ')[0];
    if (!nome || !t.includes(nome) || room.botFalou[b.id + 'def'] === key) continue;
    room.botFalou[b.id + 'def'] = key;
    room.botTimers.push(setTimeout(() => {
      if (rooms.get(room.code) !== room || room.phase !== 'vote' || `${room.matchRound}|${room.voltas}` !== key) return;
      botDiz(room, b, fala(falas(room).defende) + (crypto.randomInt(2) ? ` ${fala(falas(room).acusa[persona(b) % 4], autor.name)}` : ''));
      broadcast(room);
    }, botMs(1200, 2000)));
  }
}
function bots(room) {
  const key = `${room.matchRound}|${room.voltas}|${room.phase}|${room.turn}`;
  if (key === room.botKey) return;
  room.botKey = key;
  for (const t of room.botTimers) clearTimeout(t);
  room.botTimers = [];
  const later = (ms, fn) => room.botTimers.push(setTimeout(() => {
    if (rooms.get(room.code) !== room || room.botKey !== key) return;
    try { fn(); } catch (e) { if (!(e instanceof GameError)) console.error(e); }
    broadcast(room);
  }, ms));
  const roster = room.roster.map((id) => findPlayer(room, id)).filter((p) => p && p.bot);
  if (room.phase === 'clues') {
    const cur = findPlayer(room, room.order[room.turn % room.order.length]);
    if (cur && cur.bot) later(botMs(1500, 2500), () => act(room, cur, { type: 'clue', text: botClue(room, cur) }));
  } else if (room.phase === 'vote') {
    const vivosBots = roster.filter((b) => !room.out.includes(b.id));
    const lo = room.lastOut && room.lastOut.id && findPlayer(room, room.lastOut.id);
    if (lo && lo.bot && room.lastOut.n === room.voltas) later(botMs(300, 600), () => botDiz(room, lo, fala(falas(room).eliminado)));
    // até 2 bots puxam conversa antes de votar
    shuffle(vivosBots).slice(0, 2).forEach((b, i) => later(botMs(900 + i * 1600, 1400), () => { const f = falaDoBot(room, b); if (f) botDiz(room, b, f); }));
    for (const b of vivosBots) later(botMs(4000, 5000), () => { if (!room.votes[b.id] && room.phase === 'vote') act(room, b, { type: 'vote', target: botVote(room, b) }); });
  } else if (room.phase === 'guess') {
    for (const b of roster.filter((x) => room.impostorIds.includes(x.id))) {
      later(botMs(400, 600), () => botDiz(room, b, fala(falas(room).pego)));
      later(botMs(2500, 3000), () => act(room, b, { type: 'guess', text: botPalpite(room) }));
    }
  }
}

function setSetting(room, key, value) {
  if (!OPTIONS[key] || !OPTIONS[key].includes(value)) fail('Valor inválido.');
  room.settings[key] = value;
}

const NA_PAUSA_NAO = new Set(['skip', 'trocarPalavra', 'skipTurn', 'endVote', 'maisTempo', 'clue', 'vote', 'guess']);
const FASES_CHAT = ['vote', 'result', 'final'];
function act(room, player, body) {
  const isHost = player.id === room.hostId;
  if (room.pausa && NA_PAUSA_NAO.has(body.type)) fail('A partida está pausada.');
  switch (body.type) {
    case 'pausar':
      if (!isHost || !FASES_DE_JOGO.includes(room.phase)) fail('Só o anfitrião pausa, durante a rodada.');
      if (room.pausa) continuar(room); else pausar(room);
      break;
    case 'category': {
      if (room.phase !== 'lobby' || !isHost) fail('Só o anfitrião muda a categoria.');
      const c = clean(body.value, 30);
      if (c !== 'Todas' && c !== CUSTOM && !banco(room)[c]) fail('Categoria inválida.');
      if (PREMIUM_CATS.has(c) && !(room.premium > Date.now())) fail('🔒 Esse pacote vem com o Passe da Noite ou a Vila Completa.');
      if (body.junto && c !== 'Todas' && c !== CUSTOM) {   // misturar: liga ou desliga esta categoria na mistura
        const antes = room.category === MISTURA ? room.mistura : banco(room)[room.category] ? [room.category] : [];
        const m = antes.includes(c) ? antes.filter((x) => x !== c) : [...antes, c];
        room.mistura = m;
        room.category = !m.length ? 'Todas' : m.length === 1 ? m[0] : MISTURA;
        break;
      }
      room.mistura = [];
      room.category = c;
      break;
    }
    case 'customWords': {
      if (room.phase !== 'lobby' || !isHost) fail('Só o anfitrião monta a lista.');
      const raw = Array.isArray(body.words) ? body.words : String(body.words || '').split(/[,;\n]/);
      const seen = new Set(), list = [];
      for (const w of raw.slice(0, 200)) {
        const t = clean(w, 24);
        if (t && !seen.has(norm(t))) { seen.add(norm(t)); list.push(t); }
      }
      if (list.length > CUSTOM_MAX) fail(`No máximo ${CUSTOM_MAX} palavras.`);
      room.customWords = list;
      for (const k of [...room.usedWords]) if (k.startsWith(CUSTOM + '|')) room.usedWords.delete(k);
      break;
    }
    case 'settings': {
      if (!isHost) fail('Só o anfitrião muda os tempos.');
      const key = String(body.key);
      if (LOBBY_ONLY.includes(key)) { if (room.phase !== 'lobby') fail('Esse ajuste só muda no lobby.'); }
      else if (room.phase !== 'lobby' && room.phase !== 'result') fail('Os tempos mudam no lobby ou entre as rodadas.');
      setSetting(room, key, body.value);
      if (key === 'lang' && room.category !== CUSTOM) { room.category = 'Todas'; room.mistura = []; }   // as categorias mudam com o idioma
      break;
    }
    case 'avatar': {
      if (room.phase !== 'lobby') fail('Só dá para trocar de personagem no lobby.');
      const a = body.value;
      if (!Number.isInteger(a) || a < 0 || a >= AVATAR_TOTAL) fail('Personagem inválido.');
      if (room.players.some((p) => p !== player && p.avatar === a)) fail('Esse personagem já foi escolhido.');
      player.avatar = a;
      break;
    }
    case 'premium': {
      if (!isHost) fail('Só o anfitrião.');
      const ate = Math.min(Number(body.ate) || 0, Date.now() + PREMIUM_MAX_MS);
      if (ate > room.premium) { room.premium = ate; room.presenteDe = null; }
      break;
    }
    case 'presente': {   // depois de ver um anúncio no app. Sem verificação do AdMob, ao menos: um presente por pessoa e só com a sala trancada
      if (player.presenteu) fail('Você já presenteou esta sala.');
      if (room.premium > Date.now()) fail('Os pacotes já estão liberados nesta sala.');
      player.presenteu = true;
      room.premium = Math.max(room.premium, Date.now() + PRESENTE_MS);
      room.presenteDe = player.name;
      break;
    }
    case 'addBot': {
      if (room.phase !== 'lobby' || !isHost) fail('Só o anfitrião chama bots, no lobby.');
      if (room.players.length >= MAX_PLAYERS) fail('Sala cheia.');
      const used = new Set(room.players.map((p) => norm(p.name)));
      const b = makePlayer(BOT_NAMES.find((n) => !used.has(norm(n))) || `Bot ${room.players.length + 1}`, pickAvatar(room));
      b.bot = true;
      b.persona = room.players.filter((x) => x.bot).length % 4;
      room.players.push(b);
      break;
    }
    case 'kick': {   // no lobby ou entre as rodadas (no meio da rodada, quem sumiu é pulado pelo "Pular a vez")
      if (!['lobby', 'result', 'final'].includes(room.phase) || !isHost) fail('Só o anfitrião tira alguém, no lobby ou entre as rodadas.');
      const k = findPlayer(room, body.id);
      if (!k || k === player) fail('Jogador inválido.');
      room.players = room.players.filter((p) => p !== k);
      if (k.res) { k.res.write('event: tirado\ndata: 1\n\n'); k.res.end(); k.res = null; }
      break;
    }
    case 'sair': {   // saiu de propósito: a vaga some na hora (no meio da rodada, só a vez é pulada até ela acabar)
      const emJogo = !['lobby', 'final'].includes(room.phase) && room.roster.includes(player.id);
      const res = player.res;
      player.res = null; player.caiu = 0;
      clearTimeout(player.timer); clearTimeout(player.queda);
      if (res) res.end();
      if (!emJogo) { removePlayer(room, player); return null; }
      player.saiu = true;
      if (!connected(room).length) { fechar(room); return null; }
      if (isHost) room.hostId = connected(room)[0].id;
      if (room.coroaDe === player.id) room.coroaDe = null;
      break;
    }
    case 'festa': {
      if (!festa) fail('Noite de Festa indisponível.');
      if (!isHost || room.phase !== 'lobby') fail('Só o anfitrião liga a Noite de Festa, no lobby.');
      room.festa = room.festa ? null : festa.criar(room.settings.familia).id;
      break;
    }
    case 'proximo': {
      if (!festa || !room.festa) fail('Ligue a Noite de Festa primeiro.');
      if (!isHost || (room.phase !== 'lobby' && room.phase !== 'final')) fail('Só o anfitrião escolhe o próximo jogo, no fim da partida.');
      let out;
      try { out = festa.proximo(room.festa, String(body.jogo || ''), { name: player.name, avatar: typeof player.avatar === 'number' ? player.avatar : 0 }); }
      catch (e) { if (e instanceof GameError) throw e; fail(e.message); }
      room.next = { slug: String(body.jogo), code: out.code };
      settle(room);
      return { ...out, slug: room.next.slug };
    }
    case 'prenda': {
      if (room.phase !== 'final') fail('A prenda sai no fim da partida.');
      const humanos = room.players.filter((p) => !p.bot);
      const menor = Math.min(...humanos.map((p) => p.score));
      const ultimos = humanos.filter((p) => p.score === menor);
      if (!ultimos.length) fail('Sem ninguém para a prenda.');
      const fam = festa && room.festa ? festa.get(room.festa).familia : !!room.settings.familia;
      room.prenda = { para: pick(ultimos).name, texto: PRENDAS.sortear(fam, (n) => crypto.randomInt(n)), n: (room.prenda ? room.prenda.n : 0) + 1 };
      break;
    }
    case 'foto': {
      if (room.phase !== 'lobby') fail('Troque a foto no lobby.');
      if (body.data == null) { player.foto = null; if (typeof player.avatar !== 'number') player.avatar = pickAvatar(room); break; }
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data));
      const buf = m ? Buffer.from(m[1], 'base64') : null;
      if (!buf || buf.length > FOTO_MAX || buf[0] !== 0xff || buf[1] !== 0xd8) fail('Foto inválida.');
      player.foto = buf;
      player.fotoV = (player.fotoV || 0) + 1;
      player.avatar = `f:${player.id}:${player.fotoV}`;
      break;
    }
    case 'start':
      if (room.phase !== 'lobby' || !isHost) fail('Só o anfitrião inicia a partida.');
      if (room.players.length < MIN_PLAYERS) fail(`São necessários ${MIN_PLAYERS} jogadores (dá para chamar bots).`);
      if (room.category === CUSTOM && room.customWords.length < CUSTOM_MIN) fail(`A lista personalizada precisa de pelo menos ${CUSTOM_MIN} palavras.`);
      if (room.settings.teams && room.players.length < TEAMS_FROM) fail(`Times precisam de pelo menos ${TEAMS_FROM} jogadores.`);
      room.matchRound = 0;
      room.historia = [];
      room.prenda = null;
      room.next = null;
      for (const p of room.players) { p.score = 0; p.stats = blankStats(); p.team = null; }
      if (room.settings.teams) shuffle(room.players).forEach((p, i) => { p.team = i % 2; });
      if (room.category === MISTURA) { if (!misturaValida(room).length) room.category = 'Todas'; }
      else if (room.category !== CUSTOM && room.category !== 'Todas' && !categorias(room).includes(room.category)) room.category = 'Todas';
      startRound(room);
      break;
    case 'skip':
      if (room.phase !== 'intro' || !isHost) fail('Só o anfitrião pula o placar.');
      room.phase = 'clues';
      break;
    case 'skipTurn': {   // alguém travou a rodada (comum com "Sem limite"): o anfitrião passa a vez
      if (room.phase !== 'clues' || !isHost) fail('Só o anfitrião pula a vez de alguém.');
      room.clues.push({ pid: room.order[room.turn % room.order.length], text: '⏭', round: volta(room) });
      room.turn++;
      break;
    }
    case 'trocarPalavra': {   // alguém não conhece a palavra: sorteia tudo de novo, sem gastar a rodada
      if (!isHost || room.phase !== 'clues') fail('Só o anfitrião troca a palavra, antes da primeira dica.');
      if (room.clues.some((c) => !SEM_DICA.has(c.text)) || room.voltas) fail('Já saiu dica: agora é ir até o fim.');
      room.matchRound--;
      startRound(room);
      room.armKey = ''; room.botKey = '';
      break;
    }
    case 'cutucar': {   // chama quem ainda não votou (vibra e toca no celular da pessoa)
      if (room.phase !== 'vote' || player.waiting) fail('Só dá para cutucar durante a votação.');
      if (Date.now() - (room.cutucou || 0) < CUTUCAR_MS) fail('Já cutucaram agora há pouco.');
      room.cutucou = Date.now();
      for (const p of faltamVotar(room)) if (p !== player && p.res) p.res.write('event: cutucar\ndata: 1\n\n');
      return null;
    }
    case 'coroa': {   // passa o comando da sala para outra pessoa
      const novo = findPlayer(room, body.id);
      if (!isHost) fail('Só o anfitrião passa a coroa.');
      if (!novo || novo === player || novo.bot || !novo.res) fail('Escolha alguém que esteja conectado.');
      room.hostId = novo.id;
      room.coroaDe = null;
      break;
    }
    case 'maisTempo': {   // a conversa está boa: +30 s, até 3 vezes por vez/votação
      if (!isHost || !['clues', 'vote'].includes(room.phase) || !room.deadline) fail('Só o anfitrião dá mais tempo, com o relógio andando.');
      if (room.extraKey !== room.armKey) { room.extraKey = room.armKey; room.extras = 0; }
      if (room.extras >= MAX_EXTRAS) fail('Já demos bastante tempo extra.');
      room.extras++;
      marcar(room, room.deadline - Date.now() + EXTRA_SECS * SEC);
      break;
    }
    case 'endVote':      // fecha a votação com os votos que já chegaram
      if (room.phase !== 'vote' || !isHost) fail('Só o anfitrião encerra a votação.');
      if (!Object.keys(room.votes).length) fail('Ninguém votou ainda.');
      tally(room);
      break;
    case 'next':
      if (room.phase !== 'result' || !isHost) fail('Só o anfitrião avança.');
      if (room.matchRound >= room.settings.total) { room.awards = buildAwards(room); room.phase = 'final'; registrarFesta(room); }
      else {
        if (room.players.filter(ativo).length < MIN_PLAYERS) fail(`São necessários ${MIN_PLAYERS} jogadores online.`);
        startRound(room);
      }
      break;
    case 'rematch':
      if (room.phase !== 'final' || !isHost) fail('Só o anfitrião reinicia.');
      room.players = room.players.filter(ativo);   // quem saiu não volta para a próxima (bots ficam)
      for (const p of room.players) { p.waiting = false; p.score = 0; p.stats = blankStats(); }
      room.matchRound = 0;
      room.awards = null;
      room.phase = 'lobby';
      break;
    case 'clue': {
      if (room.phase !== 'clues') fail('Não é hora de dar dicas.');
      if (room.order[room.turn % room.order.length] !== player.id) fail('Não é a sua vez.');
      // dica desenhada: pontos 0..99 ("x,y x,y|x,y ...")
      if (room.settings.draw && body.draw != null) {
        const draw = String(body.draw);
        if (draw.length > DRAW_MAX || !/^[0-9, |]+$/.test(draw) || !/\d/.test(draw)) fail('Desenho inválido.');
        player.stats.clueMs += Date.now() - room.turnStart;
        player.stats.clues++;
        room.clues.push({ pid: player.id, text: '✏️', draw, round: volta(room) });
        room.turn++;
        break;
      }
      const text = mascarar(clean(body.text, pergunta(room) ? 40 : 24));
      if (!text) fail(pergunta(room) ? 'Escreva sua resposta.' : 'Escreva uma dica.');
      const own = room.impostorIds.includes(player.id) ? room.altWord : room.word;   // compara só com a palavra que a pessoa recebeu
      if (!pergunta(room) && own && entrega(text, own, listaDaRodada(room))) fail('Essa dica entrega a palavra!');
      player.stats.clueMs += Date.now() - room.turnStart;
      player.stats.clues++;
      room.clues.push({ pid: player.id, text, round: volta(room) });
      room.turn++;
      break;
    }
    case 'chat': {
      // no palpite fica fechado: alguém poderia contar a palavra ao intruso
      if (!FASES_CHAT.includes(room.phase)) fail('O chat abre na votação.');
      if (player.waiting && room.phase === 'vote') fail('Você entra na próxima rodada.');
      const text = mascarar(clean(body.text, 120));
      if (!text) fail('Mensagem vazia.');
      // sem enxurrada: até 5 mensagens a cada 8 s, e não vale repetir a mesma em seguida
      const agora = Date.now();
      player.falas = (player.falas || []).filter((t) => agora - t < CHAT_JANELA_MS);
      if (player.falas.length >= CHAT_MAX) fail('Calma! Espere um pouco para mandar outra mensagem.');
      const ultima = room.chat[room.chat.length - 1];
      if (ultima && ultima.pid === player.id && ultima.text === text) fail('Você já mandou essa mensagem.');
      player.falas.push(agora);
      room.chat.push({ pid: player.id, text });
      if (room.chat.length > 60) room.chat.shift();
      if (!player.bot) botsRespondem(room, player, text);
      break;
    }
    case 'react': {
      if (!FASES_CHAT.includes(room.phase) && room.phase !== 'guess') fail('Reações só na votação.');
      if (!EMOJIS.includes(body.emoji)) fail('Reação inválida.');
      if (Date.now() - player.lastReact < 350) break;
      player.lastReact = Date.now();
      room.reactions.push({ id: ++room.reactSeq, pid: player.id, emoji: body.emoji });
      if (room.reactions.length > 12) room.reactions.shift();
      break;
    }
    case 'vote': {
      if (room.phase !== 'vote') fail('Não é hora de votar.');
      if (!room.roster.includes(player.id)) fail('Você entra na próxima rodada.');
      if (room.out.includes(player.id)) fail('Você foi eliminado nesta rodada.');
      const semIntruso = body.target === NINGUEM && room.settings.nenhum && !room.settings.elim;
      if (!semIntruso && (body.target === player.id || !room.roster.includes(body.target) || room.out.includes(body.target) || !findPlayer(room, body.target))) fail('Voto inválido.');
      room.votes[player.id] = body.target;
      break;
    }
    case 'guess': {
      if (room.phase !== 'guess' || !room.impostorIds.includes(player.id)) fail('Você não pode palpitar agora.');
      if (player.id in room.guesses) fail('Você já palpitou.');
      const guess = clean(body.text, 40);
      if (!guess) fail('Escreva um palpite.');
      room.guesses[player.id] = guess;
      if (mesmaPalavra(guess, room.word, listaDaRodada(room))) { room.acertos = [player.id]; finish(room, 'guessed'); }
      break;
    }
    default:
      fail('Ação desconhecida.');
  }
  settle(room);
}

// encerra a sala: solta os relógios e as conexões
function fechar(room) {
  clearTimeout(room.timer);
  for (const t of room.botTimers) clearTimeout(t);
  for (const p of room.players) { clearTimeout(p.timer); clearTimeout(p.queda); if (p.res) { p.res.end(); p.res = null; } }
  for (const r of room.tvs) r.end();
  rooms.delete(room.code);
}

function removePlayer(room, player) {
  room.players = room.players.filter((p) => p !== player);
  if (!room.players.some((p) => !p.bot)) { fechar(room); return; }
  if (room.hostId === player.id) room.hostId = (connected(room)[0] || room.players.find((p) => !p.bot)).id;
  broadcast(room);
}

function onDisconnect(room, player) {
  if (room.phase === 'lobby') {
    player.timer = setTimeout(() => {
      if (!player.res && room.phase === 'lobby') removePlayer(room, player);   // se a partida já começou, o jogador fica
    }, LOBBY_GRACE_MS);
  }
  // só passa a vez (e a coroa) se a pessoa não voltar em QUEDA_MS
  player.caiu = Date.now();
  clearTimeout(player.queda);
  player.queda = setTimeout(() => {
    if (player.res || rooms.get(room.code) !== room || !room.players.includes(player)) return;
    player.caiu = 0;
    if (room.phase !== 'lobby') settle(room);
    if (room.hostId === player.id && connected(room).length) { room.coroaDe = room.coroaDe || player.id; room.hostId = connected(room)[0].id; }
    broadcast(room);
  }, QUEDA_MS);
  broadcast(room);
}

// ---------- HTTP ----------
function lookup(code, pid) {
  const room = rooms.get(String(code || '').toUpperCase());
  const player = room && findPlayer(room, pid);
  if (!player) fail('Sala não encontrada.');
  return { room, player };
}

function validName(room, raw) {
  const name = clean(raw, 14);
  if (!name) fail('Digite seu nome.');
  if (temFeia(name)) fail('Escolha outro nome, sem palavrão.');
  if (room && room.players.some((p) => norm(p.name) === norm(name))) fail('Esse nome já está na sala.');
  return name;
}

// sub = caminho depois de /intruso/api (mesma interface das salas da Vila: devolve o JSON ou null quando é SSE)
async function handle(req, res, url, sub, readJson) {
  if (req.method === 'GET' && sub === '/tv') {   // telão
    const room = rooms.get(String(url.searchParams.get('code') || '').trim().toUpperCase());
    if (!room) fail('Sala não encontrada.');
    if (room.tvs.size >= MAX_TVS) fail('Essa sala já tem telões demais.');
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    room.tvs.add(res);
    const beat = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clearInterval(beat); room.tvs.delete(res); if (rooms.has(room.code)) broadcast(room); });
    broadcast(room);
    return null;
  }
  if (req.method === 'GET' && sub === '/foto') {
    const room = rooms.get(String(url.searchParams.get('code') || '').toUpperCase());
    const p = room && findPlayer(room, url.searchParams.get('id'));
    if (!p || !p.foto) fail('Sala não encontrada.');
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
    res.end(p.foto);
    return null;
  }
  if (req.method === 'GET' && sub === '/sala') {   // a sala ainda existe? (tela de convite e reconexão)
    const room = rooms.get(clean(url.searchParams.get('code'), 4).toUpperCase());
    if (!room) fail('Sala não encontrada.');
    const anf = findPlayer(room, room.hostId);
    return { code: room.code, jogadores: room.players.length, max: MAX_PLAYERS, fase: room.phase, anfitriao: anf ? anf.name : '',
      dentro: !!findPlayer(room, url.searchParams.get('pid')) };
  }
  if (req.method === 'GET' && sub === '/events') {
    const { room, player } = lookup(url.searchParams.get('code'), url.searchParams.get('pid'));
    res.writeHead(200, {
      'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no',
    });
    res.write('retry: 2000\n\n');
    clearTimeout(player.timer);
    clearTimeout(player.queda);
    player.caiu = 0; player.saiu = false;
    if (room.coroaDe === player.id) { room.hostId = player.id; room.coroaDe = null; }   // o anfitrião que caiu volta como anfitrião
    if (player.res) player.res.end();           // substitui conexão antiga (ex.: aba duplicada)
    player.res = res;
    room.vistaEm = Date.now();
    res.write('event: ping\ndata: 1\n\n');
    const beat = setInterval(() => res.write('event: ping\ndata: 1\n\n'), 20000);   // o jogo percebe quando o sinal some
    req.on('close', () => {
      clearInterval(beat);
      if (player.res === res) { player.res = null; if (rooms.has(room.code)) onDisconnect(room, player); }
    });
    broadcast(room);
    return null;
  }
  if (req.method !== 'POST') fail('Método não permitido.');
  const body = await readJson(req);

  if (sub === '/create') {
    if (rooms.size >= MAX_ROOMS) fail('Servidor cheio, tente em instantes.');
    const player = makePlayer(validName(null, body.name), pickAvatar(null, body.avatar));
    player.pp = validPp(body.pp);
    const room = makeRoom(player);
    if (!room.code) fail('Não foi possível criar a sala.');
    // ajustes da última sala de quem criou (o celular lembra); valor desconhecido é ignorado
    if (body.ajustes && typeof body.ajustes === 'object') for (const k of Object.keys(OPTIONS)) if (OPTIONS[k].includes(body.ajustes[k])) room.settings[k] = body.ajustes[k];
    rooms.set(room.code, room);
    return { code: room.code, pid: player.id };
  }
  if (sub === '/join') {
    const room = rooms.get(clean(body.code, 4).toUpperCase());
    if (!room) fail('Sala não encontrada.');
    if (room.players.length >= MAX_PLAYERS) fail('Sala cheia.');
    const player = makePlayer(validName(room, body.name), pickAvatar(room, body.avatar));
    player.pp = validPp(body.pp);
    player.waiting = room.phase !== 'lobby';        // entrou no meio: assiste e joga a partir da próxima rodada
    room.players.push(player);
    broadcast(room);
    return { code: room.code, pid: player.id };
  }
  if (sub === '/act') {
    const { room, player } = lookup(body.code, body.pid);
    const out = act(room, player, body);
    broadcast(room);
    return out && typeof out === 'object' ? out : { ok: true };
  }
  fail('Rota inexistente.');
  return null;
}

// Remove salas abandonadas.
// Conta desde a última vez que havia alguém conectado: bots jogando sozinhos não seguram a sala.
const VAZIA_MS = 30 * 60 * 1000;
function faxina(agora = Date.now()) {
  for (const room of rooms.values()) {
    if (connected(room).length) room.vistaEm = agora;
    else if (agora - (room.vistaEm || room.criadaEm) > VAZIA_MS) fechar(room);
  }
}
setInterval(faxina, 5 * 60 * 1000).unref();

// Noite de Festa: no placar final, quem fez mais pontos (empate vale) vence a partida da noite
function registrarFesta(room) {
  const top = Math.max(0, ...room.players.map((p) => p.score));
  if (nuvem) nuvem.registrarPartida('intruso', room.players.map((p) => ({ pp: p.pp, nome: p.name, bot: !!p.bot, venceu: top > 0 && p.score === top })))
    .catch((e) => console.error('turma:', e.message));
  if (!festa || !room.festa) return;
  const f = festa.registrar(room.festa, 'intruso', room.players.map((p) => ({ name: p.name, avatar: p.avatar, bot: !!p.bot, venceu: top > 0 && p.score === top })));
  if (f && f.prenda) room.prenda = { ...f.prenda };
}

// abre uma sala do Intruso já com o anfitrião, ligada à Noite de Festa
function abrir(host, festaId) {
  if (rooms.size >= MAX_ROOMS) fail('Servidor cheio, tente em instantes.');
  const player = makePlayer(clean(host.name, 14) || 'Anfitrião', pickAvatar(null, Number(host.avatar)));
  const room = makeRoom(player);
  if (!room.code) fail('Não foi possível criar a sala.');
  room.festa = festaId;
  const f = festa && festa.get(festaId);
  if (f) room.settings.familia = f.familia ? 1 : 0;
  rooms.set(room.code, room);
  return { code: room.code, pid: player.id };
}

module.exports = { botPalpite, handle, rooms, abrir, faxina, sortearPapeis, ligarFesta: (f, n) => { festa = f; nuvem = n || null; } };
