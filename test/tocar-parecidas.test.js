const { suite, sleep, call, io, BASE, OUT } = require('./apoio');

suite('Tocar parecidas', {}, async ({ ok, b }) => {
  const bot = io();
  const room = 'sim-' + Date.now().toString(36);
  let st = null;
  const msgs = [];
  bot.on('state', (s) => (st = s));
  bot.on('chat', (m) => msgs.push(m));
  await call(bot, 'join', { roomId: room, name: 'Beto' });
  await call(bot, 'add', { input: 'dQw4w9WgXcQ' }); // Rick Astley - Never Gonna Give You Up

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.setItem('tj:favs', JSON.stringify([{ videoId: 'kJQP7kiw5Fk', title: 'Luis Fonsi - Despacito ft. Daddy Yankee', author: 'LuisFonsiVEVO', duration: 282 }])));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(300);
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(2000);
  ok(await p.$eval('#similarBtn', (e) => !e.hidden), 'botão ✨ ao lado da música que está tocando');
  await p.click('#similarBtn');
  ok(await p.$eval('#similarBtn', (e) => e.disabled) && await p.$eval('#toast', (e) => /Procurando/.test(e.textContent)), 'enquanto busca: botão travado e aviso');
  for (let i = 0; i < 30 && st.queue.length === 0; i++) await sleep(300);
  await sleep(300);
  const q1 = st.queue;
  ok(q1.length >= 1 && q1.length <= 5 && q1.every((it) => it.addedBy === 'Ana'), `entraram ${q1.length} músicas na fila, no nome da Ana`);
  ok(!q1.some((it) => /never gonna give you up/i.test(it.title)), 'não repete a própria música (nem outro upload dela)');
  ok(msgs.some((m) => /✨ Ana adicionou \d+ músicas? parecidas com “Rick Astley/.test(m.text)), 'chat avisa: ' + (msgs.find((m) => /✨/.test(m.text))?.text || ''));
  ok(await p.$eval('#toast', (e) => /parecidas? entr/.test(e.textContent)), 'aviso de quantas entraram');

  // de novo: não duplica o que já está na fila
  const r2 = await call(bot, 'similar', { videoId: 'dQw4w9WgXcQ' });
  const ids = st.queue.map((it) => it.videoId);
  ok((r2.ok || r2.error) && new Set(ids).size === ids.length, `pedir de novo não duplica (${r2.ok ? '+' + r2.count : r2.error})`);
  ok((await call(bot, 'similar', { videoId: 'x' })).error, 'id inválido: recusa');

  // pelas favoritas (música que nunca tocou na sala)
  await p.$eval('.seg-btn[data-view="favs"]', (e) => e.click());
  await sleep(300);
  ok(await p.$$eval('#favs [data-similar]', (a) => a.length) === 1, 'botão ✨ nas favoritas');
  const before = st.queue.length;
  await p.$eval('#favs [data-similar]', (e) => e.click());
  for (let i = 0; i < 30 && st.queue.length === before; i++) await sleep(300);
  ok(st.queue.length > before && msgs.some((m) => /parecidas com “Luis Fonsi - Despacito/.test(m.text)), `pelas favoritas: +${st.queue.length - before}`);

  // limite: 3 por minuto por pessoa (Ana já pediu 2)
  await call(bot, 'skip');
  await sleep(500);
  await p.$eval('.seg-btn[data-view="history"]', (e) => e.click());
  await sleep(300);
  ok(await p.$$eval('#history [data-similar]', (a) => a.length) >= 1, 'botão ✨ nas tocadas');
  await p.$eval('#history [data-similar]', (e) => e.click());
  await sleep(2500);
  await p.click('#similarBtn');
  await sleep(800);
  ok(await p.$eval('#toast', (e) => /Espera um minutinho/.test(e.textContent)), 'limite de 3 pedidos por minuto: ' + await p.$eval('#toast', (e) => e.textContent));
  await p.$eval('.seg-btn[data-view="queue"]', (e) => e.click());
  await p.screenshot({ path: OUT + '/similar.png' });

  // no jogo, o chat não entrega os nomes
  const bot2 = io();
  await call(bot2, 'join', { roomId: room, name: 'Caio' });
  const g = await call(bot2, 'game', { action: 'start' });
  ok(g.ok, 'jogo começa');
  await sleep(500);
  const r3 = await call(bot2, 'similar', { videoId: 'kJQP7kiw5Fk' });
  await sleep(300);
  const last = msgs.filter((m) => /Caio adicionou/.test(m.text)).pop();
  ok(r3.error || (last && /🤫/.test(last.text) && !/parecidas com/.test(last.text)), 'durante o jogo: ' + (last?.text || r3.error));
  await call(bot2, 'game', { action: 'stop' });
  bot2.close();
});
