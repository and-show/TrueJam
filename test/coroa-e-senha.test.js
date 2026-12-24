// 👑 Coroa, senha e travas
const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

async function mkBot(name, cid) {
  const s = io(BASE, { reconnection: false });
  s.st = null; s.users = []; s.notices = []; s.msgs = [];
  s.on('state', (x) => (s.st = x));
  s.on('users', (u) => (s.users = u));
  s.on('notice', (m) => s.notices.push(m));
  s.on('chat', (m) => s.msgs.push(m.text));
  s.on('roomToken', (t) => (s.token = t.token));
  s.nm = name; s.cid = cid;
  return s;
}
const join = async (s, room, extra = {}) => {
  const r = await call(s, 'join', { roomId: room, name: s.nm, cid: s.cid, ...extra });
  if (r.ok) { s.st = r.state; s.me = r.me; if (r.token) s.token = r.token; }
  return r;
};

suite('Coroa, senha e travas', { consts: { CROWN_AWAY_MS: 3000 }, trocas: [['\n}, 15 * 1000);', '\n}, 1000);']] }, async ({ ok, servidor, b }) => {
  const room = 'own-' + Date.now().toString(36);
  const ana = await mkBot('Ana', 'anaanaanaanaanaa1');
  const beto = await mkBot('Beto', 'betobetobetobeto2');
  const caio = await mkBot('Caio', 'caiocaiocaiocaio3');

  await join(ana, room);
  ok(ana.me.owner === true && ana.st.settings.owner === 'Ana', 'quem cria a sala fica com a coroa');
  await join(beto, room);
  await join(caio, room);
  await sleep(200);
  ok(beto.users.filter((u) => u.owner).map((u) => u.name).join() === 'Ana', 'os outros veem a 👑 só na Ana');
  ok(!beto.users.some((u) => 'key' in u && u.key) && !beto.users.some((u) => u.joinedAt), 'a chave do aparelho não vaza na lista');

  // não-dono não mexe nas configurações
  ok((await call(beto, 'roomSettings', { password: 'x' })).error, 'quem não tem a coroa não põe senha');
  ok((await call(beto, 'giveCrown', { target: beto.id })).error, 'quem não tem a coroa não passa a coroa');

  // 🔒 senha
  let r = await call(ana, 'roomSettings', { password: '  segredo123 ' });
  await sleep(200);
  ok(r.ok && beto.st.settings.hasPassword && beto.msgs.some((m) => /🔒 Ana colocou senha/.test(m)), 'Ana põe senha e o chat avisa');
  ok(/^[a-f0-9]{40}$/.test(caio.token || '') && caio.token !== beto.token, 'quem já estava na sala ganha um passe (um por aparelho)');
  ok(!JSON.stringify(beto.st).includes('segredo') && !JSON.stringify(beto.st.settings).includes('salt'), 'a senha não vai pros outros');
  const dani = await mkBot('Dani', 'danidanidanidani4');

  r = await join(dani, room);
  ok(r.needPassword && /tem senha/.test(r.error), 'entrar sem senha: pede a senha');
  r = await join(dani, room, { password: 'errada' });
  ok(r.needPassword && /errada/.test(r.error), 'senha errada: recusa');
  r = await join(dani, room, { password: 'segredo123' });
  ok(r.ok, 'senha certa: entra');
  // Ana reconecta (outro socket, mesmo aparelho) sem senha
  const ana2 = await mkBot('Ana', 'anaanaanaanaanaa1');

  ok((await join(ana2, room)).ok, 'quem tem a coroa entra sem digitar a senha');
  ana2.close();
  await sleep(200);
  // limite de tentativas
  const eve = await mkBot('Eve', 'eveeveeveeveevee5');

  let last;
  for (let i = 0; i < 7; i++) last = await join(eve, room, { password: 'chute' + i });
  ok(/Muitas tentativas/.test(last.error), 'chutar senha: trava depois de 6 tentativas');
  dani.close();
  await sleep(200);

  // música tocando pra testar as travas
  await call(ana, 'add', { input: 'dQw4w9WgXcQ' });
  await call(beto, 'add', { input: 'kJQP7kiw5Fk' });
  await call(ana, 'add', { input: 'OPf0YbXqDm0' });
  await call(beto, 'add', { input: 'fJ9rUzIMcZQ' });
  await sleep(400);

  // trava do player
  r = await call(ana, 'roomSettings', { locks: { player: true } });
  await sleep(200);
  ok(r.ok && beto.st.settings.locks.player && beto.msgs.some((m) => /travou: só quem tem a coroa pode dar play/.test(m)), 'trava o player e avisa no chat');
  const playing = beto.st.playing;
  beto.emit('pause');
  await sleep(300);
  ok(beto.st.playing === playing && beto.notices.some((m) => /Só quem tem a coroa 👑 \(Ana\) pode dar play/.test(m)), 'Beto não pausa: ' + beto.notices.at(-1));
  beto.emit('seek', { time: 100 });
  await sleep(300);
  ok(beto.st.position < 50, 'Beto não avança a música');
  ana.emit('pause');
  await sleep(300);
  ok(beto.st.playing === false, 'Ana pausa');
  ana.emit('play');
  await sleep(300);

  // trava do pular
  await call(ana, 'roomSettings', { locks: { skip: true } });
  r = await call(beto, 'skip');
  ok(/Só quem tem a coroa/.test(r.error || ''), 'Beto não pula (nem vota)');
  const cur = ana.st.current.title;
  r = await call(ana, 'skip');
  await sleep(300);
  ok(r.skipped && beto.st.current.title !== cur && beto.msgs.some((m) => /👑 Ana pulou/.test(m)), 'Ana pula na hora, sem votação (3 pessoas na sala)');
  r = await call(beto, 'playNow', { uid: beto.st.queue[0].uid });
  ok(/Só quem tem a coroa/.test(r.error || ''), 'Beto não usa "tocar agora"');

  // trava da fila
  await call(ana, 'roomSettings', { locks: { queue: true } });
  await sleep(200);
  const order = beto.st.queue.map((q) => q.uid).join();
  beto.emit('shuffle');
  beto.emit('moveNext', { uid: beto.st.queue.at(-1).uid });
  let reverted = false;
  beto.once('state', () => (reverted = true));
  beto.emit('move', { uid: beto.st.queue[0].uid, to: 5 });
  await sleep(400);
  ok(beto.st.queue.map((q) => q.uid).join() === order && reverted, 'Beto não embaralha nem reordena (e a tela dele desfaz o arrasto)');
  const anaItem = beto.st.queue.find((q) => q.addedBy === 'Ana');
  const betoItem = beto.st.queue.find((q) => q.addedBy === 'Beto');
  r = await call(beto, 'remove', { uid: anaItem.uid });
  ok(/Só quem tem a coroa/.test(r.error || ''), 'Beto não tira música da Ana');
  r = await call(beto, 'remove', { uid: betoItem.uid });
  ok(r.ok, 'Beto tira a própria música');
  ok((await call(beto, 'undoRemove', { uid: betoItem.uid })).ok, 'e pode desfazer');
  ok(/Só quem tem a coroa/.test((await call(beto, 'setMode', { fair: true })).error || ''), 'Beto não muda os modos');
  ok(/Só quem tem a coroa/.test((await call(beto, 'game', { action: 'start' })).error || ''), 'Beto não começa o jogo');
  ok((await call(beto, 'add', { input: 'JGwWNGJdvx8' })).ok, 'Beto ainda adiciona música');

  // Ana sai: as travas param de valer
  ana.close();
  await sleep(400);
  ok(beto.st.settings.ownerHere === false, 'Ana saiu: a sala sabe que a coroa está fora');
  beto.emit('pause');
  await sleep(300);
  ok(beto.st.playing === false, 'com a coroa fora, as travas não valem (Beto pausou)');
  // depois de CROWN_AWAY_MS (3s no teste), a coroa vai pra quem está há mais tempo: Beto
  await sleep(5000);
  ok(caio.users.find((u) => u.owner)?.name === 'Beto' && caio.msgs.some((m) => /👑 Beto ficou com a coroa da sala \(Ana saiu faz um tempo\)/.test(m)), 'coroa passou pro Beto (há mais tempo na sala)');
  // Ana volta: não tem mais coroa, mas a senha é dela? precisa da senha
  const ana3 = await mkBot('Ana', 'anaanaanaanaanaa1');

  r = await join(ana3, room);
  ok(r.needPassword, 'Ana sem a coroa agora precisa da senha também');
  r = await join(ana3, room, { password: 'segredo123' });
  ok(r.ok && !r.me.owner, 'Ana entra com a senha, sem a coroa');

  // passar a coroa
  r = await call(beto, 'giveCrown', { target: caio.id });
  await sleep(200);
  ok(r.ok && caio.users.find((u) => u.owner)?.name === 'Caio' && caio.msgs.some((m) => /👑 Beto passou a coroa da sala pra Caio/.test(m)), 'Beto passa a coroa pro Caio');
  // troca de nome acompanha
  await call(caio, 'profile', { name: 'Caião' });
  await sleep(200);
  ok(beto.st.settings.owner === 'Caião', 'trocar o nome: a coroa acompanha');

  // ---------------- servidor reinicia ----------------
  const restoreOf = (s, wasOwner) => ({ current: s.st.current, queue: s.st.queue, history: s.st.history, playing: s.st.playing, position: 10, room: { wasOwner, locks: s.st.settings.locks, password: 'segredo123' } });
  const snapB = restoreOf(beto, false);
  const snapC = restoreOf(caio, true);
  await servidor.stop();
  await sleep(800);
  await servidor.start();
  const beto2 = await mkBot('Beto', 'betobetobetobeto2');
  const caio2 = await mkBot('Caião', 'caiocaiocaiocaio3');

  r = await join(beto2, room, { restore: snapB });
  ok(r.ok && r.state.settings.locks.queue && r.state.settings.hasPassword && !r.state.settings.owner, 'reiniciou: Beto volta primeiro, sala volta com senha e travas, coroa esperando o dono');
  const fred0 = await mkBot('Fred', 'fredfredfredfred6');

  ok((await join(fred0, room, { token: caio.token })).needPassword, 'passe de outro aparelho não serve');
  r = await join(caio2, room, { restore: { ...snapC, room: { ...snapC.room, password: undefined } }, token: caio.token });
  await sleep(200);
  ok(r.ok && r.me.owner && beto2.st.settings.owner === 'Caião', 'Caião não sabe a senha, mas volta com o passe e pega a coroa de volta');
  const oldTok = beto.token;
  await call(caio2, 'roomSettings', { password: 'nova456' });
  const beto3 = await mkBot('Beto', 'betobetobetobeto2');

  ok((await join(beto3, room, { token: oldTok })).needPassword, 'trocou a senha: passe antigo não serve mais');
  ok(/^[a-f0-9]{40}$/.test(beto2.token || '') && beto2.token !== oldTok, 'quem está na sala ganha passe novo');
  await call(caio2, 'roomSettings', { password: 'segredo123' });
  const fred = await mkBot('Fred', 'fredfredfredfred6');

  ok((await join(fred, room)).needPassword, 'e a senha continua valendo');

  // ---------------- telas ----------------
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  p.on('dialog', (d) => d.accept());
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.type('#nameInput', 'Gabi');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(800);
  ok(await p.$eval('#pwModal', (e) => !e.hidden) && await p.$eval('#pwErr', (e) => e.hidden), 'tela pede a senha (sem erro ainda)');
  await p.screenshot({ path: OUT + '/own-pw.png' });
  await p.type('#pwJoin', 'nada');
  await p.keyboard.press('Enter');
  await sleep(600);
  ok(await p.$eval('#pwErr', (e) => !e.hidden && /errada/.test(e.textContent)), 'senha errada: mostra o erro');
  await p.$eval('#pwJoin', (e) => { e.value = ''; });
  await p.type('#pwJoin', 'segredo123');
  await p.keyboard.press('Enter');
  await sleep(1000);
  ok(await p.$eval('#pwModal', (e) => e.hidden) && await p.evaluate((rm) => localStorage.getItem('tj:pw:' + rm) === 'segredo123', room), 'senha certa: entra e lembra a senha');
  ok(await p.$eval('#roomSetBtn', (e) => e.textContent === '🔒'), 'ícone 🔒 do lado do código da sala');
  ok(await p.evaluate(() => document.body.classList.contains('lock-queue')), 'fila travada aparece apagadinha pra quem não tem a coroa');
  await p.click('#roomSetBtn');
  await sleep(200);
  ok(await p.$eval('#roomOwner', (e) => /Coroa: Caião/.test(e.textContent)) && await p.$eval('#pwForm', (e) => e.hidden) && await p.$$eval('[data-lock]', (a) => a.every((c) => c.disabled)), 'quem não tem a coroa vê as opções, mas não muda');
  await p.click('#roomClose');
  // recarregar: entra direto com a senha guardada
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(300);
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1000);
  ok(await p.$eval('#pwModal', (e) => e.hidden) && await p.$eval('#app', (e) => !e.hidden), 'voltando depois: entra sem digitar a senha');

  // dono pela tela: cria sala, põe senha, trava, passa a coroa
  const q = await b.newPage();
  await q.setViewport({ width: 1280, height: 900 });
  q.on('dialog', (d) => d.accept());
  await q.goto(BASE, { waitUntil: 'domcontentloaded' });
  await q.$eval('#nameInput', (e) => { e.value = ''; });
  await q.type('#nameInput', 'Hugo');
  await q.$eval('#createBtn', (e) => e.click());
  await sleep(1000);
  const room2 = await q.$eval('#roomCode', (e) => e.textContent);
  await q.click('#roomSetBtn');
  await sleep(200);
  ok(await q.$eval('#roomOwner', (e) => /Coroa: Hugo \(você\)/.test(e.textContent)) && await q.$eval('#pwForm', (e) => !e.hidden), 'quem criou vê "(você)" e o campo de senha');
  await q.type('#pwSet', 'festa');
  await q.click('#pwSave');
  await sleep(500);
  ok(await q.$eval('#pwClear', (e) => !e.hidden) && await q.$eval('#roomSetBtn', (e) => e.textContent === '🔒'), 'senha posta pela tela');
  await q.click('[data-lock="player"]');
  await sleep(400);
  const ivo = await mkBot('Ivo', 'ivoivoivoivoivoi7');

  ok((await join(ivo, room2, { password: 'festa' })).ok && ivo.st.settings.locks.player, 'trava ligada pela tela vale no servidor');
  await q.screenshot({ path: OUT + '/own-modal.png' });
  await q.click('#roomClose');
  await sleep(300);
  await q.click('#users');
  await sleep(200);
  ok(await q.$$eval('#usersPop .crown', (a) => a.length) === 1 && await q.$$eval('#usersPop [data-crown]', (a) => a.length) === 1, 'lista: 👑 no Hugo e botão de passar a coroa no Ivo');
  await q.screenshot({ path: OUT + '/own-users.png' });
  await q.click('#usersPop [data-crown]');
  await sleep(500);
  ok(ivo.users.find((u) => u.owner)?.name === 'Ivo', 'passou a coroa pela tela (com confirmação)');
  ok(await q.evaluate(() => document.body.classList.contains('lock-player')), 'agora o player fica travado pro Hugo');
  await q.click('#roomSetBtn');
  await sleep(200);
  ok(await q.$eval('#pwForm', (e) => e.hidden), 'Hugo não vê mais o campo de senha');

  // celular: janela cabe
  const m = await b.newPage();
  await m.emulate(devices['iPhone SE']);
  await m.goto(`${BASE}/room/${room2}`, { waitUntil: 'domcontentloaded' });
  await m.evaluate((rm) => localStorage.setItem('tj:pw:' + rm, 'festa'), room2);
  await m.$eval('#nameInput', (e) => { e.value = ''; });
  await m.type('#nameInput', 'Juca');
  await m.$eval('#joinBtn', (e) => e.click());
  await sleep(1000);
  await m.click('#roomSetBtn');
  await sleep(300);
  const fit = await m.$eval('.room-sheet', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
  ok(fit, 'celular: janela da sala cabe na tela');
  await m.screenshot({ path: OUT + '/own-mob.png' });
});
