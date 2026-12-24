const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

suite('Playlists salvas e painel do perfil', {}, async ({ ok, b }) => {
  const bot = io();
  const room = 'pl-' + Date.now().toString(36);
  let st; const msgs = [];
  bot.on('state', (s) => (st = s)); bot.on('chat', (m) => msgs.push(m.text));
  await call(bot, 'join', { roomId: room, name: 'Beto' });
  for (const id of ['dQw4w9WgXcQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0']) await call(bot, 'add', { input: id });
  const n0 = 1 + st.queue.length;
  ok((await call(bot, 'addMany', { name: 'x', items: [] })).error, 'servidor: playlist vazia é recusada');
  ok((await call(bot, 'addMany', { name: 'x', items: [{ videoId: '<script>' }, null, 5] })).error, 'servidor: lixo é recusado');

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  let accept = true; p.on('dialog', (d) => (accept ? d.accept() : d.dismiss()));
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(2500);
  const toast = () => p.$eval('#toast', (e) => e.textContent);
  await p.$eval('.seg-btn[data-view="pls"]', (e) => e.click());
  ok(await p.$eval('#pls', (e) => !e.hidden && /Gostou da fila/.test(e.textContent)), 'aba Playlists com explicação');
  await p.click('[data-plsave="favs"]');
  ok(/Não tem nada pra salvar/.test(await toast()), 'sem favoritas: avisa');
  await p.click('[data-plsave="queue"]');
  await p.type('#pls input', 'Churrasco <b>');
  bot.emit('pause'); await sleep(400);
  ok(await p.$eval('#pls input', (e) => e.value === 'Churrasco <b>'), 'mudança na sala não apaga o nome que está sendo digitado');
  bot.emit('play');
  await p.keyboard.press('Enter'); await sleep(200);
  let pls = await p.evaluate(() => JSON.parse(localStorage.getItem('tj:pls')));
  ok(pls.length === 1 && pls[0].items.length === n0 && pls[0].items[0].videoId === 'dQw4w9WgXcQ', `salvou a que toca + fila (${pls[0].items.length} músicas)`);
  ok(await p.$eval('#pls .item-title', (e) => e.textContent === 'Churrasco <b>'), 'nome aparece como texto (sem virar HTML)');
  await p.screenshot({ path: OUT + '/pls.png' });
  const before = st.queue.length;
  await p.click('[data-plload]'); await sleep(1500);
  ok(st.queue.length === before + n0 && st.queue.at(-1).addedBy === 'Ana', `carregou na fila: +${st.queue.length - before} no nome da Ana`);
  ok(msgs.some((m) => /💾 Ana carregou a playlist “Churrasco <b>” \(\d+ músicas\)/.test(m)), 'chat avisa');
  accept = false;
  await p.click('[data-plsave="queue"]'); await p.type('#pls input', 'churrasco <B>'); await p.keyboard.press('Enter'); await sleep(200);
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('tj:pls'))))[0].items.length === n0, 'mesmo nome: pergunta antes de trocar (e cancelar não mexe)');
  accept = true;
  await p.click('[data-pldel]'); await sleep(150);
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('tj:pls')))).length === 0, 'apagar');
  await p.$eval('#toast .toast-btn', (e) => e.click()); await sleep(150);
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('tj:pls')))).length === 1, 'desfazer traz de volta');
  // tempo ouvindo: espera contar (antes do jogo, que pula a música e deixa o vídeo carregando)
  for (let i = 0; i < 25; i++) { await sleep(1000); if (await p.evaluate(() => (JSON.parse(localStorage.getItem('tj:stats')) || {}).sec >= 4)) break; }
  // jogo não entrega
  await call(bot, 'game', { action: 'start' }); await sleep(400);
  await p.$eval('#pls form', (e) => e.remove()).catch(() => {});
  await p.evaluate(() => document.querySelector('[data-plsave="history"]').click());
  ok(/Durante o jogo/.test(await toast()), 'durante o jogo não deixa salvar');
  await call(bot, 'game', { action: 'stop' });

  // perfil
  await p.click('#reactions button');
  await p.click('#users'); await p.click('[data-me]'); await sleep(200);
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('tj:stats')));
  ok(s.jams === 1 && s.reacts === 1 && s.added === n0, 'conta jam, reação e músicas adicionadas');
  ok(s.sec >= 4 && Object.keys(s.artists).length >= 1, `conta tempo ouvindo (${Math.round(s.sec)}s) e artista: ${Object.keys(s.artists).join(', ')}`);
  ok(await p.$eval('#meName', (e) => e.textContent) === 'Ana', 'nome no painel');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('tj:stats')); s.sec = 45000; s.artists = { 'Rick Astley': 9000, Daft: 4000, 'Um Nome De Artista Muito Comprido Mesmo Pra Caber': 2500 }; localStorage.setItem('tj:stats', JSON.stringify(s)); localStorage.setItem('tj:rooms', JSON.stringify([{ id: 'sexta-feira', at: Date.now() - 9e7 }, ...JSON.parse(localStorage.getItem('tj:rooms'))])); });
  // recarrega: jam não conta de novo
  await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(300);
  await p.$eval('#joinBtn', (e) => e.click()); await sleep(1200);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('tj:stats')).jams) === 1, 'recarregar não conta outra jam');
  await p.click('#users'); await p.click('[data-me]'); await sleep(200);
  ok(await p.$eval('#meTiles', (e) => /12h3\d/.test(e.textContent)) && await p.$$eval('#meArtists .bar-row', (a) => a.length) === 3, 'horas e barras de artista');
  await p.screenshot({ path: OUT + '/me.png' });
  await Promise.all([p.waitForNavigation(), p.click('[data-goroom="sexta-feira"]')]);
  ok(p.url().endsWith('/room/sexta-feira'), 'sala recente leva pra sala');

  const m = await b.newPage();
  await m.emulate(devices['iPhone SE']);
  await m.goto(BASE, { waitUntil: 'domcontentloaded' }); await sleep(500);
  await m.click('#meBtn'); await sleep(300);
  ok(await m.$eval('.me-sheet', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && e.scrollWidth <= e.clientWidth; }), 'celular: painel cabe');
  await m.screenshot({ path: OUT + '/me-mob.png' });
  await m.click('#meClose');
  await m.$eval('#createBtn', (e) => e.click()); await sleep(900);
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular: 4 abas não estouram a largura');
  await m.screenshot({ path: OUT + '/pls-mob.png' });
});
