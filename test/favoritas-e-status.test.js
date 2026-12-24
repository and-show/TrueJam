const { suite, sleep, call, io, waitFor, BASE, OUT, devices } = require('./apoio');

suite('Favoritas, status de cada um e modos', { navegador: false }, async ({ ok, launch }) => {
  const open = async (device) => {
    const b = await launch();
    const p = await b.newPage();
    if (device) await p.emulate(devices[device]);
    else await p.setViewport({ width: 1280, height: 900 });
    return p;
  };
  const join = async (p, name) => {
    await p.goto(`${BASE}/room/ui3-room`, { waitUntil: 'domcontentloaded' });
    await sleep(500);
    await p.evaluate(() => localStorage.removeItem('tj:favs'));
    await p.type('#nameInput', name);
    await p.$eval('#joinBtn', (e) => e.click());
  };

  const bot = io();
  let botUsers = [];
  let botState = null;
  bot.on('users', (u) => (botUsers = u));
  bot.on('state', (s) => (botState = s));
  await call(bot, 'join', { roomId: 'ui3-room', name: 'Beto' });
  for (const id of ['dQw4w9WgXcQ', 'jNQXAC9IVRw', 'CnL3BTrff7s']) await call(bot, 'add', { input: id });

  const d = await open(null);
  await join(d, 'Ana');
  await sleep(8000);

  // favoritas
  ok(await d.$eval('#favBtn', (e) => !e.hidden && e.getAttribute('aria-pressed') === 'false'), 'botão 🤍 aparece ao lado da música');
  await d.click('#favBtn');
  await sleep(300);
  ok(await d.$eval('#favBtn', (e) => e.getAttribute('aria-pressed') === 'true'), 'clicou: virou ❤️');
  const saved = await d.evaluate(() => JSON.parse(localStorage.getItem('tj:favs')));
  ok(saved.length === 1 && saved[0].videoId === 'dQw4w9WgXcQ', 'salva no aparelho: ' + saved[0]?.title.slice(0, 30));

  // tela de bloqueio (Media Session)
  const ms = await d.evaluate(() => ({ t: navigator.mediaSession.metadata?.title, a: navigator.mediaSession.metadata?.artist, art: navigator.mediaSession.metadata?.artwork?.length, st: navigator.mediaSession.playbackState }));
  ok(ms.t && ms.t.startsWith('Rick Astley') && ms.art === 2 && ms.st === 'playing', `Media Session: "${ms.t?.slice(0, 25)}" / ${ms.a} / ${ms.st}`);
  ok((await d.title()).startsWith('▶ Rick Astley'), 'título da aba: ' + (await d.title()).slice(0, 30));

  // status: Ana fica "ok" sozinha; Beto (bot) manda "mute"
  bot.emit('status', { s: 'mute' });
  await waitFor(() => botUsers.find((u) => u.name === 'Ana')?.status === 'ok', 12000);
  const anaSt = botUsers.find((u) => u.name === 'Ana')?.status;
  ok(anaSt === 'ok', 'Beto vê a Ana como: ' + anaSt + ' | pílula da Ana: ' + (await d.$eval('#syncText', (e) => e.textContent)));
  await d.click('#users');
  await sleep(300);
  const pop = await d.$eval('#usersPop', (e) => (e.hidden ? null : e.innerText.replace(/\s+/g, ' ')));
  ok(pop && pop.includes('no mudo') && pop.includes('sincronizado'), 'lista de pessoas: ' + pop);
  await d.screenshot({ path: OUT + '/v1-users.png' });
  await d.mouse.click(600, 600);
  await sleep(200);
  ok(await d.$eval('#usersPop', (e) => e.hidden), 'clicar fora fecha a lista');

  // Ana deixa no mudo -> Beto vê
  await d.click('#muteBtn');
  await sleep(2500);
  ok(botUsers.find((u) => u.name === 'Ana')?.status === 'mute', 'Ana no mudo -> Beto vê "mute"');
  await d.click('#muteBtn');

  // fila justa e rádio pelos botões
  await d.$eval('#fairBtn', (e) => e.click());
  await sleep(400);
  ok(botState?.fair === true && (await d.$eval('#fairBtn', (e) => e.getAttribute('aria-pressed'))) === 'true', 'botão Fila justa liga para a sala toda');
  ok(await d.$eval('#radioBtn', (e) => !e.hidden), 'botão Rádio aparece (busca ativa)');
  await d.$eval('#radioBtn', (e) => e.click());
  await sleep(400);
  ok(botState?.radio === true, 'botão Rádio liga para a sala toda');

  // aba favoritas
  await d.$eval('.seg-btn[data-view="favs"]', (e) => e.click());
  await sleep(300);
  ok((await d.$$('#favs .item')).length === 1 && (await d.$eval('#queueOpts', (e) => e.hidden)), 'aba Favoritas com 1 música (chips escondidos)');
  await d.evaluate(() => document.querySelector('#queuePanel').scrollIntoView());
  await d.screenshot({ path: OUT + '/v2-favs.png' });
  await d.$eval('#favs [data-favadd]', (e) => e.click());
  await sleep(800);
  ok(botState.queue.some((q) => q.videoId === 'dQw4w9WgXcQ' && q.addedBy === 'Ana'), 'adicionar pela aba Favoritas foi para a fila');
  await d.$eval('.seg-btn[data-view="queue"]', (e) => e.click());

  // celular
  const m = await open('iPhone 13');
  await join(m, 'Cel');
  await sleep(4000);
  await m.evaluate(() => document.querySelector('#queuePanel').scrollIntoView());
  await sleep(300);
  const segW = await m.$eval('.seg', (e) => [e.scrollWidth, e.clientWidth, e.getBoundingClientRect().right, innerWidth]);
  ok(segW[2] <= segW[3], 'abas cabem na tela do celular: ' + JSON.stringify(segW));
  await m.screenshot({ path: OUT + '/v3-mobile-queue.png' });
  await m.evaluate(() => scrollTo(0, 0));
  await m.$eval('#users', (e) => e.click());
  await sleep(400);
  const box = await m.$eval('#usersPop', (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; });
  ok(box[0] >= 0 && box[1] <= box[2], 'lista de pessoas cabe na tela do celular: ' + JSON.stringify(box));
  await m.screenshot({ path: OUT + '/v4-mobile-users.png' });
  bot.close();
});
