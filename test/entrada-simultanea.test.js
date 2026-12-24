// Quem entra bem na hora em que algo muda na sala tem que ver a versão nova, não a velha
const { suite, sleep, call, io, BASE } = require('./apoio');

suite('Entrar bem na hora de uma mudança', { trocas: [["socket.on('ping-time', (cb) => reply(cb, Date.now()));", "socket.on('ping-time', (cb) => setTimeout(() => reply(cb, Date.now()), 150));"]] }, async ({ ok, b }) => {
  const s = io();
  await call(s, 'join', { roomId: 'corrida', name: 'Beto' });
  for (const id of ['dQw4w9WgXcQ', 'kJQP7kiw5Fk']) await call(s, 'add', { input: id });
  let certo = 0;
  let msgs = 0;
  const N = 5;
  for (let i = 0; i < N; i++) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.goto(`${BASE}/room/corrida`, { waitUntil: 'load' });
    await sleep(300);
    // assim que a pessoa aparece na sala, muda uma opção (liga/desliga "fila justa")
    const entrou = new Promise((r) => { const f = (u) => { if (u.some((x) => x.name === 'Eva' + i)) { s.off('users', f); r(); } }; s.on('users', f); });
    await p.$eval('#nameInput', (e, n) => { e.value = n; }, 'Eva' + i);
    await p.$eval('#joinBtn', (e) => e.click());
    await entrou;
    let st = null;
    const g = (x) => { st = x; };
    s.on('state', g);
    s.emit('setMode', { fair: i % 2 === 0 });
    s.emit('chat', { text: `colada ${i}` });
    await sleep(1800);
    s.off('state', g);
    const vi = await p.$eval('#fairBtn', (e) => e.getAttribute('aria-pressed') === 'true');
    if (st && st.fair === vi) certo++;
    if (await p.$$eval('#messages .msg', (a, t) => a.filter((e) => e.textContent.includes(t)).length, `colada ${i}`) === 1) msgs++;
    await ctx.close();
  }
  ok(certo === N, `quem entra na hora de uma mudança vê a versão nova (${certo} de ${N})`);
  ok(msgs === N, `e a mensagem mandada nessa hora aparece uma vez só (${msgs} de ${N})`);
});
