// Textos do Intruso sem tradução: procura frases em português no app.js, no local.js, no share.js e no profile.js e confere se I18N traduz para inglês e espanhol.
// Confere em inglês (no espanhol muita palavra fica igual, como "Sala"). Rode: node test/intruso.i18n.test.js. Texto novo sem tradução faz o teste falhar (o jogo mostraria português no EN/ES).
const fs = require('fs'), vm = require('vm'), path = require('path');
const raiz = path.join(__dirname, '..', 'public', 'intruso');
const app = ['app.js', 'local.js', 'share.js', 'profile.js'].map((f) => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
// de propósito sem tradução: nomes, idiomas, coisas da Vila (não aparecem fora do português), pedaços que viram frase com variável
const IGNORAR = new Set(['Intruso', 'Sherlock', 'English', 'Español', 'Português', 'WhatsApp', 'Content-Type', 'AbortError', 'Cara de Pau', 'Ninguém Dorme',
  '🗳️ Vote!', 'Passaporte da Vila', 'Também sobe jogando Cara de Pau e Ninguém Dorme', 'Também na Vila Sossego', '🎉 Próximo jogo da noite!', '🎉 Próximo jogo da noite',
  'A turma toda vai junto, com o mesmo nome. O placar da noite continua.', 'Na TV ou no notebook, abra ', '📺 Telão conectado!',
  'Noite de Festa: várias partidas, de qualquer jogo da vila, com um placar só e prenda para quem perde.']);
const prefixo = (t) => / $|: $|\+$/.test(t);   // "Palavra: " + palavra: traduzido pelo padrão da frase inteira

let falhas = 0;
for (const lang of ['en']) {
  const ctx = { navigator: { language: lang }, localStorage: { getItem: () => lang, setItem() {} }, document: { documentElement: {} }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(raiz, 'i18n.js'), 'utf8'), ctx);
  const I = ctx.window.I18N;
  const faltam = new Set();
  for (const m of app.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
    const t = m[1];
    if (t.length < 3 || IGNORAR.has(t) || prefixo(t)) continue;
    if (!/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ🎁🔒✨📺🎉🤖📸⏭]/u.test(t) || !/[a-záéíóúâêôãõç]/.test(t)) continue;   // frase visível começa com maiúscula
    if (I.tr(t) === t && t !== 'QR code') faltam.add(t);
  }
  if (faltam.size) { falhas++; console.log(`FAIL ${lang}: ${faltam.size} texto(s) sem tradução em public/intruso/i18n.js:\n  ` + [...faltam].join('\n  ')); }
}
console.log(falhas ? 'Tradução do Intruso: faltam textos' : 'Tradução do Intruso: todos os textos das telas têm tradução');
process.exit(falhas ? 1 : 0);
