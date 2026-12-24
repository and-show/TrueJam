const { suite, sleep, call, io } = require('./apoio');

suite('Fila justa, status e rádio', { navegador: false }, async ({ ok }) => {
  let out = '';
  await sleep(1500);
  const mk = async (name) => {
    const s = io();
    s.lastState = null;
    s.lastUsers = null;
    s.chat = [];
    s.on('state', (st) => (s.lastState = st));
    s.on('users', (u) => (s.lastUsers = u));
    s.on('chat', (m) => s.chat.push(m.text));
    const r = await call(s, 'join', { roomId: 'modes-room', name });
    s.lastState = r.state;
    return s;
  };
  const ana = await mk('Ana');
  const beto = await mk('Beto');
  const cris = await mk('Cris');

  // --- fila justa ---
  for (const id of ['dQw4w9WgXcQ', 'jNQXAC9IVRw', 'CnL3BTrff7s', 'uYSPeXwsuns']) await call(ana, 'add', { input: id });
  await call(beto, 'add', { input: 'kJQP7kiw5Fk' });
  await call(beto, 'add', { input: 'fJ9rUzIMcZQ' });
  await sleep(300);
  const by = (st) => st.queue.map((q) => q.addedBy[0]).join('');
  ok(by(ana.lastState) === 'AAABB', 'sem fila justa: ' + by(ana.lastState) + ' (tocando: Ana)');
  const r1 = await call(beto, 'setMode', { fair: true });
  await sleep(200);
  ok(r1.ok && ana.lastState.fair === true, 'fila justa ligada e todos veem fair=true');
  ok(by(ana.lastState) === 'BABAA', 'reordenou intercalando (Ana já está tocando): ' + by(ana.lastState));
  await call(cris, 'add', { input: 'OPf0YbXqDm0' });
  await sleep(200);
  ok(by(ana.lastState) === 'BCABAA', 'Cris entrou na 1ª rodada: ' + by(ana.lastState));
  await call(cris, 'add', { input: 'RgKAFK5djSk', next: true });
  await sleep(200);
  ok(by(ana.lastState)[0] === 'C', '"tocar a seguir" fura a fila mesmo com fila justa');
  ok(ana.chat.some((t) => t.includes('ligou a fila justa')), 'aviso no chat');

  // --- status ---
  ana.emit('status', { s: 'mute' });
  beto.emit('status', { s: 'ok' });
  cris.emit('status', { s: 'hacker' });
  await sleep(300);
  const st = Object.fromEntries(ana.lastUsers.map((u) => [u.name, u.status]));
  ok(st.Ana === 'mute' && st.Beto === 'ok' && st.Cris === 'sync', 'status de cada um: ' + JSON.stringify(st));

  // --- rádio ---
  await call(ana, 'setMode', { fair: false });
  // esvazia a fila
  for (const q of [...ana.lastState.queue]) await call(ana, 'remove', { uid: q.uid });
  await sleep(200);
  ok(ana.lastState.queue.length === 0, 'fila esvaziada (tocando: ' + ana.lastState.current.title.slice(0, 30) + ')');
  const r2 = await call(ana, 'setMode', { radio: true });
  ok(r2.ok && !r2.noSeed, 'rádio ligado');
  let waited = 0;
  while (!ana.lastState.queue.length && waited < 15000) { await sleep(300); waited += 300; }
  const q = ana.lastState.queue;
  ok(q.length > 0 && q.every((x) => x.addedBy === '📻 Rádio'), `rádio adicionou ${q.length} músicas`);
  ok(q.every((x) => x.duration >= 60 && x.duration <= 600), 'todas entre 1 e 10 min');
  ok(ana.chat.some((t) => t.startsWith('📻 Rádio:')), 'aviso no chat: ' + ana.chat.find((t) => t.startsWith('📻 Rádio:')));
  // música de gente entra antes das do rádio
  await call(beto, 'add', { input: 'kJQP7kiw5Fk' });
  await sleep(200);
  ok(ana.lastState.queue[0].addedBy === 'Beto', 'música do Beto entrou na frente das do rádio');

});
