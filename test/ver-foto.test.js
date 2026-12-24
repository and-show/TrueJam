const { suite, sleep, call, io, BASE, ROOT, OUT, devices } = require('./apoio');

const fs = require('fs');
const bot = async (room, name, img) => {
  const s = io();
  await call(s, 'join', { roomId: room, name });
  if (img) await call(s, 'profile', { img });
  return s;
};
const data = (f, t) => `data:image/${t};base64,` + fs.readFileSync(f).toString('base64');
const card = (p) => p.$eval('#photoCard', (e) => {
  const r = e.getBoundingClientRect();
  return {
    on: !e.hidden, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
    name: e.querySelector('b').textContent, w: e.querySelector('img').clientWidth, r: [r.left, r.top, r.right, r.bottom].map(Math.round),
  };
});
const modal = (p) => p.evaluate(() => {
  const m = document.querySelector('#imgModal'), i = document.querySelector('#imgBig'), n = document.querySelector('#imgName');
  const r = i.getBoundingClientRect(), q = n.getBoundingClientRect();
  return {
    on: !m.hidden, w: Math.round(r.width), h: Math.round(r.height), alt: i.alt, name: n.hidden ? null : n.textContent,
    in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && q.bottom <= innerHeight,
  };
});

suite('Ver a foto de perfil maior', {}, async ({ ok, b }) => {
  const room = 'ft-' + Date.now().toString(36);
  const photo = data(ROOT + '/public/icons/icon-192.png', 'png');
  const old = data(ROOT + '/public/icons/favicon-32.png', 'png');
  const bots = [await bot(room, 'Beto', photo), await bot(room, 'Caio', old), await bot(room, 'Duda')];
  await call(bots[2], 'profile', { avatar: '🐙', img: '' });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 800 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  // ruído puro: a foto mais difícil de comprimir
  const noise = await p.evaluate(() => {
    const cv = document.createElement('canvas');
    cv.width = 900; cv.height = 700;
    const x = cv.getContext('2d'), d = x.createImageData(900, 700);
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
    x.putImageData(d, 0, 0);
    return cv.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(OUT + '/noise.png', Buffer.from(noise, 'base64'));
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.click('#landingAvatar');
  await (await p.$('#photoInput')).uploadFile(OUT + '/noise.png');
  await sleep(1500);
  await p.click('#profileSave');
  const len = await p.evaluate(() => (localStorage.getItem('tj:avatarImg') || '').length);
  ok(len > 1000 && len < 55000, `foto muito detalhada ainda cabe no limite (${len} letras)`);
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);
  bots[0].emit('chat', { text: 'oi do beto' });
  await sleep(500);
  ok((await p.$$('#users .avatar[data-photo]')).length === 3 && (await p.$$('#users .avatar')).length === 4, 'só quem tem foto pode ser ampliado');

  // mouse em cima, no topo
  const spot = (sel) => p.evaluate((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return [r.left + Math.min(10, r.width / 2), r.top + r.height / 2]; }, sel);
  const at = async (sel) => p.mouse.move(...await spot(sel));
  const hit = async (sel) => p.mouse.click(...await spot(sel));
  await at('#users .avatar[data-who="Beto"]');
  await sleep(60);
  ok(!(await card(p)).on, 'passar rápido não abre nada');
  await sleep(350);
  let k = await card(p);
  ok(k.on && k.name === 'Beto' && k.in && k.w >= 190, 'mouse em cima no topo: foto grande com o nome ' + JSON.stringify(k));
  await p.screenshot({ path: OUT + '/f1-hover.png' });
  await call(bots[2], 'profile', { avatar: '🐸' }); // redesenha a lista
  await sleep(300);
  k = await card(p);
  ok(k.on && k.name === 'Beto', 'lista redesenhada com o mouse parado: cartão continua');
  for (let i = 0; i < 25; i++) bots[1].emit('chat', { text: 'mensagem ' + i }); // o chat rola sozinho
  await sleep(500);
  ok((await card(p)).on, 'mensagem chegando no chat não derruba o cartão do topo');
  // redesenha durante a espera, 6 vezes
  let shown = 0;
  for (let i = 0; i < 6; i++) {
    await p.mouse.move(5, 400);
    await sleep(80);
    const [x, y] = await p.evaluate(() => { const r = document.querySelector('#users [data-who="Beto"]').getBoundingClientRect(); return [r.left + 8, r.top + 15]; });
    await p.mouse.move(x, y);
    await sleep(60);
    await p.evaluate(() => { const u = document.querySelector('#users'); u.innerHTML = u.innerHTML; });
    await sleep(400);
    if ((await card(p)).on) shown++;
  }
  ok(shown === 6, `redesenhar durante a espera: cartão apareceu ${shown}/6`);
  await at('#users .avatar:not([data-photo])');
  await sleep(350);
  ok(!(await card(p)).on, 'em quem não tem foto: some');

  // lista
  await hit('#users .avatar[data-who="Beto"]');
  await sleep(300);
  ok(await p.$eval('#usersPop', (e) => !e.hidden) && !(await modal(p)).on, 'clicar no topo continua abrindo a lista');
  await call(bots[2], 'profile', { avatar: '🐱' });
  await sleep(400);
  ok(!(await card(p)).on, 'com a lista aberta, o cartão do topo não tampa ela');
  await at('#usersPop [data-who="Beto"]');
  await sleep(400);
  k = await card(p);
  const pop = await p.$eval('#usersPop', (e) => e.getBoundingClientRect().left);
  ok(k.on && k.in && k.r[2] <= pop, 'na lista: aparece ao lado, sem tampar os nomes');
  await p.screenshot({ path: OUT + '/f2-lista.png' });
  await hit('#usersPop [data-who="Beto"]');
  await sleep(400);
  let m = await modal(p);
  ok(m.on && m.name === 'Beto' && m.alt === 'Foto de Beto' && m.w >= 380 && Math.abs(m.w - m.h) < 2 && m.in && !(await card(p)).on, 'clicar na foto da lista: abre grande com o nome ' + JSON.stringify(m));
  await p.screenshot({ path: OUT + '/f3-grande.png' });
  await p.keyboard.press('Escape');
  ok(!(await modal(p)).on && await p.$eval('#usersPop', (e) => !e.hidden), 'Esc fecha só a foto, a lista fica');
  await hit('#usersPop [data-who="Caio"]');
  await sleep(300);
  m = await modal(p);
  ok(m.on && m.name === 'Caio' && m.w <= 70, 'foto pequena não é esticada demais: ' + m.w + 'px');
  await p.mouse.click(30, 700);
  ok(!(await modal(p)).on && await p.$eval('#usersPop', (e) => !e.hidden), 'clicar fora fecha a foto, a lista fica');
  await p.focus('#usersPop [data-who="Beto"]');
  await p.keyboard.press('Enter');
  await sleep(200);
  m = await modal(p);
  await p.keyboard.press('Escape');
  ok(m.on && m.name === 'Beto' && await p.evaluate(() => document.activeElement?.dataset.who === 'Beto'), 'teclado: Enter abre, Esc fecha e volta pro lugar');
  ok(await p.$eval('#usersPop .mine .avatar', (e) => !e.hasAttribute('role')), 'a própria linha não vira botão de foto');
  await hit('#usersPop .mine .avatar');
  await sleep(200);
  ok(await p.$eval('#profileModal', (e) => !e.hidden) && !(await modal(p)).on, 'tocar na própria foto continua abrindo a edição');
  await p.keyboard.press('Escape');

  // chat
  await at('#messages .who[data-who="Beto"]');
  await sleep(400);
  k = await card(p);
  ok(k.on && k.name === 'Beto' && k.in, 'chat: mouse no nome mostra a foto, dentro da tela');
  await p.screenshot({ path: OUT + '/f4-chat.png' });
  await hit('#messages .who[data-who="Beto"]');
  await sleep(300);
  ok((await modal(p)).name === 'Beto', 'chat: clicar no nome abre a foto');
  await p.keyboard.press('Escape');
  await p.mouse.move(5, 5);
  // foto que sumiu do servidor
  await p.$eval('#messages .who[data-who="Beto"]', (e) => { e.dataset.photo = '/api/avatar/naoexiste.png'; });
  await hit('#messages .who[data-who="Beto"]');
  await sleep(400);
  ok(!(await modal(p)).on && await p.$eval('#toast', (e) => /não está mais/.test(e.textContent)), 'foto que não existe mais: avisa e fecha');

  let c;
  const tap = async (sel) => { const [x, y] = await c.evaluate((q) => { const e = document.querySelector(q); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); await c.touchscreen.tap(x, y); };
  // celular
  c = await b.newPage();
  await c.emulate(devices['iPhone SE']);
  await c.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await c.$eval('#nameInput', (e) => { e.value = 'Edu'; });
  await c.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);
  await tap('#users');
  await sleep(300);
  await tap('#usersPop [data-who="Beto"]');
  await sleep(400);
  m = await modal(c);
  ok(m.on && m.name === 'Beto' && m.in && m.w >= 280 && !(await card(c)).on, 'celular: tocar na foto da lista abre grande, cabe na tela ' + JSON.stringify(m));
  await c.screenshot({ path: OUT + '/f5-mob.png' });
  await tap('#imgModal');
  await c.evaluate(() => {
    document.querySelector('#usersPop').hidden = true;
    document.querySelectorAll('.mtabs button').forEach((x) => { if (/chat/i.test(x.textContent)) x.click(); });
  });
  await sleep(500);
  await tap('#messages .who[data-who="Beto"]');
  await sleep(300);
  ok((await modal(c)).on && await c.$eval('#messages', (e) => !e.querySelector('.msg.open')), 'celular: tocar no nome no chat abre a foto (sem abrir os botões da mensagem)');
  await tap('#imgModal');
  await sleep(100);
  await tap('#messages .msg[data-id] .txt');
  ok(await c.$eval('#messages', (e) => Boolean(e.querySelector('.msg.open'))), 'celular: tocar no texto ainda abre os botões');
});
