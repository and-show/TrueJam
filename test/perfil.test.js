const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

suite('Perfil com avatar e cor', {}, async ({ ok, b }) => {
  const room = 'prof-' + Date.now().toString(36);
  // validação no servidor
  const bad = io();
  const rb = await call(bad, 'join', { roomId: room, name: 'Zé', avatar: '<b>oi</b>', color: 'red' });
  ok(rb.me.avatar === '' && rb.me.color.startsWith('#') && rb.me.color !== 'red', 'servidor recusa avatar/cor inválidos');
  const rt = await call(bad, 'profile', { avatar: 'abc', color: '#ffa805' });
  ok(rt.me.avatar === '' && rt.me.color === '#ffa805', 'texto não vira avatar, cor da paleta aceita');
  const rf = await call(bad, 'profile', { avatar: '🌶️', color: '#000' });
  ok(rf.me.avatar === '🌶️' && rf.me.color === '#ffa805', 'emoji com variação aceito, cor fora da paleta ignorada');
  bad.close();

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => { localStorage.removeItem('tj:avatar'); localStorage.removeItem('tj:color'); });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.type('#nameInput', 'Ana');
  ok(await p.$eval('#landingAvatar', (e) => /ouricos\/[a-z-]+\.webp/.test(e.style.backgroundImage)), 'sem escolher nada já vem com um ouriço');
  await p.click('#landingAvatar');
  ok(await p.$eval('#profileModal', (e) => !e.hidden), 'abre a janela do perfil');
  await p.click('[data-emo="🦊"]');
  await p.click('[data-color="#2f9f83"]');
  ok(await p.$eval('#profilePreview', (e) => e.textContent === '🦊' && e.style.backgroundColor.includes('47, 159, 131')), 'prévia mostra emoji e cor');
  await p.screenshot({ path: OUT + '/p1-modal.png' });
  await p.click('#profileSave');
  ok(await p.evaluate(() => localStorage.getItem('tj:avatar') === '🦊' && localStorage.getItem('tj:color') === '#2f9f83'), 'perfil salvo no aparelho');
  ok(await p.$eval('#landingAvatar', (e) => e.textContent) === '🦊', 'botão da tela inicial mostra o avatar');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);

  const bot = io();
  const jr = await call(bot, 'join', { roomId: room, name: 'Beto', avatar: '🐸', color: '#a59200' });
  const ana = [...(await new Promise((r) => { bot.once('users', r); bot.emit('status', { s: 'ok' }); }))].find((u) => u.name === 'Ana');
  ok(ana && ana.avatar === '🦊' && ana.color === '#2f9f83', 'servidor recebeu o avatar da Ana ao entrar');
  await call(bot, 'add', { input: 'dQw4w9WgXcQ' });
  await call(bot, 'add', { input: 'fJ9rUzIMcZQ' });
  bot.emit('chat', { text: 'salve' });
  bot.emit('react', { emoji: '🔥' });
  await sleep(1200);
  ok(await p.$$eval('#users .avatar', (a) => a.some((e) => e.textContent.startsWith('🐸')) && a.some((e) => e.textContent.startsWith('🦊'))), 'lista de pessoas mostra os emojis');
  ok(await p.$eval('#messages', (e) => [...e.querySelectorAll('.msg .who')].some((w) => w.textContent === '🐸Beto')), 'chat mostra o emoji antes do nome');
  ok(await p.$eval('#nowSub', (e) => e.textContent.includes('por 🐸 Beto')), 'tocando agora: "adicionada por 🐸 Beto"');
  ok(await p.$eval('#queue', (e) => e.textContent.includes('por 🐸 Beto')), 'fila: "por 🐸 Beto"');
  ok(await p.$eval('#reactLayer', (e) => e.textContent.includes('🐸 Beto')), 'reação mostra o emoji de quem mandou');

  // Ana adiciona e depois troca de avatar dentro da sala
  await p.evaluate(() => document.querySelector('#addInput').value = 'https://youtu.be/kJQP7kiw5Fk');
  await p.$eval('#addForm', (f) => f.requestSubmit());
  await sleep(2000);
  ok(await p.$eval('#queue', (e) => e.textContent.includes('por 🦊 Ana')), 'música da Ana: "por 🦊 Ana"');
  await p.click('#users');
  await sleep(200);
  await p.screenshot({ path: OUT + '/p2-pop.png' });
  await p.click('[data-editme]');
  ok(await p.$eval('#profileModal', (e) => !e.hidden) && await p.$eval('#usersPop', (e) => e.hidden), 'botão da lista abre o perfil');
  ok(await p.$eval('[data-emo="🦊"]', (e) => e.getAttribute('aria-pressed') === 'true'), 'janela já vem com o avatar atual');
  await p.click('[data-emo="🤖"]');
  await p.click('#profileSave');
  await sleep(800);
  ok(await p.$eval('#queue', (e) => e.textContent.includes('por 🤖 Ana') && !e.textContent.includes('🦊')), 'trocar o avatar atualiza a fila');
  const users2 = await new Promise((r) => { bot.once('users', r); bot.emit('status', { s: 'mute' }); });
  ok(users2.find((u) => u.name === 'Ana').avatar === '🤖', 'os outros veem o avatar novo');
  await p.screenshot({ path: OUT + '/p3-room.png' });

  // celular: tela inicial e janela
  const m = await b.newPage();
  await m.emulate(devices['iPhone 13']);
  await m.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await sleep(500);
  await m.screenshot({ path: OUT + '/p4-mob-landing.png' });
  await m.click('#landingAvatar');
  await sleep(300);
  const fits = await m.$eval('.profile-sheet', (e) => e.getBoundingClientRect().right <= innerWidth && e.scrollWidth <= e.clientWidth);
  ok(fits, 'janela cabe na tela do celular');
  await m.screenshot({ path: OUT + '/p5-mob-modal.png' });
  bot.close();
});
