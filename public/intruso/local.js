'use strict';
// Modo 1 celular: a partida inteira roda neste aparelho, que passa de mão em mão. Não fala com o servidor.
// Depende de app.js (h, av, icon, render, toast, burst, ACT, FORM) e dos bancos words.js e pairs.js (carregados antes).

const LOCAL_KEY = 'intruso-local';
// palavras no idioma das telas (o modo 1 celular não tem sala; segue o 🌐 do topo)
const LW = (I18N.lang === 'en' && window.INTRUSO_WORDS_EN) || (I18N.lang === 'es' && window.INTRUSO_WORDS_ES) || window.INTRUSO_WORDS || {};
const LP = (I18N.lang === 'en' && window.INTRUSO_PAIRS_EN) || (I18N.lang === 'es' && window.INTRUSO_PAIRS_ES) || window.INTRUSO_PAIRS || {};
const LQ = ((window.INTRUSO_PERGUNTAS || {})[I18N.lang]) || ((window.INTRUSO_PERGUNTAS || {}).pt) || [];
const LOCAL_MAX = 10;
const LOC_DOIS_DE = 6;   // com 6 ou mais dá para jogar com 2 intrusos
const locNomes = (ids) => ids.map((i) => loc.names[i]).join(' e ');
const rnd = (n) => Math.floor(Math.random() * n);

let loc = (() => { try { return JSON.parse(ls.get(LOCAL_KEY)); } catch { return null; } })();
if (!loc || !Array.isArray(loc.names)) loc = { step: 'setup', names: [], cat: 'Todas', similar: false, total: 5, used: [] };
if (!Array.isArray(loc.imps)) loc.imps = Number.isInteger(loc.imp) ? [loc.imp] : [];   // partida salva por versão antiga (um intruso só)
if (loc.cat !== 'Todas' && loc.cat !== 'Personalizada' && !LW[loc.cat]) loc.cat = 'Todas';
// Lista da turma: a mesma que fica guardada quando se cria uma lista numa sala
const LOC_LISTA = 'Personalizada', LOC_LISTA_MIN = 6;
function locLista() {
  const vistas = new Set(), lista = [];
  for (const w of String(ls.get('intruso-lista') || '').split(/[,;\n]/)) {
    const t = w.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (t && !vistas.has(nz(t))) { vistas.add(nz(t)); lista.push(t); }
  }
  return lista.slice(0, 60);
}
const saveLoc = () => ls.set(LOCAL_KEY, JSON.stringify(loc));

// Sorteia sem repetir neste aparelho; quando a lista esgota, recomeça só ela.
function locFresh(key, list) {
  let free = list.filter((x) => !loc.used.includes(key + '|' + x));
  if (!free.length) { loc.used = loc.used.filter((k) => !k.startsWith(key + '|')); free = list; }
  const x = free[rnd(free.length)];
  loc.used.push(key + '|' + x);
  return x;
}

function locNewRound() {
  const cats = Object.keys(LW);
  const minha = loc.cat === LOC_LISTA ? locLista() : null;
  const cat = loc.cat === 'Todas' ? cats[rnd(cats.length)] : loc.cat;
  if (loc.pergunta && LQ.length) {   // pergunta diferente: a turma responde `a`, o intruso responde `b`
    const q = LQ[Number(locFresh('pergunta:' + I18N.lang, LQ.map((_, n) => String(n))))];
    loc.word = q.a; loc.alt = q.b;
  } else if (minha) {
    loc.word = locFresh(cat, minha);
    const outras = minha.filter((w) => w !== loc.word);
    loc.alt = loc.similar ? outras[rnd(outras.length)] : null;
  } else if (loc.similar) {
    const pair = locFresh('par:' + cat, LP[cat]).split('|'), f = rnd(2);
    loc.word = pair[f]; loc.alt = pair[1 - f];
  } else {
    loc.word = locFresh(cat, LW[cat]); loc.alt = null;
  }
  loc.wordCat = loc.pergunta ? 'Pergunta diferente' : cat;
  loc.round++;
  const quantos = loc.dois && loc.names.length >= LOC_DOIS_DE ? 2 : 1, urna = loc.names.map((_, i) => i);
  loc.imps = [];
  // sorteio justo (como nas salas): quem acabou de ser intruso tem menos chance de repetir, mas pode
  const seg = loc.seguidas && loc.seguidas.length === loc.names.length ? loc.seguidas : loc.names.map(() => 0);
  const peso = (i) => (seg[i] >= 2 ? 0.15 : seg[i] === 1 ? 0.5 : 1);
  while (loc.imps.length < quantos) {
    let r = Math.random() * urna.reduce((t, i) => t + peso(i), 0), k = urna.findIndex((i) => (r -= peso(i)) < 0);
    if (k < 0) k = urna.length - 1;
    loc.imps.push(urna.splice(k, 1)[0]);
  }
  loc.seguidas = seg.map((v, i) => (loc.imps.includes(i) ? v + 1 : 0));
  loc.votos = [];
  loc.starter = rnd(loc.names.length);
  Object.assign(loc, { step: 'pass', passIdx: 0, peek: false, reason: null, showWord: false, delta: null });
}

function locFinish(reason) {
  const impWins = reason !== 'caught';
  loc.reason = reason;
  loc.delta = loc.names.map((_, i) => (impWins ? (loc.imps.includes(i) ? 2 : 0) : (loc.imps.includes(i) ? 0 : 1)));
  loc.scores = loc.scores.map((v, i) => v + loc.delta[i]);
  loc.step = 'result';
  Snd.win(); burst();
}

function locApurar(votados) {
  if (!votados.every((i) => loc.imps.includes(i))) locFinish('escaped');
  else if (loc.pergunta) locFinish('caught');   // na pergunta não há palavra para chutar
  else { loc.step = 'guess'; Snd.drum(); }
}

function locRanking() {
  const rows = loc.names.map((name, i) => ({ i, name, score: loc.scores[i] })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  let rank = 0, prev = null;
  return rows.map((r) => { if (r.score !== prev) rank++; prev = r.score; return { ...r, rank }; });
}

function locRows(delta) {
  const rows = locRanking(), max = Math.max(1, ...rows.map((r) => r.score)), zero = rows.every((r) => r.score === 0);
  return h('ol', { class: 'rows' }, rows.map((r) => h('li', { class: 'row' + (r.rank === 1 && r.score > 0 ? ' first' : ''), 'data-key': 'l' + r.i },
    h('span', { class: 'rank' }, zero ? '' : r.rank), av(r.i % 12, 48),
    h('div', { class: 'rname' }, h('span', { class: 'nm' }, r.name), h('span', { class: 'bar' }, h('i', { style: `--w:${r.score ? Math.max(8, r.score / max * 100) : 0}%` }))),
    h('b', { class: 'pts' }, delta && delta[r.i] > 0 ? h('span', { class: 'delta' }, '+' + delta[r.i]) : null, r.score))));
}

const modoLocal = () => (loc.pergunta ? 2 : loc.similar ? 1 : 0);
const locScreen = (step, ...kids) => h('div', { class: 'screen local', 'data-screen': 'local-' + step }, ...kids);
const quitBtn = () => h('button', { class: 'btn ghost back', type: 'button', 'data-act': 'locQuit' }, icon('exit'), 'Encerrar partida');
const chip = (act, v, cur, label) => h('button', { type: 'button', class: 'chip', 'data-act': act, 'data-v': v, 'aria-pressed': String(String(v) === String(cur)), 'data-key': act + v }, label);

function locSetup() {
  const n = loc.names.length, full = n >= LOCAL_MAX;
  const usaLista = loc.cat === LOC_LISTA && !loc.pergunta, tem = usaLista ? locLista().length : 0, poucas = usaLista && tem < LOC_LISTA_MIN;
  return locScreen('setup',
    h('button', { class: 'btn ghost back', type: 'button', 'data-act': 'home' }, icon('back'), 'Voltar'),
    h('div', { class: 'hero' }, h('h1', {}, 'Jogar em 1 celular'),
      h('p', { class: 'sub' }, 'O celular passa de mão em mão e cada um vê sua palavra em segredo. As dicas e a conversa são em voz alta.')),
    h('section', { class: 'panel' },
      h('h2', {}, `Jogadores (${n} de ${LOCAL_MAX})`),
      n ? h('div', { class: 'tags' }, loc.names.map((name, i) => h('div', { class: 'tag', 'data-key': 'n' + i + name },
        av(i % 12, 38), h('span', { class: 'nm' }, name),
        h('button', { type: 'button', class: 'ldel', 'data-act': 'locDel', 'data-i': i, 'aria-label': 'Tirar ' + name }, '×')))) : h('p', { class: 'hint' }, 'Adicione pelo menos 3 pessoas, na ordem da roda.'),
      full ? null : h('form', { class: 'form-row', 'data-form': 'locAdd' },
        h('input', { id: 'lnome', maxlength: 14, autocomplete: 'off', placeholder: 'Nome', 'aria-label': 'Nome do jogador' }),
        h('button', { class: 'btn', type: 'submit' }, 'Adicionar'))),
    loc.pergunta ? null : h('section', { class: 'stack' }, h('h2', {}, 'Categoria'),
      h('div', { class: 'chips' }, ['Todas', ...Object.keys(LW), LOC_LISTA].map((c) => chip('locCat', c, loc.cat, c))),
      usaLista ? h('form', { class: 'panel flat', 'data-form': 'locLista', 'data-key': 'lista' },
        h('label', { for: 'llista' }, 'Palavras da turma'),
        h('p', { class: 'hint' }, 'Separe por vírgula ou uma por linha: apelidos, piadas internas, coisas do trabalho. Quem escreve conhece as palavras, então vale cada um colocar algumas.'),
        h('textarea', { id: 'llista', rows: 4, maxlength: 1600, placeholder: 'Ex.: Churrasco do Zé, Fusca azul, Reunião de segunda' }, ls.get('intruso-lista') || ''),
        h('p', { class: 'hint' }, tem ? `${tem} ${tem === 1 ? 'palavra salva' : 'palavras salvas'} (mínimo ${LOC_LISTA_MIN}).` : `Nenhuma palavra ainda. Mínimo ${LOC_LISTA_MIN}.`),
        h('button', { class: 'btn', type: 'submit' }, 'Salvar lista')) : null),
    h('section', { class: 'panel flat' }, h('h2', {}, 'Ajustes'),
      h('div', { class: 'setrow' }, h('p', { class: 'setlbl' }, 'Modo de jogo'),
        h('div', { class: 'chips' }, [['Clássico', 0], ['Palavra parecida', 1], ['Pergunta diferente', 2]].map(([l, v]) => chip('locMode', v, modoLocal(), l)))),
      h('p', { class: 'hint' }, loc.pergunta ? 'Todo mundo responde a mesma pergunta, menos o intruso, que recebe outra parecida. Ache a resposta que não combina!'
        : loc.similar ? 'O intruso recebe uma palavra parecida e pode nem perceber que é o intruso.' : 'O intruso não recebe palavra nenhuma, só a categoria.'),
      h('div', { class: 'setrow' }, h('p', { class: 'setlbl' }, 'Como dar a dica'),
        h('div', { class: 'chips' }, chip('locMimica', 0, Number(!!loc.mimica), '🗣️ Falando'), chip('locMimica', 1, Number(!!loc.mimica), '🤸 Mímica'))),
      h('p', { class: 'hint' }, loc.mimica ? 'Ninguém fala: cada um faz uma mímica que lembre a palavra. O intruso imita sem saber o que é. Risada garantida!' : 'Cada um fala uma palavra que lembre a sua.'),
      n >= LOC_DOIS_DE ? h('div', { class: 'setrow', 'data-key': 'dois' }, h('p', { class: 'setlbl' }, 'Quantos intrusos'),
        h('div', { class: 'chips' }, chip('locDois', 0, Number(!!loc.dois), '1 intruso'), chip('locDois', 1, Number(!!loc.dois), '2 intrusos'))) : null,
      h('div', { class: 'setrow', 'data-key': 'crono' }, h('p', { class: 'setlbl' }, 'Cronômetro da conversa'),
        h('div', { class: 'chips' }, LOC_MINS.map((v) => chip('locMins', v, loc.mins || 0, v ? `${v} min` : 'Sem limite')))),
      h('div', { class: 'setrow' }, h('p', { class: 'setlbl' }, 'Tamanho da partida'),
        h('div', { class: 'chips' }, [3, 5, 10, 20].map((v) => chip('locTotal', v, loc.total, `${v} rodadas`))))),
    h('button', { class: 'btn primary', type: 'button', 'data-act': 'locStart', disabled: n < 3 || poucas },
      n >= 3 && poucas ? `Lista precisa de ${LOC_LISTA_MIN} palavras` : n < 3 ? `Faltam ${3 - n} ${3 - n === 1 ? 'jogador' : 'jogadores'}` : 'Começar'));
}

// O papel secreto de uma pessoa (na passagem do celular e em "Esqueci minha palavra")
function locPapel(i) {
  const imp = loc.imps.includes(i), par = loc.imps.filter((x) => x !== i);
  return loc.pergunta ? h('div', { class: 'role show crew' }, h('span', { class: 'hint' }, 'Sua pergunta'),
      h('span', { class: 'big pergunta', 'data-raw': '' }, imp ? loc.alt : loc.word),
      h('span', { class: 'hint' }, 'O intruso recebeu outra pergunta parecida. Pode ser você! Toque para esconder'))
    : h('div', { class: 'role show ' + (imp && !loc.similar ? 'imp' : 'crew') },
      h('span', { class: 'hint' }, 'Categoria: ' + loc.wordCat),
      imp && !loc.similar ? [h('span', { class: 'big' }, par.length ? 'Você é um dos 2 intrusos' : 'Você é o intruso'), h('span', { class: 'hint' }, par.length ? `Seu parceiro: ${locNomes(par)}` : 'Descubra a palavra sem se entregar')]
        : [h('span', { class: 'hint' }, 'A palavra é'), h('span', { class: 'big', 'data-raw': '' }, imp ? loc.alt : loc.word),
          loc.similar ? h('span', { class: 'hint' }, 'O intruso recebeu uma palavra parecida. Pode ser você!') : null]);
}

function locPass() {
  const i = loc.passIdx, name = loc.names[i], last = i === loc.names.length - 1;
  const card = !loc.peek
    ? h('button', { type: 'button', class: 'role hid', 'data-act': 'locPeek' },
      av(i % 12, 64), h('span', { class: 'big' }, `Sou ${name}`), h('span', { class: 'hint' }, loc.pergunta ? 'Toque para ver sua pergunta. Ninguém mais olhando!' : 'Toque para ver sua palavra. Ninguém mais olhando!'))
    : locPapel(i);
  return locScreen('pass-' + i + (loc.peek ? 'v' : ''),
    h('div', { class: 'hero' }, h('p', { class: 'sub' }, `Rodada ${loc.round} de ${loc.total}`), h('h1', {}, loc.peek ? name : `Passe para ${name}`)),
    h('div', { class: 'strip', role: 'group', 'aria-label': 'Quem já viu' }, loc.names.map((nm, k) =>
      h('div', { class: 'sp' + (k === i ? ' now' : k < i ? ' done' : ''), 'data-key': 's' + k }, av(k % 12, 42)))),
    card,
    loc.peek ? h('button', { class: 'btn primary', type: 'button', 'data-act': 'locNext' },
      last ? (loc.pergunta ? 'Esconder e começar as respostas' : loc.mimica ? 'Esconder e começar as mímicas' : 'Esconder e começar as dicas') : `Esconder e passar para ${loc.names[i + 1]}`) : null,
    quitBtn());
}

// Cronômetro da conversa (opcional): avisa, mas não corta ninguém
const LOC_MINS = [0, 2, 3, 5];
function locAcabou() {
  if (!['talk', 'rever'].includes(loc.step) || loc.avisou) return;
  loc.avisou = true; saveLoc();
  Snd.drum(); toast('⏰ Acabou o tempo: hora de votar!', true);
}
function locRelogio() {
  if (!loc.fim || loc.avisou) return null;
  const left = Math.max(0, loc.fim - Date.now()), total = loc.mins * 60000;
  return h('div', { class: 'panel flat', 'data-key': 'relogio' }, h('div', { class: 'tmr', 'data-end': loc.fim, 'data-total': total, role: 'timer', 'aria-label': 'Tempo da conversa' },
    h('span', { class: 'tbar' }, h('i', { style: `width:${Math.min(100, left / total * 100)}%` })), h('b', {}, Math.ceil(left / 1000))));
}

function locTalk() {
  const n = loc.names.length, order = loc.names.map((_, k) => (loc.starter + k) % n);
  return locScreen('talk',
    h('div', { class: 'hero' }, h('p', { class: 'sub' }, `Rodada ${loc.round} de ${loc.total} · ${I18N.tr(loc.wordCat)}`),
      h('h1', {}, loc.pergunta ? 'Hora das respostas' : loc.mimica ? 'Hora da mímica! 🤸' : 'Hora das dicas'),
      h('p', { class: 'sub' }, loc.pergunta ? 'Cada um responde em voz alta a sua pergunta, nesta ordem. Depois conversem e decidam em quem votar.'
        : loc.mimica ? 'Sem falar nada! Cada um faz uma mímica que lembre a sua palavra, nesta ordem, por 2 voltas. Depois conversem e decidam em quem votar.'
          : 'Cada um fala em voz alta uma palavra que lembre a sua, nesta ordem, por 2 voltas. Depois conversem e decidam em quem votar.',
      loc.similar || loc.pergunta ? ' Lembrem: o intruso pode nem saber que é ele.' : null)),
    locRelogio(),
    h('section', { class: 'panel' }, h('h2', {}, 'Ordem da roda'),
      h('ol', { class: 'rows' }, order.map((k, pos) => h('li', { class: 'row' + (pos === 0 ? ' first' : ''), 'data-key': 'o' + k },
        h('span', { class: 'rank' }, pos + 1), av(k % 12, 40), h('div', { class: 'rname' }, h('span', { class: 'nm' }, loc.names[k] + (pos === 0 ? ' começa' : ''))))))),
    h('button', { class: 'btn primary', type: 'button', 'data-act': 'locToVote' }, 'Ir para a votação'),
    h('button', { class: 'btn', type: 'button', 'data-act': 'locRever' }, 'Esqueci minha palavra'),
    quitBtn());
}

// Esqueceu a palavra no meio da rodada: escolhe o nome e vê de novo, em segredo
function locRever() {
  const i = loc.reverIdx;
  if (i == null) return locScreen('rever',
    h('div', { class: 'hero' }, h('h1', {}, 'Quem esqueceu?'), h('p', { class: 'sub' }, 'Toque no seu nome com o celular na mão. Ninguém mais olhando!')),
    h('div', { class: 'vgrid' }, loc.names.map((name, k) => h('button', { type: 'button', class: 'vcard', 'data-act': 'locReverVer', 'data-i': k, 'data-key': 'r' + k }, av(k % 12, 64), h('span', { class: 'nm' }, name)))),
    h('button', { class: 'btn ghost', type: 'button', 'data-act': 'locReverFim' }, 'Voltar para a conversa'));
  return locScreen('rever-v', h('div', { class: 'hero' }, h('h1', { 'data-raw': '' }, loc.names[i])), locPapel(i),
    h('button', { class: 'btn primary', type: 'button', 'data-act': 'locReverFim' }, 'Esconder e voltar para a conversa'));
}

function locVote() {
  const dois = loc.imps.length === 2, votos = loc.votos || [];
  return locScreen('vote',
    h('div', { class: 'hero' }, h('h1', {}, 'Em quem a roda votou?'),
      h('p', { class: 'sub' }, dois ? 'No três, todo mundo aponta para quem acha que é um intruso. Toque nos 2 mais votados: a turma precisa pegar os dois.'
        : 'No três, todo mundo aponta para quem acha que é o intruso. Toque em quem recebeu mais votos.')),
    h('div', { class: 'vgrid' }, loc.names.map((name, i) => h('button', { type: 'button', class: 'vcard', 'data-act': 'locVote', 'data-i': i, 'data-key': 'v' + i, 'aria-pressed': dois ? String(votos.includes(i)) : null },
      dois ? h('span', { class: 'tick' }, icon('check')) : null, av(i % 12, 64), h('span', { class: 'nm' }, name)))),
    dois ? h('button', { class: 'btn primary', type: 'button', 'data-act': 'locVotar2', disabled: votos.length !== 2 }, 'Confirmar os 2 mais votados') : null,
    h('button', { class: 'btn', type: 'button', 'data-act': 'locTie' }, 'Deu empate'),
    quitBtn());
}

function locGuess() {
  const name = locNomes(loc.imps), dois = loc.imps.length === 2;
  return locScreen('guess' + (loc.showWord ? 'w' : ''),
    h('section', { class: 'panel accused' }, h('div', { class: 'faces' }, loc.imps.map((i) => av(i % 12, dois ? 96 : 120))),
      h('h2', {}, dois ? `${name} são os intrusos!` : `${name} é o intruso!`),
      h('p', {}, dois ? 'Ainda dá para virar: combinem e digam em voz alta um só palpite da palavra da turma.' : loc.similar ? `${name}, agora você sabe: diga em voz alta qual você acha que é a palavra da turma.`
        : `Ainda dá para virar: ${name}, diga em voz alta qual você acha que é a palavra.`),
      loc.showWord ? h('p', { class: 'fact' }, 'A palavra era: ' + loc.word) : null),
    loc.showWord
      ? h('div', { class: 'two' },
        h('button', { class: 'btn primary', type: 'button', 'data-act': 'locGuessed', 'data-v': 1 }, 'Acertou'),
        h('button', { class: 'btn', type: 'button', 'data-act': 'locGuessed', 'data-v': 0 }, 'Errou'))
      : h('button', { class: 'btn primary', type: 'button', 'data-act': 'locShowWord' }, 'Já chutou? Mostrar a palavra'),
    quitBtn());
}

function locResult() {
  const impWins = loc.reason !== 'caught', dois = loc.imps.length === 2, last = loc.round >= loc.total;
  const why = dois ? { escaped: 'A roda não pegou os dois: os intrusos escaparam.', tie: 'Deu empate e os intrusos escaparam.', guessed: 'Descobertos, mas acertaram a palavra.',
    caught: loc.pergunta ? 'Os dois intrusos foram pegos!' : 'Os dois intrusos foram pegos e erraram a palavra.' }[loc.reason] : { escaped: 'A roda votou na pessoa errada e o intruso escapou.', tie: 'Deu empate e o intruso escapou.',
    guessed: 'Descoberto, mas acertou a palavra.', caught: loc.pergunta ? 'O intruso foi pego! A resposta dele não combinou.' : 'Pego e errou a palavra.' }[loc.reason];
  return locScreen('result',
    h('div', { class: 'banner ' + (impWins ? 'lose' : 'win') }, impWins ? (dois ? 'Os intrusos venceram!' : 'O intruso venceu!') : 'A turma venceu!'),
    h('section', { class: 'reveal' }, h('p', { class: 'sub' }, dois ? 'Os intrusos eram' : 'O intruso era'),
      h('div', { class: 'faces' }, loc.imps.map((i) => h('div', { class: 'face', 'data-key': 'f' + i }, av(i % 12, dois ? 96 : 116), h('p', { class: 'who' }, loc.names[i])))),
      h('div', { class: 'facts' }, h('span', { class: 'fact' }, (loc.pergunta ? 'Pergunta da turma: ' : loc.alt ? 'Palavra da turma: ' : 'Palavra: ') + loc.word),
        loc.alt ? h('span', { class: 'fact' }, (loc.pergunta ? 'Pergunta do intruso: ' : 'Palavra do intruso: ') + loc.alt) : null),
      h('p', { class: 'sub' }, why)),
    h('section', { class: 'panel' }, h('h2', {}, 'Placar'), locRows(loc.delta)),
    h('button', { class: 'btn primary', type: 'button', 'data-act': 'locNextRound' }, last ? 'Ver resultado final' : `Próxima rodada (${loc.round + 1} de ${loc.total})`),
    quitBtn());
}

function locFinal() {
  const rows = locRanking(), tops = rows.filter((r) => r.rank === 1);
  return locScreen('final',
    h('div', { class: 'hero' }, h('p', { class: 'sub' }, `Fim da partida · ${loc.total} rodadas`),
      h('h1', {}, tops.length > 1 ? 'Empate no topo!' : `${tops[0].name} venceu!`)),
    h('section', { class: 'faces' }, tops.map((r) => h('div', { class: 'face', 'data-key': 't' + r.i }, av(r.i % 12, 96), h('p', { class: 'who' }, r.name)))),
    h('section', { class: 'panel' }, h('h2', {}, 'Classificação final'), locRows(null)),
    h('button', { class: 'btn primary', type: 'button', 'data-act': 'locAgain' }, 'Jogar de novo'),
    h('button', { class: 'btn', type: 'button', 'data-act': 'locEdit' }, 'Trocar jogadores ou categoria'));
}

const LOCAL_STEPS = { setup: locSetup, pass: locPass, talk: locTalk, rever: locRever, vote: locVote, guess: locGuess, result: locResult, final: locFinal };
// durante a partida a tela não apaga: o celular fica na mesa, na conversa
function localScreen() { if (loc.step === 'setup' || loc.step === 'final') TelaAcesa.desligar(); else TelaAcesa.ligar(); return (LOCAL_STEPS[loc.step] || locSetup)(); }

const locDo = (fn) => (el) => { fn(el); saveLoc(); window.scrollTo(0, 0); render(); };
Object.assign(ACT, {
  locDel: (el) => { loc.names.splice(Number(el.dataset.i), 1); saveLoc(); render(); },
  locCat: (el) => { loc.cat = el.dataset.v; saveLoc(); render(); },
  locMode: (el) => { loc.similar = el.dataset.v === '1'; loc.pergunta = el.dataset.v === '2'; saveLoc(); render(); },
  locMimica: (el) => { loc.mimica = el.dataset.v === '1'; saveLoc(); render(); },
  locTotal: (el) => { loc.total = Number(el.dataset.v); saveLoc(); render(); },
  locMins: (el) => { loc.mins = Number(el.dataset.v); saveLoc(); render(); },
  locStart: locDo(() => { Snd.unlock(); loc.scores = loc.names.map(() => 0); loc.round = 0; loc.seguidas = null; locNewRound(); Snd.pop(); }),
  locPeek: (el) => { loc.peek = true; saveLoc(); Snd.pop(); render(); },
  locNext: locDo(() => { if (loc.passIdx < loc.names.length - 1) { loc.passIdx++; loc.peek = false; } else { loc.step = 'talk'; loc.avisou = false; loc.fim = loc.mins ? Date.now() + loc.mins * 60000 : 0; Snd.turn(); } }),
  locRever: locDo(() => { loc.step = 'rever'; loc.reverIdx = null; }),
  locReverVer: locDo((el) => { loc.reverIdx = Number(el.dataset.i); }),
  locReverFim: locDo(() => { loc.step = 'talk'; loc.reverIdx = null; }),
  locToVote: locDo(() => { loc.step = 'vote'; }),
  locVote: locDo((el) => {
    const i = Number(el.dataset.i);
    if (loc.imps.length === 1) { locApurar([i]); return; }
    loc.votos = loc.votos.includes(i) ? loc.votos.filter((x) => x !== i) : [...loc.votos, i].slice(-2);   // marca até 2
  }),
  locVotar2: locDo(() => { if (loc.votos.length === 2) locApurar(loc.votos); }),
  locDois: (el) => { loc.dois = el.dataset.v === '1'; saveLoc(); render(); },
  locTie: locDo(() => locFinish('tie')),
  locShowWord: locDo(() => { loc.showWord = true; }),
  locGuessed: locDo((el) => locFinish(el.dataset.v === '1' ? 'guessed' : 'caught')),
  locNextRound: locDo(() => { if (loc.round >= loc.total) { loc.step = 'final'; Snd.fanfare(); burst(); } else locNewRound(); }),
  locAgain: locDo(() => { loc.scores = loc.names.map(() => 0); loc.round = 0; locNewRound(); }),
  locEdit: locDo(() => { loc.step = 'setup'; }),
  locQuit: (el) => {
    if (!confirm(I18N.tr('Encerrar esta partida no celular?'))) return;
    loc.step = 'setup'; saveLoc(); tab = 'home'; window.scrollTo(0, 0); render();
  },
});

FORM.locLista = (f) => { ls.set('intruso-lista', f.elements.llista.value.trim()); toast('Lista salva.', true); render(); };
FORM.locAdd = (f) => {
  const inp = f.elements.lnome, name = inp.value.replace(/\s+/g, ' ').trim().slice(0, 14);
  if (!name) { inp.focus(); return; }
  if (loc.names.some((x) => nz(x) === nz(name))) { toast('Esse nome já está na lista.'); return; }
  if (loc.names.length >= LOCAL_MAX) return;
  loc.names.push(name); inp.value = ''; saveLoc(); render();
  const again = document.getElementById('lnome'); if (again) again.focus();
};
