const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

suite('Letra sincronizada e mini player', { navegador: false }, async ({ ok, launch }) => {
  const open = async (device) => {
    const b = await launch();
    const p = await b.newPage();
    if (device) await p.emulate(devices[device]);
    else await p.setViewport({ width: 1280, height: 900 });
    return p;
  };
  const join = async (p, name) => {
    await p.goto(`${BASE}/room/ui4-room`, { waitUntil: 'domcontentloaded' });
    await sleep(500);
    await p.evaluate(() => localStorage.removeItem('tj:lyrics'));
    await p.type('#nameInput', name);
    await p.$eval('#joinBtn', (e) => e.click());
  };

  // --- endpoint de letras com títulos bagunçados ---
  const bot = io();
  await call(bot, 'join', { roomId: 'ui4-room', name: 'Beto' });
  const songs = ['dQw4w9WgXcQ', 'fJ9rUzIMcZQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0', 'jNQXAC9IVRw'];
  for (const id of songs) await call(bot, 'add', { input: id });
  for (const id of songs.slice(0, 4)) {
    const r = await (await fetch(`${BASE}/api/lyrics?videoId=${id}`)).json();
    ok(r.found && r.synced, `letra pelo título bagunçado de ${id}: ${r.track} · ${r.artist}`);
  }
  const r2 = await (await fetch(`${BASE}/api/lyrics?videoId=dQw4w9WgXcQ`)).json();
  ok(r2.found && r2.synced, 'Rick Astley tem letra sincronizada (cache)');

  // --- desktop: abre a letra ---
  const d = await open(null);
  await join(d, 'Ana');
  await sleep(7000);
  ok(await d.$eval('#lyricsBtn', (e) => !e.hidden), 'botão 🎤 aparece');
  await d.click('#lyricsBtn');
  await sleep(1500);
  // pula para 0:45 para ter letra na tela
  bot.emit('seek', { time: 45 });
  await sleep(3500);
  const l1 = await d.evaluate(() => ({ on: document.querySelector('#lyricsBody .ln.on')?.textContent, pos: document.querySelector('#curTime').textContent, n: document.querySelectorAll('#lyricsBody .ln').length }));
  ok(l1.on && l1.n > 20, `linha acesa em ${l1.pos}: "${l1.on}" (${l1.n} linhas)`);
  await sleep(4000);
  const l2 = await d.evaluate(() => ({ on: document.querySelector('#lyricsBody .ln.on')?.textContent, pos: document.querySelector('#curTime').textContent }));
  ok(l2.on && l2.on !== l1.on, `4s depois, em ${l2.pos}: "${l2.on}"`);
  const centered = await d.evaluate(() => {
    const b = document.querySelector('#lyricsBody'); const e = b.querySelector('.ln.on');
    const rb = b.getBoundingClientRect(); const re = e.getBoundingClientRect();
    return Math.round(re.top + re.height / 2 - (rb.top + rb.height / 2));
  });
  ok(Math.abs(centered) < 40, 'linha acesa fica no meio: ' + centered + 'px');
  await d.screenshot({ path: OUT + '/w1-lyrics.png' });
  await d.click('#lyricsEarlier');
  await sleep(300);
  ok((await d.evaluate(() => JSON.parse(localStorage.getItem('tj:lyricsOffsets'))['dQw4w9WgXcQ'])) === 0.5, 'ajuste de +0,5s salvo');
  ok(await d.$eval('#mini', (e) => e.hidden), 'no PC o mini player não aparece');

  // música sem letra
  await call(bot, 'playNow', { uid: (await new Promise((r) => { bot.once('state', r); bot.emit('setMode', {}); })).queue.find((q) => q.videoId === 'jNQXAC9IVRw')?.uid });
  await sleep(2500);
  const msg = await d.$eval('#lyricsBody', (e) => e.innerText.replace(/\s+/g, ' '));
  ok(/Não achei|Procurando/.test(msg) || (await d.$$('#lyricsBody .ln')).length > 0, '"Me at the zoo": ' + msg.slice(0, 60));

  // --- celular: mini player ---
  for (const id of ['fJ9rUzIMcZQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0', 'fJ9rUzIMcZQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0']) await call(bot, 'add', { input: id });
  const m = await open('iPhone 13');
  await join(m, 'Cel');
  await sleep(4000);
  ok(await m.$eval('#mini', (e) => e.hidden), 'mini player escondido com o vídeo na tela');
  await m.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await m.waitForFunction(() => !document.querySelector('#mini').hidden, { timeout: 6000 }).catch(() => {});
  const mini = await m.$eval('#mini', (e) => (e.hidden ? null : e.innerText.replace(/\s+/g, ' ')));
  ok(mini, 'rolou para baixo -> mini player aparece: ' + mini);
  await m.screenshot({ path: OUT + '/w2-mini.png' });
  await m.$eval('#miniPlay', (e) => e.click());
  await sleep(800);
  ok((await m.$eval('#miniSub', (e) => e.textContent)) === 'Pausado', 'pausar pelo mini player pausa a sala');
  await m.$eval('#miniPlay', (e) => e.click());
  await m.$eval('#miniInfo', (e) => e.click());
  await sleep(1200);
  ok(await m.$eval('#mini', (e) => e.hidden), 'tocar no nome volta para o vídeo e o mini some');
  // letra no celular
  await m.$eval('#lyricsBtn', (e) => e.click());
  await sleep(2500);
  await m.screenshot({ path: OUT + '/w3-mobile-lyrics.png' });
  bot.close();
});
