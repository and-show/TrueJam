// Jogo "adivinha a música". Rodar com a cópia do servidor com GAME_ROUND_MS=8s e GAME_REVEAL_MS=2s.
const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

const ANSWER = { dQw4w9WgXcQ: 'never gonna give you up', fJ9rUzIMcZQ: 'bohemian rhapsody', kJQP7kiw5Fk: 'despacito', OPf0YbXqDm0: 'uptown funk', RgKAFK5djSk: 'see you again' };

async function bot(room, name) {
  const s = io();
  s.msgs = []; s.notices = []; s.state = null;
  s.on('chat', (m) => s.msgs.push(m));
  s.on('notice', (m) => s.notices.push(m));
  s.on('state', (st) => (s.state = st));
  const r = await call(s, 'join', { roomId: room, name });
  s.me = r.me; s.state = r.state;
  return s;
}
const texts = (s) => s.msgs.map((m) => m.text);
const waitFor = async (fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(150); } return false; };

suite('Jogo "Adivinha a Música"', { consts: { GAME_ROUND_MS: 8000, GAME_REVEAL_MS: 2000 } }, async ({ ok, b }) => {
  const room = 'gm-' + Date.now().toString(36);
  const beto = await bot(room, 'Beto');
  const caio = await bot(room, 'Caio');

  const e0 = await call(beto, 'game', { action: 'start' });
  ok(e0.error && /fila/.test(e0.error), 'sem músicas na fila não começa: ' + e0.error);
  for (const id of ['jNQXAC9IVRw', ...Object.keys(ANSWER).slice(0, 4)]) await call(beto, 'add', { input: id });

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(2000);
  await p.evaluate(() => localStorage.setItem('tj:lyrics', '1'));

  // --- começa ---
  await p.click('#gameBtn');
  await sleep(800);
  const g1 = beto.state.game;
  ok(g1 && g1.round === 1 && g1.total === 4 && g1.phase === 'play', `jogo começou: rodada ${g1?.round}/${g1?.total}`);
  const cur = beto.state.current;
  ok(cur.videoId === 'dQw4w9WgXcQ', 'rodada 1 = próxima da fila');
  ok(beto.state.position > 30, `começa depois da introdução (${Math.round(beto.state.position)}s)`);
  ok(texts(beto).some((t) => t.startsWith('🎮 Ana começou')), 'chat avisa que o jogo começou');
  ok(await p.$eval('#gameCover', (e) => !e.hidden && getComputedStyle(e).display !== 'none'), 'vídeo coberto com o "?"');
  ok(await p.$eval('#nowTitle', (e) => e.textContent === '🎵 Música misteriosa'), 'título escondido');
  ok(await p.evaluate(() => !document.title.includes('Rick')), 'aba do navegador não mostra o nome: ' + await p.title());
  ok(await p.$eval('#queue', (e) => !/Bohemian|Despacito|Uptown/.test(e.textContent) && e.querySelectorAll('.item.mystery').length === 3), 'fila toda misteriosa');
  ok(await p.$eval('#lyricsBtn', (e) => e.hidden) && await p.$eval('#lyrics', (e) => e.hidden) && await p.$eval('#favBtn', (e) => e.hidden), 'letra e favoritar somem na rodada');
  ok(await p.$eval('#gameBar', (e) => !e.hidden && e.textContent.includes('Rodada 1/4')), 'barra "Rodada 1/4"');
  ok(await p.$eval('#chatInput', (e) => e.placeholder.includes('Chuta')), 'campo do chat: "Chuta o nome da música…"');
  await p.screenshot({ path: OUT + '/g1-play.png' });

  // proibido durante o jogo
  const sk = await call(caio, 'skip', {});
  ok(sk.error && /jogo/.test(sk.error), 'pular bloqueado durante o jogo');
  await call(caio, 'add', { input: 'RgKAFK5djSk' });
  ok(texts(beto).some((t) => t === 'Caio adicionou uma música 🤫') && !texts(beto).some((t) => /See You Again/.test(t)), 'adicionar no jogo não revela o nome');

  // palpites
  caio.emit('chat', { text: 'sei la' });
  caio.emit('chat', { text: 'never gonna' });
  await sleep(500);
  ok(texts(beto).includes('sei la'), 'chute errado aparece no chat');
  ok(!texts(beto).includes('never gonna') && caio.notices.some((n) => /Quase/.test(n)), '"quase" só pro Caio, os outros não veem');
  beto.emit('chat', { text: 'Never Gona Give You Up' });
  await sleep(600);
  const g2 = caio.state.game;
  ok(g2.phase === 'reveal' && g2.reveal.winner === 'Beto' && g2.scores[0].name === 'Beto' && g2.scores[0].pts === 3, 'Beto acertou rápido (com erro de digitação): +3');
  ok(!texts(caio).includes('Never Gona Give You Up') && texts(caio).some((t) => /🎉 Beto acertou .*Never Gonna Give You Up/.test(t)), 'resposta certa não aparece; chat anuncia o acerto');
  await sleep(300);
  ok(await p.$eval('#gameCover', (e) => e.hidden) && await p.$eval('#nowTitle', (e) => e.textContent.includes('Rick Astley')), 'revela: vídeo e nome voltam');
  ok(await p.$eval('#gameBar', (e) => e.classList.contains('reveal') && e.textContent.includes('Beto acertou (+3)') && e.textContent.includes('Beto 3')), 'barra: "Beto acertou (+3)" e placar');
  await p.screenshot({ path: OUT + '/g2-reveal.png' });

  // rodada 2: ninguém acerta
  ok(await waitFor(() => caio.state.game?.round === 2 && caio.state.game.phase === 'play'), 'próxima rodada começa sozinha');
  ok(caio.state.current.videoId === 'fJ9rUzIMcZQ', 'rodada 2 = Bohemian Rhapsody');
  ok(await waitFor(() => caio.state.game?.phase === 'reveal', 12000) && !caio.state.game.reveal.winner && texts(caio).some((t) => /⏰ Ninguém acertou! Era “Queen/.test(t)), 'tempo acaba: "Ninguém acertou"');

  // rodada 3: Ana acerta pelo navegador
  ok(await waitFor(() => caio.state.game?.round === 3 && caio.state.game.phase === 'play'), 'rodada 3');
  await sleep(1500);
  await p.type('#chatInput', 'despacito');
  await p.keyboard.press('Enter');
  await sleep(700);
  const g3 = caio.state.game;
  ok(g3.reveal?.winner === 'Ana' && g3.scores.find((x) => x.name === 'Ana')?.pts >= 1, `Ana acertou pelo site (+${g3.reveal?.pts})`);

  // celular: botão "Chutar no chat"
  const m = await b.newPage();
  await m.emulate(devices['iPhone 13']);
  await m.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await m.$eval('#nameInput', (e) => { e.value = ''; });
  await m.type('#nameInput', 'Eva');
  await m.$eval('#joinBtn', (e) => e.click());
  ok(await waitFor(() => caio.state.game?.round === 4 && caio.state.game.phase === 'play'), 'rodada 4');
  const t4 = Date.now();
  const cel = () => m.evaluate(() => ({ naSala: !document.querySelector('#app').hidden, capa: !document.querySelector('#gameCover').hidden, botao: getComputedStyle(document.querySelector('#gameGuessBtn')).display !== 'none' }));
  const c0 = await cel();
  let c1 = c0;
  while (!(c1.capa && c1.botao) && Date.now() - t4 < 5000) { await sleep(50); c1 = await cel(); }
  ok(c1.capa && c1.botao, 'celular: capa com "💬 Chutar no chat" (no começo ' + JSON.stringify(c0) + ', apareceu em ' + (Date.now() - t4) + 'ms)');
  await m.screenshot({ path: OUT + '/g3-mob.png' });
  await m.$eval('#gameGuessBtn', (e) => e.click());
  await sleep(300);
  ok(await m.$eval('.layout', (e) => e.dataset.tab === 'chat'), 'celular: botão leva pro chat');
  const fit = await m.$eval('#gameBar', (e) => e.getBoundingClientRect().right <= innerWidth + 1);
  ok(fit, 'barra do jogo cabe no celular');

  // fim: última rodada acaba sozinha → placar final
  ok(await waitFor(() => !caio.state.game, 20000), 'depois da última rodada o jogo acaba');
  const fim = texts(caio).find((t) => t.startsWith('🏆 Fim de jogo'));
  ok(fim && /🥇 Beto 3/.test(fim), 'placar final no chat: ' + fim);
  await sleep(300);
  ok(await p.$eval('#gameBar', (e) => e.hidden) && await p.$eval('#gameBtn', (e) => e.textContent === '🎮 Jogo'), 'barra some, botão volta a "🎮 Jogo"');
  const sk2 = await call(caio, 'skip', {});
  ok(!sk2.error, 'depois do jogo, pular funciona de novo');

  // parar no meio
  for (const id of ['kJQP7kiw5Fk', 'OPf0YbXqDm0']) await call(beto, 'add', { input: id });
  await call(beto, 'game', { action: 'start' });
  const dup = await call(caio, 'game', { action: 'start' });
  ok(dup.error, 'não começa dois jogos');
  await m.close(); await p.bringToFront(); await sleep(300); await p.$eval('#gameStop', (e) => e.click());
  await sleep(500);
  ok(!caio.state.game && texts(caio).some((t) => /Fim de jogo \(Ana parou\)/.test(t)), '"Parar jogo" encerra pra todo mundo');
  ok(await p.$eval('#nowTitle', (e) => e.textContent !== '🎵 Música misteriosa'), 'parou: nome da música volta');
});
