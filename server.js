'use strict';
// Servidor da Vila Sossego: Cara de Pau, Ninguém Dorme e Intruso num processo só, sem dependências.
// /<jogo>/api/... vai para as salas do jogo; o resto é arquivo estático de public/.

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { createRooms, GameError } = require('./salas');
const festa = require('./festa');
const { criarNuvem, NuvemErro } = require('./nuvem');
const nuvem = criarNuvem();   // passaporte online, ranking, A Turma (Supabase se configurado; senão arquivo)

const PORT = process.env.PORT || Number(process.argv[2]) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const APP_ORIGIN = 'https://appassets.androidplatform.net';

const GAMES = {
  'cara-de-pau': createRooms(require('./cara-de-pau/jogo'), { slug: 'cara-de-pau', festa, nuvem }),
  'ninguem-dorme': createRooms(require('./ninguem-dorme/jogo'), { slug: 'ninguem-dorme', festa, nuvem }),
  intruso: require('./intruso/servidor'),   // regras próprias (veio do repositório Intruso)
};
GAMES.intruso.ligarFesta(festa, nuvem);
for (const [slug, g] of Object.entries(GAMES)) festa.registrarJogo(slug, g.abrir);

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      // a selfie (JPEG pequeno em base64) é o maior pedido
      if (size > 20000) { reject(new GameError('Requisição grande demais.')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); }
      catch { reject(new GameError('JSON inválido.')); }
    });
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.webp': 'image/webp' };

// Endereço que não dá para ler ("/%", "//"): null, e o pedido leva 400. Sem isto a exceção derrubava o servidor e todas as salas.
function lerEndereco(raw) {
  try { const url = new URL(raw, 'http://localhost'); decodeURIComponent(url.pathname); return url; } catch { return null; }
}

// Arquivos das telas: guardados na memória já comprimidos. Com ETag, quem volta só baixa o que mudou.
const estaticos = new Map();   // arquivo → { mtime, corpo, gz, etag }
function arquivo(file, cb) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { cb(null); return; }
    const guardado = estaticos.get(file);
    if (guardado && guardado.mtime === st.mtimeMs) { cb(guardado); return; }
    fs.readFile(file, (e, corpo) => {
      if (e) { cb(null); return; }
      const texto = !/\.png$/.test(file);
      const novo = { mtime: st.mtimeMs, corpo, gz: texto ? zlib.gzipSync(corpo) : null, etag: `"${crypto.createHash('sha1').update(corpo).digest('base64url').slice(0, 20)}"` };
      estaticos.set(file, novo);
      cb(novo);
    });
  });
}

const server = http.createServer((req, res) => {
  const url = lerEndereco(req.url);
  if (!url) { res.writeHead(400); res.end('Endereço inválido'); return; }
  // O app do Intruso na Play Store carrega as telas de dentro do aparelho (origem appassets) e chama a API daqui.
  if (req.headers.origin === APP_ORIGIN && (url.pathname.startsWith('/intruso/api/') || url.pathname === '/healthz')) {
    res.setHeader('Access-Control-Allow-Origin', APP_ORIGIN);
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
      res.end(); return;
    }
  }
  const m = url.pathname.match(/^\/([a-z-]+)\/api(\/[a-z]+)$/);
  if (m && GAMES[m[1]]) {
    GAMES[m[1]].handle(req, res, url, m[2], readJson)
      .then((out) => { if (out) send(res, 200, out); })
      .catch((e) => {
        if (!(e instanceof GameError)) console.error(e);
        if (!res.headersSent) send(res, e instanceof GameError ? (/^Sala não encontrada/.test(e.message) ? 404 : 400) : 500,
          { error: e instanceof GameError ? e.message : 'Erro interno.' });
      });
    return;
  }
  if (url.pathname === '/healthz') { res.writeHead(200); res.end('ok'); return; }
  // Vila online: passaporte, ranking e A Turma
  if (nuvem.ROTAS[url.pathname]) {
    if (req.method !== 'POST') { send(res, 405, { error: 'Use POST.' }); return; }
    readJson(req).then((b) => nuvem.ROTAS[url.pathname](b)).then((out) => send(res, 200, out)).catch((e) => {
      if (!(e instanceof NuvemErro || e instanceof GameError)) console.error(e);
      send(res, e instanceof NuvemErro || e instanceof GameError ? 400 : 500, { error: e instanceof NuvemErro || e instanceof GameError ? e.message : 'A nuvem da vila está fora do ar. Tente de novo.' });
    });
    return;
  }
  // telão: descobre de qual jogo é a sala pelo código
  if (url.pathname === '/api/onde') {
    const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
    const slug = Object.keys(GAMES).find((k) => GAMES[k].rooms.has(code));
    send(res, slug ? 200 : 404, slug ? { slug, code } : { error: 'Sala não encontrada. Confira o código.' });
    return;
  }
  // /cara-de-pau sem barra → com barra (os caminhos da página são relativos)
  const pasta = url.pathname.slice(1);
  if (GAMES[pasta] || pasta === 'tv' || pasta === 'diario') { res.writeHead(301, { Location: url.pathname + '/' + url.search }); res.end(); return; }
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = path.join(PUBLIC, rel);
  if (file.startsWith(PUBLIC + path.sep) && MIME[path.extname(file)]) {
    arquivo(file, (a) => {
      if (!a) { res.writeHead(404); res.end('Não encontrado'); return; }
      const cab = { 'Content-Type': MIME[path.extname(file)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', ETag: a.etag, Vary: 'Accept-Encoding' };
      // proxies (Render/Cloudflare) devolvem o ETag como fraco (W/"...")
      if (String(req.headers['if-none-match'] || '').replace(/W\//g, '').split(/, */).includes(a.etag)) { res.writeHead(304, cab); res.end(); return; }
      const gz = a.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (gz) cab['Content-Encoding'] = 'gzip';
      const corpo = gz ? a.gz : a.corpo;
      res.writeHead(200, { ...cab, 'Content-Length': corpo.length });
      res.end(corpo);
    });
    return;
  }
  res.writeHead(404); res.end('Não encontrado');
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => console.log(`Vila Sossego rodando em http://localhost:${PORT}`));
}
module.exports = { server, GAMES, nuvem };
