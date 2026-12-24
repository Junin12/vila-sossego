// Intruso: conexão, convivência na sala e controles novos, via HTTP + SSE. Rode: node test/intruso.melhorias.test.js
process.env.SEC_MS = '40'; process.env.INTRO_MS = '60'; process.env.QUEDA_MS = '400';
const http = require('http'); const net = require('net'); const assert = require('assert');
const { server } = require('../server.js');
const { rooms: SALAS } = require('../intruso/servidor');
let port, fails = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (p, b) => new Promise((res) => {
  const r = http.request({ port, path: p, method: 'POST', headers: { 'Content-Type': 'application/json' } }, (x) => { let t = ''; x.on('data', (c) => t += c); x.on('end', () => res({ s: x.statusCode, ...JSON.parse(t) })); });
  r.end(JSON.stringify(b));
});
const get = (path, headers = {}) => new Promise((res, rej) => {
  http.get({ port, path, headers }, (x) => { const cs = []; x.on('data', (c) => cs.push(c)); x.on('end', () => res({ s: x.statusCode, h: x.headers, b: Buffer.concat(cs) })); }).on('error', rej);
});
class P {
  constructor(name, code, pid) { this.name = name; this.code = code; this.pid = pid; this.v = null; this.req = null; this.eventos = []; this.fim = false; }
  connect() {
    return new Promise((res) => {
      this.req = http.get({ port, path: `/intruso/api/events?code=${this.code}&pid=${this.pid}` }, (x) => {
        let buf = '';
        x.on('data', (c) => {
          buf += c; let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const m = buf.slice(0, i); buf = buf.slice(i + 2);
            if (m.startsWith('data: ')) { this.v = JSON.parse(m.slice(6)); res(); }
            else if (m.startsWith('event: ')) this.eventos.push(m.slice(7).split('\n')[0]);
          }
        });
        x.on('end', () => { this.fim = true; }); x.on('error', () => {});
      });
      this.req.on('error', () => {});
    });
  }
  act(type, extra) { return post('/intruso/api/act', { code: this.code, pid: this.pid, type, ...extra }); }
  drop() { this.req.destroy(); }
}
async function room(n, ajustes = {}) {
  const c = await post('/intruso/api/create', { name: 'P1' });
  const ps = [new P('P1', c.code, c.pid)];
  for (let i = 2; i <= n; i++) { const j = await post('/intruso/api/join', { code: c.code, name: 'P' + i }); ps.push(new P('P' + i, c.code, j.pid)); }
  for (const p of ps) await p.connect();
  for (const [key, value] of Object.entries(ajustes)) await ps[0].act('settings', { key, value });
  await sleep(30);
  return ps;
}
const sala = (ps) => SALAS.get(ps[0].code);
const byId = (ps, id) => ps.find((p) => p.pid === id);
const daVez = (ps) => byId(ps, sala(ps).order[sala(ps).turn % sala(ps).order.length]);
async function comecar(ps) { await ps[0].act('start'); await ps[0].act('skip'); await sleep(20); }
async function toVote(ps) {
  await comecar(ps);
  for (let i = 0; sala(ps).phase === 'clues' && i < 60; i++) await daVez(ps).act('clue', { text: 'dica' + i });
  await sleep(20); assert.strictEqual(sala(ps).phase, 'vote');
}
// todo mundo vota no intruso (e ele erra o palpite): a rodada acaba com a turma vencendo
async function toResult(ps) {
  await toVote(ps);
  const imp = byId(ps, sala(ps).impostorIds[0]);
  for (const p of ps) await p.act('vote', { target: p === imp ? ps.find((x) => x !== imp).pid : imp.pid });
  if (sala(ps).phase === 'guess') await imp.act('guess', { text: 'zzzz' });
  await sleep(20); assert.strictEqual(sala(ps).phase, 'result');
}
const test = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { fails++; console.log('FAIL', name, '\n    ', e.message); } };

(async () => {
  await new Promise((r) => server.listen(0, r)); port = server.address().port;

  await test('endereço malformado não derruba o servidor', async () => {
    assert.strictEqual((await get('/%')).s, 400);
    assert.strictEqual((await get('/intruso/%E0%A4%A.js')).s, 400);
    assert.ok([400, 404].includes((await get('//')).s));
    assert.strictEqual((await get('/healthz')).s, 200);
  });

  await test('telas comprimidas e com ETag (304 quando nada mudou)', async () => {
    const cru = await get('/intruso/app.js'), gz = await get('/intruso/app.js', { 'Accept-Encoding': 'gzip' });
    assert.strictEqual(gz.h['content-encoding'], 'gzip'); assert.ok(gz.b.length < cru.b.length / 2);
    assert.ok(require('zlib').gunzipSync(gz.b).equals(cru.b));
    const de = await get('/intruso/app.js', { 'If-None-Match': 'W/' + cru.h.etag });
    assert.strictEqual(de.s, 304); assert.strictEqual(de.b.length, 0);
    assert.strictEqual((await get('/intruso/nao-existe.js')).s, 404);
  });

  await test('queda rápida não perde a vez; queda longa passa a vez', async () => {
    const ps = await room(4, { clueSecs: 0 }); await comecar(ps);
    let cur = daVez(ps);
    cur.drop(); await sleep(150);
    assert.strictEqual(sala(ps).turn, 0, 'segurou a vez');
    await cur.connect(); await sleep(450);
    assert.strictEqual(sala(ps).turn, 0, 'voltou a tempo');
    cur.drop(); await sleep(550);
    assert.ok(sala(ps).turn >= 1, 'passou a vez'); assert.strictEqual(sala(ps).clues[0].text, '—');
  });

  await test('anfitrião que cai passa a coroa e a recebe de volta quando retorna', async () => {
    const ps = await room(3); await comecar(ps);
    ps[0].drop(); await sleep(200);
    assert.strictEqual(sala(ps).hostId, ps[0].pid, 'ainda na tolerância');
    await sleep(400); assert.notStrictEqual(sala(ps).hostId, ps[0].pid, 'coroa passou');
    await ps[0].connect(); assert.strictEqual(sala(ps).hostId, ps[0].pid, 'coroa voltou');
  });

  await test('consulta da sala: existe, quem está dentro, e 404 quando acabou', async () => {
    const ps = await room(3);
    const j = async (q) => { const r = await get('/intruso/api/sala?' + q); return { s: r.s, ...JSON.parse(r.b) }; };
    const a = await j(`code=${ps[0].code.toLowerCase()}&pid=${ps[1].pid}`);
    assert.deepStrictEqual([a.s, a.jogadores, a.fase, a.anfitriao, a.dentro], [200, 3, 'lobby', 'P1', true]);
    assert.strictEqual((await j(`code=${ps[0].code}`)).dentro, false);
    assert.strictEqual((await j('code=0000')).s, 404);
  });

  await test('servidor manda sinal de vida para o jogo perceber conexão morta', async () => {
    const ps = await room(3); assert.ok(ps.every((p) => p.eventos.includes('ping')));
  });

  await test('sair libera a vaga na hora; no meio da rodada a pessoa some na próxima', async () => {
    let ps = await room(4);
    await ps[3].act('sair'); assert.strictEqual(sala(ps).players.length, 3);
    ps = await room(4, { clueSecs: 0 }); await comecar(ps);
    const cur = daVez(ps); await cur.act('sair');
    assert.strictEqual(sala(ps).turn, 1, 'a vez passou na hora'); assert.ok(sala(ps).hostId !== cur.pid);
    ps = await room(4); await toResult(ps); await ps[2].act('sair'); await ps[0].act('next'); await sleep(20);
    assert.strictEqual(sala(ps).roster.length, 3);
    ps = await room(3); const codigo = ps[0].code; await comecar(ps);
    for (const p of ps) await p.act('sair');
    assert.ok(!SALAS.has(codigo), 'sala vazia é encerrada');
  });

  await test('quem é tirado recebe o aviso certo', async () => {
    const ps = await room(4); await ps[0].act('kick', { id: ps[2].pid }); await sleep(30);
    assert.ok(ps[2].eventos.includes('tirado')); assert.ok(ps[2].fim);
  });

  await test('sala abandonada é encerrada, mesmo com bots jogando sozinhos', async () => {
    const { faxina } = require('../intruso/servidor');
    const ps = await room(1); await ps[0].act('addBot'); await ps[0].act('addBot'); await ps[0].act('start');
    const cheia = await room(3), r = sala(ps);
    ps[0].drop(); await sleep(500);
    faxina(Date.now() + 10 * 60000); assert.ok(SALAS.has(r.code), '10 min: ainda dá para voltar');
    faxina(Date.now() + 40 * 60000); assert.ok(!SALAS.has(r.code)); assert.ok(SALAS.has(cheia[0].code));
  });

  await test('nome com caracteres invisíveis não vale nem imita outro; emoji não é cortado no meio', async () => {
    assert.strictEqual((await post('/intruso/api/create', { name: '\u200b\u3164\u202e' })).s, 400);
    assert.strictEqual((await post('/intruso/api/create', { name: '\u200d' })).s, 400);
    const ps = await room(2);
    assert.strictEqual((await post('/intruso/api/join', { code: ps[0].code, name: 'P\u200b1' })).s, 400, 'P1 já existe');
    assert.strictEqual((await post('/intruso/api/join', { code: ps[0].code, name: 'Maria Joaqui😀' })).s, 200);
    assert.strictEqual(sala(ps).players[2].name, 'Maria Joaqui😀');
    assert.strictEqual((await post('/intruso/api/join', { code: ps[0].code, name: 'Maria Joaquim😀' })).s, 200);
    assert.strictEqual(sala(ps).players[3].name, 'Maria Joaquim');
    assert.strictEqual((await post('/intruso/api/join', { code: ps[0].code, name: '👩‍🚀' })).s, 200);
    assert.strictEqual(sala(ps).players[4].name, '👩‍🚀');
  });

  await test('chat sem enxurrada nem mensagem repetida', async () => {
    const ps = await room(3); await toVote(ps);
    assert.strictEqual((await ps[1].act('chat', { text: 'oi' })).s, 200);
    assert.strictEqual((await ps[1].act('chat', { text: 'oi' })).s, 400, 'repetida');
    for (let i = 0; i < 4; i++) assert.strictEqual((await ps[1].act('chat', { text: 'm' + i })).s, 200);
    assert.strictEqual((await ps[1].act('chat', { text: 'mais uma' })).s, 400, 'enxurrada');
    assert.strictEqual((await ps[2].act('chat', { text: 'mais uma' })).s, 200, 'os outros seguem falando');
  });

  await test('filtro: palavrão some do chat e do nome; palavras do jogo passam ilesas', async () => {
    const { temFeia, mascarar } = require('../intruso/filtro');
    assert.strictEqual(mascarar('que p0rr4 é essa'), 'que ***** é essa'); assert.ok(temFeia('CARAAALHO'));
    for (const t of ['computador', 'disputa', 'Piranha', 'Veado', '100', 'Cuzcuz', 'Macaco']) assert.ok(!temFeia(t), t);
    for (const l of ['', '-en', '-es']) for (const lista of Object.values(require('../public/intruso/words' + l))) for (const w of lista) assert.ok(!temFeia(w), 'palavra do jogo: ' + w);
    assert.strictEqual((await post('/intruso/api/create', { name: 'Seu Puto' })).s, 400);
    const ps = await room(3); await toVote(ps); await ps[0].act('chat', { text: 'porra, foi ele' });
    assert.strictEqual(sala(ps).chat[0].text, '*****, foi ele');
  });

  await test('pausa segura o relógio, as jogadas e os bots; continuar devolve o tempo que faltava', async () => {
    const ps = await room(3, { clueSecs: 10 }); await comecar(ps);   // 10 s de jogo = 400 ms
    assert.strictEqual((await ps[1].act('pausar')).s, 400);
    await sleep(150); await ps[0].act('pausar'); await sleep(20);
    assert.ok(ps[1].v.pausada); assert.strictEqual(ps[1].v.leftMs, 0);
    const cur = daVez(ps); assert.strictEqual((await cur.act('clue', { text: 'oi' })).s, 400);
    await sleep(500); assert.strictEqual(sala(ps).turn, 0, 'relógio parado');
    await ps[0].act('pausar'); await sleep(20);
    assert.ok(ps[1].v.leftMs > 100 && ps[1].v.leftMs < 300, 'faltavam ~230 ms: ' + ps[1].v.leftMs);
    assert.strictEqual((await cur.act('clue', { text: 'oi' })).s, 200);
    const b = await room(1, { clueSecs: 0 }); await b[0].act('addBot'); await b[0].act('addBot'); await b[0].act('start'); await b[0].act('skip');
    if (daVez(b) === b[0]) await b[0].act('clue', { text: 'algo' });
    await b[0].act('pausar'); const t = sala(b).turn; await sleep(300); assert.strictEqual(sala(b).turn, t, 'bot esperou');
    await b[0].act('pausar'); for (let i = 0; i < 40 && sala(b).turn === t; i++) await sleep(20);
    assert.ok(sala(b).turn > t, 'bot voltou a jogar');
  });

  await test('mais 30 s: só o anfitrião, no máximo 3 vezes na mesma votação', async () => {
    const ps = await room(3, { voteSecs: 30 }); await toVote(ps);
    assert.strictEqual((await ps[1].act('maisTempo')).s, 400);
    const antes = sala(ps).deadline;
    for (let i = 0; i < 3; i++) assert.strictEqual((await ps[0].act('maisTempo')).s, 200);
    assert.ok(Math.abs(sala(ps).deadline - antes - 3 * 30 * 40) < 30);
    assert.strictEqual((await ps[0].act('maisTempo')).s, 400);
    await sleep(30 * 40 + 100); assert.strictEqual(sala(ps).phase, 'vote', 'o prazo antigo não vale mais');
  });

  await test('passar a coroa: só o anfitrião, para humano conectado', async () => {
    const ps = await room(3); await ps[0].act('addBot'); await sleep(20);
    const bot = sala(ps).players.find((p) => p.bot);
    assert.strictEqual((await ps[1].act('coroa', { id: ps[1].pid })).s, 400);
    assert.strictEqual((await ps[0].act('coroa', { id: bot.id })).s, 400);
    assert.strictEqual((await ps[0].act('coroa', { id: ps[2].pid })).s, 200);
    assert.strictEqual(sala(ps).hostId, ps[2].pid); assert.strictEqual((await ps[2].act('start')).s, 200);
  });

  await test('trocar a palavra antes da primeira dica não gasta a rodada', async () => {
    const ps = await room(3); await comecar(ps);
    const antes = sala(ps).word;
    assert.strictEqual((await ps[1].act('trocarPalavra')).s, 400);
    assert.strictEqual((await ps[0].act('trocarPalavra')).s, 200); await sleep(120);
    const r = sala(ps); assert.notStrictEqual(r.word, antes); assert.strictEqual(r.matchRound, 1); assert.strictEqual(r.phase, 'clues', 'o relógio do placar rodou');
    await daVez(ps).act('clue', { text: 'dica' });
    assert.strictEqual((await ps[0].act('trocarPalavra')).s, 400);
  });

  await test('cutucar chama só quem não votou, sem repetir toda hora', async () => {
    const ps = await room(4); await toVote(ps);
    await ps[0].act('vote', { target: ps[1].pid });
    assert.strictEqual((await ps[0].act('cutucar')).s, 200); await sleep(20);
    assert.deepStrictEqual(ps.map((p) => p.eventos.includes('cutucar')), [false, true, true, true]);
    assert.strictEqual((await ps[1].act('cutucar')).s, 400);
  });

  await test('conversa continua no resultado e no placar final, mas fecha no palpite', async () => {
    const ps = await room(3, { total: 5 }); await toVote(ps);
    const imp = byId(ps, sala(ps).impostorIds[0]);
    for (const p of ps) await p.act('vote', { target: p === imp ? ps.find((x) => x !== imp).pid : imp.pid });
    assert.strictEqual(sala(ps).phase, 'guess');
    assert.strictEqual((await ps[0].act('chat', { text: 'a palavra é' })).s, 400);
    await imp.act('guess', { text: 'zzz' });
    assert.strictEqual((await ps[1].act('chat', { text: 'eu sabia!' })).s, 200);
    sala(ps).matchRound = 5; await ps[0].act('next'); await sleep(20);
    assert.strictEqual(ps[2].v.phase, 'final'); assert.ok(ps[2].v.chat.some((m) => m.text === 'eu sabia!'));
    assert.strictEqual((await ps[2].act('chat', { text: 'revanche?' })).s, 200);
    assert.strictEqual((await ps[2].act('react', { emoji: '😂' })).s, 200);
  });

  await test('placar final traz a história das rodadas, mesmo de quem saiu', async () => {
    const ps = await room(4); await toResult(ps);
    const imp = byId(ps, sala(ps).impostorIds[0]), palavra = sala(ps).word;
    const outro = ps.find((p) => p !== imp && p !== ps[0]); await outro.act('sair');
    sala(ps).matchRound = 5; await ps[0].act('next'); await sleep(20);
    const hst = ps[0].v.historia; assert.strictEqual(hst.length, 1);
    assert.deepStrictEqual([hst[0].palavra, hst[0].intrusos, hst[0].fim, hst[0].venceu], [palavra, [imp.name], 'caught', false]);
    await ps[0].act('rematch'); await comecar(ps); assert.strictEqual(sala(ps).historia.length, 0);
  });

  await test('sorteio justo: repetir intruso é raro, mas possível', async () => {
    const { sortearPapeis } = require('../intruso/servidor');
    const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, seguidas: id === 'a' ? 2 : 0 }));
    const n = { a: 0, b: 0, c: 0, d: 0 };
    for (let i = 0; i < 6000; i++) { const o = sortearPapeis({ players, roster: ['a', 'b', 'c', 'd'] }); assert.strictEqual(new Set(o).size, 4); n[o[0]]++; }
    assert.ok(n.a > 100 && n.a < 500, 'quem repetiu 2 vezes: ~5% (' + n.a + '/6000)');
    for (const k of ['b', 'c', 'd']) assert.ok(n[k] > 1650 && n[k] < 2150, k + ': ' + n[k]);
  });

  await test('partida rápida de 3 rodadas', async () => {
    const ps = await room(3, { total: 3 }); assert.strictEqual(ps[1].v.settings.total, 3);
    for (let r = 1; r <= 3; r++) {
      if (r === 1) await toResult(ps);
      else { await ps[0].act('next'); await ps[0].act('skip'); while (sala(ps).phase === 'clues') await ps[0].act('skipTurn'); await ps[0].act('vote', { target: ps[1].pid }); await ps[0].act('endVote'); if (sala(ps).phase === 'guess') await byId(ps, sala(ps).impostorIds[0]).act('guess', { text: 'zz' }); }
      assert.strictEqual(sala(ps).result.last, r === 3);
    }
    await ps[0].act('next'); assert.strictEqual(sala(ps).phase, 'final');
  });

  await test('misturar categorias: só sorteia entre as escolhidas', async () => {
    const ps = await room(3);
    await ps[0].act('category', { value: 'Marcas', junto: true }); assert.strictEqual(sala(ps).category, 'Marcas');
    await ps[0].act('category', { value: 'Bebidas', junto: true }); assert.strictEqual(sala(ps).category, 'Mistura');
    await sleep(20); assert.deepStrictEqual(ps[1].v.mistura, ['Marcas', 'Bebidas']);
    const vistas = new Set();
    await comecar(ps);
    for (let i = 0; i < 30; i++) { vistas.add(sala(ps).wordCategory); await ps[0].act('trocarPalavra'); await ps[0].act('skip'); }
    assert.deepStrictEqual([...vistas].sort(), ['Bebidas', 'Marcas']);
    const f = await room(3, { familia: 1 });   // Modo Família tira Bebidas; a mistura segue com o resto
    for (const c of ['Bebidas', 'Marcas', 'Escola']) await f[0].act('category', { value: c, junto: true });
    await comecar(f); for (let i = 0; i < 20; i++) { assert.notStrictEqual(sala(f).wordCategory, 'Bebidas'); await f[0].act('trocarPalavra'); await f[0].act('skip'); }
    const t = await room(3); await t[0].act('category', { value: 'Marcas', junto: true }); await t[0].act('category', { value: 'Marcas', junto: true });
    assert.strictEqual(sala(t).category, 'Todas', 'desligou a última');
  });

  await test('sala nova nasce com os ajustes lembrados; valor inválido é ignorado', async () => {
    const c = await post('/intruso/api/create', { name: 'Ana', ajustes: { total: 10, mode: 1, voteSecs: 7, lang: 'es', xyz: 1, __proto__: { a: 1 } } });
    const st = SALAS.get(c.code).settings;
    assert.deepStrictEqual([st.total, st.mode, st.voteSecs, st.lang, st.xyz], [10, 1, 60, 'es', undefined]);
    assert.strictEqual((await post('/intruso/api/create', { name: 'Ana', ajustes: 'x' })).s, 200);
  });

  await test('bot intruso descoberto chuta pela dica da mesa', async () => {
    const { botPalpite } = require('../intruso/servidor');
    const r = { possible: null, wordCategory: 'Comidas', settings: { lang: 'pt' }, impostorIds: ['x'], clues: [{ pid: 'a', text: 'cinema' }, { pid: 'b', text: 'Milho' }, { pid: 'x', text: 'gostoso' }] };
    let certos = 0; for (let i = 0; i < 400; i++) if (botPalpite(r) === 'Pipoca') certos++;
    assert.ok(certos > 250 && certos < 350, 'acerta ~3 em 4: ' + certos);
  });

  await test('bots dão dicas de verdade em inglês e espanhol', async () => {
    const D = require('../intruso/dicas-bots'), { entrega } = require('../intruso/texto');
    for (const lang of ['en', 'es']) {
      const b = D.por(lang), W = require('../public/intruso/words-' + lang);
      for (const c of b.categorias) {
        assert.deepStrictEqual(Object.keys(b.DICAS[c]).sort(), [...W[c]].sort(), `${lang} ${c}`); assert.strictEqual(b.VAGAS[c].length, 10);
        for (const [w, ds] of Object.entries(b.DICAS[c])) assert.ok(ds.filter((d) => d.length <= 24 && !entrega(d, w, W[c])).length >= 2, `${w}: ${ds}`);
      }
      const ps = await room(1, { lang, clueSecs: 0 }); for (let i = 0; i < 3; i++) await ps[0].act('addBot');
      await comecar(ps); const r = sala(ps); assert.ok(b.categorias.includes(r.wordCategory), r.wordCategory);
      for (let i = 0; i < 200 && r.phase === 'clues'; i++) { if (r.order[r.turn % 4] === ps[0].pid) await ps[0].act('skipTurn'); await sleep(10); }
      const bons = r.clues.filter((c) => c.pid !== ps[0].pid);
      assert.ok(bons.length === 6 && bons.every((c) => b.ligadas(r.word).includes(c.text) || b.VAGAS[r.wordCategory].includes(c.text)), JSON.stringify([r.word, bons]));
      await ps[0].act('sair');
    }
  });

  // (novos testes entram acima desta linha)
  server.close(); setTimeout(() => process.exit(fails ? 1 : 0), 50);
})();
