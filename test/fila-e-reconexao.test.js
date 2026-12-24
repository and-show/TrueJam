const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

suite('Arrastar, desfazer, votação e queda do servidor', { navegador: false }, async ({ ok, launch, servidor }) => {
  const open = async (device) => {
    const b = await launch();
    const p = await b.newPage();
    if (device) await p.emulate(devices[device]);
    else await p.setViewport({ width: 1280, height: 900 });
    return p;
  };
  const titles = (p) => p.$$eval('#queue .item-title', (els) => els.map((e) => e.closest('.item').dataset.uid));

  const bot = io();
  await call(bot, 'join', { roomId: 'ux-room', name: 'Beto' });
  for (const id of ['dQw4w9WgXcQ', 'jNQXAC9IVRw', 'CnL3BTrff7s', 'uYSPeXwsuns', 'gX9WX_NP5Ug']) await call(bot, 'add', { input: id });

  const d = await open(null);
  await d.goto(`${BASE}/room/ux-room`, { waitUntil: 'domcontentloaded' });
  await sleep(500);
  await d.type('#nameInput', 'Ana');
  await d.$eval('#joinBtn', (e) => e.click());
  await sleep(7000);
  const seen = [];
  for (let i = 0; i < 30; i++) {
    const s = await d.$eval('#syncText', (e) => e.textContent);
    if (seen[seen.length - 1] !== s) seen.push(s);
    if (s === 'Sincronizado') break;
    await sleep(500);
  }
  ok(seen[seen.length - 1] === 'Sincronizado', 'pílula: ' + seen.join(' → '));

  // arrastar com o mouse: 4º item para o topo
  await d.evaluate(() => document.querySelector('#queue .item').scrollIntoView({ block: 'start' })); await sleep(300);
  const t0 = await titles(d);
  const grips = await d.$$('#queue .item .grip');
  const from = await grips[3].boundingBox();
  const to = await grips[0].boundingBox();
  await d.mouse.move(from.x + 5, from.y + 10);
  await d.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await d.mouse.move(from.x + 5, from.y + 10 + ((to.y - from.y - 10) * i) / 10);
    await sleep(30);
  }
  await d.mouse.up();
  await sleep(500);
  const t1 = await titles(d);
  ok(t1[0] === t0[3] && t1.length === t0.length, `arrastar (mouse): "${t0[3]}" foi para o topo`);

  // remover + desfazer pelo toast
  const tBefore = await titles(d);
  await d.$eval('#queue .item:nth-child(2) [data-remove]', (e) => e.click());
  await sleep(400);
  const toastTxt = await d.$eval('#toast', (e) => e.textContent);
  ok(toastTxt.includes('Removida') && toastTxt.includes('Desfazer'), 'toast: ' + toastTxt.slice(0, 50));
  await d.$eval('#toast .toast-btn', (e) => e.click());
  await sleep(500);
  ok((await titles(d)).join() === tBefore.join(), 'Desfazer devolveu a música no mesmo lugar');

  // pular (sala com 2 pessoas = imediato) e ver em "Tocadas"
  const nowBefore = await d.$eval('#nowTitle', (e) => e.textContent);
  await d.click('#skipBtn');
  await sleep(600);
  await d.$eval('.seg-btn[data-view="history"]', (e) => e.click());
  await sleep(300);
  const hist = await d.$$eval('#history .item-title', (els) => els.map((e) => e.textContent));
  ok(hist[0] === nowBefore, 'Tocadas mostra a que foi pulada: ' + (hist[0] || '').slice(0, 30));
  await d.screenshot({ path: OUT + '/u1-desktop-history.png' });
  await d.$eval('.seg-btn[data-view="queue"]', (e) => e.click());

  // celular: arrastar com o dedo
  const m = await open('iPhone 13');
  await m.goto(`${BASE}/room/ux-room`, { waitUntil: 'domcontentloaded' });
  await sleep(500);
  await m.type('#nameInput', 'Cel');
  await m.$eval('#joinBtn', (e) => e.click());
  await sleep(3000);
  await m.evaluate(() => document.querySelector('#queuePanel').scrollIntoView());
  await sleep(300);
  const mt0 = await titles(m);
  const mg = await m.$$('#queue .item .grip');
  const a = await mg[mg.length - 1].boundingBox();
  const b0 = await mg[0].boundingBox();
  const x = a.x + a.width / 2;
  await m.touchscreen.touchStart(x, a.y + a.height / 2);
  for (let i = 1; i <= 12; i++) {
    await m.touchscreen.touchMove(x, a.y + a.height / 2 + ((b0.y - a.y - 6) * i) / 12);
    await sleep(30);
  }
  await m.touchscreen.touchEnd();
  await sleep(600);
  const mt1 = await titles(m);
  ok(mt1[0] === mt0[mt0.length - 1], `arrastar (toque): "${mt0[mt0.length - 1]}" foi para o topo`);
  ok((await titles(d))[0] === mt1[0], 'a outra pessoa (desktop) viu a nova ordem');

  // votação com 3 pessoas: badge 1/2
  await m.$eval('#skipBtn', (e) => e.click());
  await sleep(500);
  const badge = await d.$eval('#skipVotes', (e) => (e.hidden ? '(escondido)' : e.textContent));
  ok(badge === '1/2', 'badge de votos no desktop: ' + badge);
  ok(await m.$eval('#skipBtn', (e) => e.classList.contains('voted')), 'botão marcado como "votei" no celular');
  await m.screenshot({ path: OUT + '/u2-mobile.png' });

  // queda do servidor
  await servidor.stop();
  await sleep(2500);
  ok(await d.$eval('#connBanner', (e) => !e.hidden), 'servidor caiu -> barra: ' + (await d.$eval('#connText', (e) => e.textContent)));
  ok((await d.$eval('#syncText', (e) => e.textContent)) === 'Offline', 'pílula: Offline');
  await d.screenshot({ path: OUT + '/u3-offline.png' });
  await servidor.start();
  await sleep(6000);
  ok(await d.$eval('#connBanner', (e) => e.hidden), 'servidor voltou -> barra sumiu');
  const restored = (await titles(d)).length;
  ok(restored > 0, 'fila restaurada: ' + restored + ' músicas');
  bot.close();
});
