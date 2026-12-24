const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

async function bot(name, cid, room, extra = {}) {
  const s = io();
  s.msgs = [];
  s.on('chat', (m) => s.msgs.push(m.text));
  s.r = await call(s, 'join', { roomId: room, name, cid, ...extra });
  return s;
}

suite('Salas abertas', {}, async ({ ok, b }) => {
  const t = Date.now().toString(36);
  const a = await bot('Ana', 'anaanaanaanaanaa1', 'pub-' + t);
  const a2 = await bot('Beto', 'betobetobetobeto2', 'pub-' + t);
  const c = await bot('Caio', 'caiocaiocaiocaio3', 'senha-' + t);
  const d = await bot('Dani', 'danidanidanidani4', 'priv-' + t);
  await call(a, 'add', { input: 'dQw4w9WgXcQ' });
  await call(d, 'add', { input: 'kJQP7kiw5Fk' });
  ok((await call(a2, 'roomSettings', { public: true })).error, 'quem não tem a coroa não abre a sala');
  let r = await call(a, 'roomSettings', { public: true });
  await sleep(200);
  ok(r.ok && a2.msgs.some((m) => /🌐 Ana abriu a sala/.test(m)), 'abrir a sala avisa no chat');
  await call(c, 'roomSettings', { public: true, password: 'xyz' });

  let api = await fetch(BASE + '/api/rooms').then((x) => x.json());
  const ids = api.rooms.map((x) => x.id);
  ok(ids.includes('pub-' + t) && ids.includes('senha-' + t) && !ids.includes('priv-' + t), 'API lista só as públicas: ' + ids.join(', '));
  ok(api.rooms[0].id === 'pub-' + t && api.rooms[0].people === 2 && /Rick Astley/.test(api.rooms[0].now), 'a mais cheia primeiro, com o que está tocando');
  ok(api.rooms.find((x) => x.id === 'senha-' + t).locked === true, 'sala com senha aparece com 🔒');
  const raw = JSON.stringify(api);
  ok(!/Ana|Beto|Caio|anaana|xyz/.test(raw), 'não mostra nome de ninguém nem a senha');

  // tela inicial
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(800);
  ok(await p.$eval('#openRooms', (e) => !e.hidden) && await p.$$eval('#openList [data-room]', (a) => a.length) >= 2, 'tela inicial mostra as salas abertas');
  ok(await p.$$eval('#openList [data-room]', (a) => a.some((x) => /🔒 com senha/.test(x.textContent))), 'com o cadeado na de senha');
  await p.screenshot({ path: OUT + '/open-landing.png' });
  // sem nome: pede o nome
  await p.click(`#openList [data-room="pub-${t}"]`);
  await sleep(200);
  ok(await p.$eval('#landingError', (e) => /nome/.test(e.textContent)) && await p.$eval('#app', (e) => e.hidden), 'clicar sem nome: pede o nome');
  await p.type('#nameInput', 'Eva');
  await p.click(`#openList [data-room="pub-${t}"]`);
  await sleep(1200);
  ok(await p.$eval('#roomCode', (e) => e.textContent) === 'pub-' + t && await p.$eval('#app', (e) => !e.hidden), 'clicar entra na sala');
  api = await fetch(BASE + '/api/rooms').then((x) => x.json());
  ok(api.rooms.find((x) => x.id === 'pub-' + t).people === 3, 'contador sobe pra 3');
  // a sala com senha pede a senha
  const q = await b.newPage();
  await q.setViewport({ width: 1280, height: 900 });
  await q.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(800);
  await q.$eval('#nameInput', (e) => { e.value = ''; });
  await q.type('#nameInput', 'Fred');
  await q.click(`#openList [data-room="senha-${t}"]`);
  await sleep(1000);
  ok(await q.$eval('#pwModal', (e) => !e.hidden), 'entrar na sala com senha: pede a senha');

  // dono liga pela tela
  const o = await b.newPage();
  await o.setViewport({ width: 1280, height: 900 });
  await o.goto(BASE, { waitUntil: 'domcontentloaded' });
  await o.$eval('#nameInput', (e) => { e.value = ''; });
  await o.type('#nameInput', 'Gabi');
  await o.$eval('#createBtn', (e) => e.click());
  await sleep(1000);
  const gid = await o.$eval('#roomCode', (e) => e.textContent);
  await o.click('#roomSetBtn');
  await sleep(200);
  ok(await o.$eval('#pubToggle', (e) => !e.checked && !e.disabled), 'quem tem a coroa vê a opção desligada');
  await o.click('#pubToggle');
  await sleep(500);
  api = await fetch(BASE + '/api/rooms').then((x) => x.json());
  ok(api.rooms.some((x) => x.id === gid && x.now === ''), 'ligou pela tela: aparece (ainda sem música)');
  await o.screenshot({ path: OUT + '/open-modal.png' });
  await o.click('#pubToggle');
  await sleep(500);
  api = await fetch(BASE + '/api/rooms').then((x) => x.json());
  ok(!api.rooms.some((x) => x.id === gid), 'desligou: some da lista');
  // jogo não entrega a música
  await call(a, 'add', { input: 'OPf0YbXqDm0' });
  const ga = await call(a, 'game', { action: 'start' });
  await sleep(300);
  api = await fetch(BASE + '/api/rooms').then((x) => x.json());
  const g = api.rooms.find((x) => x.id === 'pub-' + t);
  ok(!ga.ok || (/Adivinha/.test(g.now) && !g.thumb), 'durante o jogo não mostra a música: ' + (ga.ok ? g.now : ga.error));
  // vazia some
  for (const s of [a, a2]) s.close();
  await p.close();
  await sleep(500);
  api = await fetch(BASE + '/api/rooms').then((x) => x.json());
  ok(!api.rooms.some((x) => x.id === 'pub-' + t), 'sala vazia some da lista');
  // celular
  const m = await b.newPage();
  await m.emulate(devices['iPhone SE']);
  await m.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(800);
  const w = await m.$eval('#openList', (e) => e.scrollWidth <= e.clientWidth + 1);
  ok(w, 'celular: lista cabe sem rolar pro lado');
  await m.screenshot({ path: OUT + '/open-mob.png', fullPage: true });
});
