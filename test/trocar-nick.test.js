const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

async function bot(room, name) {
  const s = io();
  s.users = []; s.state = null; s.chat = [];
  s.on('users', (u) => (s.users = u));
  s.on('state', (st) => (s.state = st));
  s.on('chat', (m) => s.chat.push(m.text));
  const r = await call(s, 'join', { roomId: room, name });
  s.me = r.me; s.state = r.state;
  return s;
}

suite('Trocar o nick sem sair', {}, async ({ ok, b }) => {
  const room = 'ren-' + Date.now().toString(36);
  const beto = await bot(room, 'Beto');
  await call(beto, 'add', { input: 'dQw4w9WgXcQ' });

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.setItem('tj:name', ''));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(400);
  // na tela inicial a janela não mostra o campo de nome (ele já está lá na tela)
  await p.click('#landingAvatar');
  ok(await p.$eval('#profileNameRow', (e) => e.hidden), 'tela inicial: janela sem campo de nome');
  await p.click('#profileCancel');
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1500);
  await p.evaluate(() => { document.querySelector('#addInput').value = 'https://youtu.be/fJ9rUzIMcZQ'; });
  await p.$eval('#addForm', (f) => f.requestSubmit());
  await sleep(2000);
  ok(await p.$eval('#queue', (e) => e.textContent.includes('por Ana')), 'música da Ana na fila');

  // clicar na própria linha abre a janela com o nome selecionado
  await p.click('#users');
  await sleep(200);
  ok(await p.$eval('#usersPop', (e) => e.textContent.includes('Mudar nome, avatar e cor')), 'botão diz "Mudar nome, avatar e cor"');
  await p.click('[data-editname]');
  await sleep(200);
  ok(await p.$eval('#profileNameRow', (e) => !e.hidden) && await p.$eval('#profileNameInput', (e) => e.value === 'Ana' && document.activeElement === e),
    'sala: janela abre com o campo de nome preenchido e focado');
  // vazio não salva
  await p.$eval('#profileNameInput', (e) => { e.value = ''; });
  await p.click('#profileSave');
  await sleep(300);
  ok(await p.$eval('#profileModal', (e) => !e.hidden) && await p.$eval('#toast', (e) => e.textContent.includes('vazio')), 'nome vazio: não salva e avisa');
  await p.type('#profileNameInput', 'Aninha');
  ok(await p.$eval('#profileName', (e) => e.textContent.includes('Aninha')) && await p.$eval('#petGrid', (e) => e.childElementCount === 13), 'prévia acompanha o nome digitado');
  await p.screenshot({ path: OUT + '/r1-modal.png' });
  await p.keyboard.press('Enter');
  await sleep(800);
  ok(await p.$eval('#profileModal', (e) => e.hidden) && await p.$eval('#toast', (e) => e.textContent.includes('Agora você é Aninha')), 'Enter salva: "Agora você é Aninha"');
  ok(beto.users.some((u) => u.name === 'Aninha') && !beto.users.some((u) => u.name === 'Ana'), 'os outros veem o nome novo');
  ok(beto.chat.includes('Ana agora é Aninha'), 'chat avisa "Ana agora é Aninha"');
  ok(beto.state.queue.some((q) => q.addedBy === 'Aninha') && !beto.state.queue.some((q) => q.addedBy === 'Ana'), 'música da fila passou pro nome novo');
  ok(await p.$eval('#queue', (e) => e.textContent.includes('por Aninha')), 'fila na tela: "por Aninha"');
  ok(await p.evaluate(() => localStorage.getItem('tj:name')) === 'Aninha', 'nome novo salvo pra próxima vez');
  bot2: {
    // mensagens no chat saem com o nome novo
    await p.type('#chatInput', 'oi');
    await p.keyboard.press('Enter');
    await sleep(500);
  }
  ok(await p.$eval('#messages', (e) => [...e.querySelectorAll('.who')].some((w) => w.textContent === 'Aninha')), 'chat usa o nome novo');

  // servidor: nome do rádio, limite e nome repetido
  const rr = await call(beto, 'profile', { name: '📻 Rádio' });
  ok(rr.error && /rádio/.test(rr.error), 'não deixa usar o nome do rádio');
  const j = await bot(room, '📻 Rádio');
  ok(j.me.name === 'Anônimo', 'entrar com o nome do rádio vira "Anônimo"');
  const names = [];
  for (const n of ['B1', 'B2', 'B3', 'B4']) names.push(await call(beto, 'profile', { name: n }));
  ok(names.slice(0, 3).every((r) => r.ok) && names[3].error, 'limite de 3 trocas por minuto: ' + names[3].error);
  const same = await call(beto, 'profile', { name: 'B3', avatar: '🐸' });
  ok(same.ok && same.me.avatar === '🐸', 'mudar só o avatar não gasta troca de nome');

  const c1 = await bot(room, 'Caio'); const c2 = await bot(room, 'Caio');
  await call(c1, 'add', { input: 'kJQP7kiw5Fk' });
  await call(c2, 'profile', { name: 'Caio2' });
  await sleep(300);
  ok(c1.state.queue.some((q) => q.addedBy === 'Caio'), 'dois "Caio": quem trocou não leva a música do outro');

  const legacy = await call(c1, 'profile', { avatar: '🦊' });
  ok(legacy.ok && legacy.me.name === 'Caio', 'sem campo de nome: nome não muda');

  // reload: tela inicial já vem com o nome novo
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(400);
  ok(await p.$eval('#nameInput', (e) => e.value) === 'Aninha', 'recarregando, a tela inicial já vem com "Aninha"');

  // celular
  const m = await b.newPage();
  await m.emulate(devices['iPhone 13']);
  await m.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await m.type('#nameInput', 'Eva');
  await m.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);
  await m.$eval('#users', (e) => e.click());
  await sleep(300);
  await m.$eval('[data-editname]', (e) => e.click());
  await sleep(300);
  const fit = await m.$eval('.profile-sheet', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.right <= innerWidth; });
  ok(fit, 'janela com o campo de nome cabe no celular');
  await m.screenshot({ path: OUT + '/r2-mob.png' });
});
