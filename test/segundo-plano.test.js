// Celular saindo da aba: o navegador pausa o vídeo e bloqueia o play; a sala não pode parar,
// a tela de bloqueio mostra ▶ e tocar nele volta o som no ponto certo.
const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

suite('Som com a aba em segundo plano', { falso: true }, async ({ ok, b }) => {
  const bot = io();
  const room = 'bg-' + Date.now().toString(36);
  let st = null;
  bot.on('state', (s) => (st = s));
  await call(bot, 'join', { roomId: room, name: 'Beto' });
  await call(bot, 'add', { input: 'dQw4w9WgXcQ' });
  const roomPos = () => (st.playing ? st.position + Math.max(0, Date.now() - st.updatedAt) / 1000 : st.position);

  const p = await b.newPage();
  await p.emulate(devices['Pixel 5']);
  // guarda os botões da tela de bloqueio pra "apertar" no teste
  await p.evaluateOnNewDocument(() => {
    window.__msh = {};
    const ms = navigator.mediaSession;
    if (!ms) return;
    const orig = ms.setActionHandler.bind(ms);
    ms.setActionHandler = (a, fn) => { window.__msh[a] = fn; return orig(a, fn); };
  });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.evaluate(() => localStorage.removeItem('tj:bgTip'));
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());

  await p.waitForFunction(() => window.__player?.getPlayerState() === 1 && window.__player.getCurrentTime() > 0.5, { timeout: 15000 });
  await sleep(1000);
  const vstate = () => p.evaluate(() => ({ paused: window.__player.getPlayerState() !== 1, t: window.__player.getCurrentTime() }));

  // finge que a aba foi pro fundo e que o celular bloqueia o play
  const setHidden = (h) => p.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { get: () => h, configurable: true });
    Object.defineProperty(document, 'visibilityState', { get: () => (h ? 'hidden' : 'visible'), configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, h);
  const block = (on) => p.evaluate((on) => window.__player.bloquear(on), on);

  await setHidden(true);
  await block(true);
  await sleep(2500);
  ok((await vstate()).paused, 'simulação: vídeo parado e play bloqueado no fundo');
  ok(st.playing, 'a sala continua tocando pros outros');
  ok(await p.evaluate(() => navigator.mediaSession.playbackState) === 'paused', 'tela de bloqueio mostra ▶ (playbackState = paused)');
  await p.evaluate(() => window.__msh.pause());
  await sleep(800);
  ok(st.playing, 'apertar ⏸ na tela de bloqueio com o som já parado não pausa a sala');

  await block(false);
  await p.evaluate(() => window.__msh.play());
  await sleep(2500);
  let v = await vstate();
  ok(!v.paused, 'apertar ▶ na tela de bloqueio volta o som aqui');
  ok(Math.abs(v.t - roomPos()) < 1.5, `voltou no ponto da sala (diferença ${(v.t - roomPos()).toFixed(2)}s)`);
  ok(await p.evaluate(() => navigator.mediaSession.playbackState) === 'playing', 'tela de bloqueio volta pra ⏸');
  ok(st.playing, 'sala seguiu tocando o tempo todo');

  // voltar pra aba depois de ficar parado: sincroniza na hora e dá a dica uma vez
  await block(true);
  await sleep(1500);
  await block(false);
  await setHidden(false);
  await sleep(2500);
  v = await vstate();
  ok(!v.paused && Math.abs(v.t - roomPos()) < 1.5, `voltando pra aba toca no ponto certo (diferença ${(v.t - roomPos()).toFixed(2)}s)`);
  const tip = await p.$eval('#toast', (e) => (!e.hidden ? e.textContent : ''));
  ok(/Áudio em segundo plano/.test(tip), 'mostra a dica do Brave: ' + tip.slice(0, 60));
  await p.screenshot({ path: OUT + '/bg-tip.png' });
  await p.evaluate(() => document.querySelector('#toast .toast-btn')?.click());

  await setHidden(true);
  await block(true);
  await sleep(1500);
  await block(false);
  await setHidden(false);
  await sleep(1200);
  ok(await p.$eval('#toast', (e) => e.hidden || !/segundo plano/.test(e.textContent)), 'a dica não aparece de novo');

  // pausa de verdade da sala pela tela de bloqueio continua funcionando
  await p.evaluate(() => window.__msh.pause());
  await sleep(800);
  ok(!st.playing, '⏸ na tela de bloqueio com som tocando pausa a sala (como antes)');
  await p.evaluate(() => window.__msh.play());
  await sleep(800);
  ok(st.playing, '▶ com a sala pausada dá play pra todos (como antes)');
});
