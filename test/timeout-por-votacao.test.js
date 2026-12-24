// Timeout por votação. Rodar com a cópia do servidor com TIMEOUT_MS=8s e KICK_VOTE_MS=5s.
const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

async function bot(room, name, cid) {
  const s = io();
  s.users = []; s.state = null; s.notices = []; s.chat = [];
  s.on('users', (u) => (s.users = u));
  s.on('state', (st) => (s.state = st));
  s.on('notice', (m) => s.notices.push(m));
  s.on('chat', (m) => s.chat.push(m.text));
  const r = await call(s, 'join', { roomId: room, name, cid });
  s.me = r.me; s.state = r.state;
  return s;
}

suite('Timeout por votação', { consts: { TIMEOUT_MS: 8000, KICK_VOTE_MS: 5000 } }, async ({ ok, b }) => {
  // --- sala com 2 pessoas: não dá ---
  const r2 = 'k2-' + Date.now().toString(36);
  const x = await bot(r2, 'X', 'xxxxxxxxxxxxxxxxxxxx'); const y = await bot(r2, 'Y', 'yyyyyyyyyyyyyyyyyyyy');
  const e2 = await call(x, 'kickVote', { target: y.me.id });
  ok(e2.error && /3 pessoas/.test(e2.error), 'com 2 pessoas não abre votação: ' + e2.error);
  ok(!('key' in y.me) && x.users.every((u) => !('key' in u)), 'chave do aparelho não vai pros outros');
  const self = await call(x, 'kickVote', { target: x.me.id });
  ok(self.error, 'não dá pra votar em si mesmo');

  // --- sala com Ana (navegador) + Beto, Caio, Duda ---
  const room = 'kick-' + Date.now().toString(36);
  const beto = await bot(room, 'Beto', 'betobetobetobetobeto');
  const caio = await bot(room, 'Caio', 'caiocaiocaiocaiocaio');
  const duda = await bot(room, 'Duda', 'dudadudadudadudaduda');

  await call(beto, 'add', { input: 'dQw4w9WgXcQ' });

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1500);

  // Ana abre a votação contra o Beto pela lista
  await p.click('#users');
  await sleep(200);
  const kickBtns = await p.$$eval('[data-kick]', (a) => a.length);
  ok(kickBtns === 3, `botão ⏳ em cada outra pessoa (${kickBtns})`);
  await p.click(`[data-kick="${beto.me.id}"]`);
  await sleep(600);
  ok(caio.state.kick && caio.state.kick.targetName === 'Beto' && caio.state.kick.votes === 1 && caio.state.kick.needed === 2, 'votação aberta: 1/2 (maioria de Ana, Caio, Duda)');
  ok(await p.$eval('#kickBar', (e) => !e.hidden && e.textContent.includes('Beto') && e.textContent.includes('1/2')), 'barra da votação aparece pra Ana');
  ok(await p.$eval('#kickBtn', (e) => e.textContent === 'Tirar meu voto'), 'Ana vê "Tirar meu voto"');
  ok(beto.state.kick.target === beto.me.id, 'Beto fica sabendo que é o alvo');
  const other = await call(caio, 'kickVote', { target: duda.me.id });
  ok(other.error && /rolando/.test(other.error), 'só uma votação por vez');
  await p.screenshot({ path: OUT + '/k1-vote.png' });

  await call(caio, 'kickVote', { target: beto.me.id });
  await sleep(500);
  const b1 = caio.users.find((u) => u.name === 'Beto');
  ok(b1.timeoutUntil > Date.now(), 'Caio votou → Beto levou timeout');
  ok(!caio.state.kick, 'votação fecha');
  ok(await p.$eval('#kickBar', (e) => e.hidden), 'barra some');

  // Beto não mexe em nada
  const ad = await call(beto, 'add', { input: 'fJ9rUzIMcZQ' });
  ok(ad.error && /timeout/.test(ad.error), 'Beto não adiciona: ' + ad.error);
  beto.emit('chat', { text: 'ei' });
  beto.emit('pause');
  await sleep(400);
  ok(beto.notices.length >= 2 && caio.chat.every((t) => t !== 'ei'), 'chat e pause do Beto barrados com aviso');
  ok(caio.state.playing, 'música continua tocando');
  const kv = await call(beto, 'kickVote', { target: caio.me.id });
  ok(kv.error, 'Beto não abre votação');
  ok(caio.state.skip.needed === 2, `pular agora precisa de ${caio.state.skip.needed} (Beto não conta)`);
  await p.click('#users');
  await sleep(200);
  ok(await p.$eval('#usersPop', (e) => /timeout 0:0\d/.test(e.textContent) && e.querySelector('.avatar.to')), 'lista mostra Beto de timeout com contagem');
  ok(await p.$$eval('[data-kick]', (a) => a.length) === 2, 'Beto some das opções de voto');
  await p.screenshot({ path: OUT + '/k2-list.png' });
  await p.click('#users');

  // sair e voltar não adianta
  beto.close();
  const beto2 = await bot(room, 'Beto', 'betobetobetobetobeto');
  ok(beto2.me.timeoutUntil > Date.now(), 'Beto saiu e voltou: continua de timeout');
  await sleep(8500);
  const ad2 = await call(beto2, 'add', { input: 'fJ9rUzIMcZQ' });
  ok(ad2.ok, 'timeout acabou: Beto volta a adicionar');
  ok(caio.chat.some((t) => /Beto saiu do timeout/.test(t)), 'chat avisa que acabou');

  // votação contra a Ana (navegador)
  await call(caio, 'kickVote', { target: await p.evaluate(() => null) || (caio.users.find((u) => u.name === 'Ana').id) });
  await sleep(500);
  ok(await p.$eval('#kickBar', (e) => !e.hidden && e.classList.contains('mine') && e.textContent.includes('te dar timeout')), 'Ana vê que estão votando contra ela');
  ok(await p.$eval('#kickBtn', (e) => e.hidden), 'Ana não tem botão de votar em si');
  await call(duda, 'kickVote', { target: caio.users.find((u) => u.name === 'Ana').id });
  await sleep(700);
  ok(await p.evaluate(() => document.body.classList.contains('timed-out')), 'Ana de timeout: tela trava os controles');
  ok(await p.$eval('#chatInput', (e) => e.disabled) && await p.$eval('#playBtn', (e) => e.disabled), 'chat e play desabilitados');
  ok(await p.$eval('#volume', (e) => !e.disabled && getComputedStyle(e).pointerEvents !== 'none'), 'volume continua funcionando');
  ok(await p.$eval('#timeoutBar', (e) => !e.hidden && /timeout por 0:0\d/.test(e.textContent)), 'aviso com o tempo que falta');
  await p.screenshot({ path: OUT + '/k3-me.png' });
  await sleep(8500);
  ok(await p.evaluate(() => !document.body.classList.contains('timed-out')) && await p.$eval('#chatInput', (e) => !e.disabled), 'acabou: Ana volta ao normal');

  // votação que não passa, cancelamento e espera
  await call(caio, 'kickVote', { target: duda.me.id });
  const can = await call(caio, 'kickVote', { target: duda.me.id });
  ok(can.cancelled && !caio.state.kick, 'tirar o único voto cancela a votação');
  await call(caio, 'kickVote', { target: duda.me.id });
  await sleep(5600);
  ok(!caio.state.kick && caio.chat.some((t) => /não passou/.test(t)), 'votação expira e não passa');
  const cd = await call(beto2, 'kickVote', { target: duda.me.id });
  ok(cd.error && /Espera/.test(cd.error), JSON.stringify(cd) + ' espera antes de outra votação contra a mesma pessoa');

  // celular
  const m = await b.newPage();
  await m.emulate(devices['iPhone 13']);
  await m.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await m.type('#nameInput', 'Eva');
  await m.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);
  ok((await call(duda, 'kickVote', { target: beto2.me.id })).ok, 'Duda abre outra votação');
  await m.waitForSelector('#kickBar', { visible: true, timeout: 4000 });
  const fit = await m.$eval('#kickBar', (e) => e.getBoundingClientRect().right <= innerWidth + 1);
  ok(fit, 'barra cabe no celular');
  await m.screenshot({ path: OUT + '/k4-mob.png' });
});
