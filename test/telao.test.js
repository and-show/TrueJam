const { suite, sleep, call, io, BASE, OUT } = require('./apoio');

suite('Modo telão', {}, async ({ ok, b }) => {
  const bot = io();
  const room = 'tv-' + Date.now().toString(36);
  const qr = await fetch(`${BASE}/api/qr?room=${room}`);
  const svg = await qr.text();
  ok(qr.ok && qr.headers.get('content-type').includes('image/svg+xml') && svg.startsWith('<svg'), 'QR em SVG gerado no servidor');
  ok((await fetch(`${BASE}/api/qr?room=<script>`)).status === 400, 'sala inválida: 400');

  await call(bot, 'join', { roomId: room, name: 'Beto', avatar: '🐸' }); bot.on('state', (s) => (bot.st = s));
  for (const id of ['dQw4w9WgXcQ', 'fJ9rUzIMcZQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0', 'RgKAFK5djSk', 'jNQXAC9IVRw', '9bZkp7q5f0k']) await call(bot, 'add', { input: id });

  const p = await b.newPage();
  await p.setViewport({ width: 1600, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(2000);
  await p.click('#tvBtn');
  await sleep(1500);
  ok(await p.evaluate(() => document.body.classList.contains('tv')) && await p.$eval('#tvSide', (e) => !e.hidden), 'botão 📺 liga o telão');
  ok(await p.$eval('#tvQr', (e) => e.complete && e.naturalWidth > 0), 'QR aparece');
  ok(await p.$eval('#tvLink', (e) => e.textContent.endsWith(`/room/${location.pathname.split('/').pop()}`)), 'link da sala escrito embaixo');
  ok(await p.$eval('#tvTitle', (e) => e.textContent.includes('Rick Astley')), 'mostra o que está tocando');
  const nq = await p.$$eval('#tvQueue .tv-q', (a) => a.length);
  const more = bot.st.queue.length - 5; ok(nq === 5 && await p.$eval('#tvQueue', (e, m) => m > 0 ? e.textContent.includes('+ ' + m + ' na fila') : true, more), 'mostra as 5 próximas e o resto: +' + more + ' (' + nq + ')');
  ok(await p.$eval('#tvUsers', (e) => e.textContent.includes('2 na jam')), 'mostra quem está na jam');
  const hidden = await p.evaluate(() => ['.chat', '#queuePanel', '.add', '.topbar'].every((s) => getComputedStyle(document.querySelector(s)).display === 'none'));
  ok(hidden, 'esconde chat, fila, busca e topo');
  const w = await p.$eval('.player-wrap', (e) => Math.round(e.getBoundingClientRect().width));
  ok(w > 1000, `vídeo grande (${w}px de largura)`);
  const before = bot.st.queue.length; await call(bot, 'add', { input: 'https://youtu.be/lp-EO5I60KA' });
  await sleep(500);
  ok(bot.st.queue.length === before + 1 && await p.$eval('#tvQueue', (e, m) => e.textContent.includes('+ ' + m + ' na fila'), bot.st.queue.length - 5), 'atualiza sozinho quando adicionam (+' + (bot.st.queue.length - 5) + ')');
  await p.screenshot({ path: OUT + '/t1-tv.png' });
  await p.keyboard.press('Escape');
  await sleep(500);
  ok(await p.evaluate(() => !document.body.classList.contains('tv')), 'Esc sai do telão');
  await p.click('.now-title');
  await p.keyboard.press('t');
  await sleep(500);
  ok(await p.evaluate(() => document.body.classList.contains('tv')), 'tecla T liga');
  await p.click('#tvExit');
  await sleep(400);
  ok(await p.evaluate(() => !document.body.classList.contains('tv')) && await p.$eval('.chat', (e) => getComputedStyle(e).display !== 'none'), '"Sair do telão" volta ao normal');

  // TV menor (1280x720)
  await p.setViewport({ width: 1280, height: 720 });
  await p.click('#tvBtn');
  await sleep(800);
  const fits = await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 2 && document.documentElement.scrollWidth <= innerWidth);
  ok(fits, 'telão 720p cabe sem rolar');
  await p.screenshot({ path: OUT + '/t2-tv720.png' });
});
