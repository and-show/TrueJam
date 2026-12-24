// Atalhos, abrir/copiar lista e dedicar música.
const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

async function bot(room, name) {
  const s = io();
  s.state = null; s.chat = [];
  s.on('state', (st) => (s.state = st));
  s.on('chat', (m) => s.chat.push(m.text));
  const r = await call(s, 'join', { roomId: room, name });
  s.me = r.me; s.state = r.state;
  return s;
}

suite('Atalhos, listas e música dedicada', {}, async ({ ok, b }) => {
  await b.defaultBrowserContext().overridePermissions(BASE, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  const room = 'f1-' + Date.now().toString(36);
  const beto = await bot(room, 'Beto');
  for (const id of ['dQw4w9WgXcQ', 'fJ9rUzIMcZQ', 'kJQP7kiw5Fk']) await call(beto, 'add', { input: id });

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.evaluateOnNewDocument(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(2500);
  await p.click('.now-title');

  // --- atalhos ---
  await p.keyboard.type('?');
  await sleep(200);
  ok(await p.$eval('#keysModal', (e) => !e.hidden), '? abre a lista de atalhos');
  await p.keyboard.press('n');
  await sleep(300);
  ok(beto.state.current.videoId === 'dQw4w9WgXcQ', 'com a janela aberta, N não faz nada');
  await p.keyboard.press('Escape');
  await sleep(200);
  ok(await p.$eval('#keysModal', (e) => e.hidden), 'Esc fecha');
  const muted0 = await p.evaluate(() => localStorage.getItem('tj:muted'));
  await p.keyboard.press('m');
  await sleep(200);
  ok(await p.evaluate(() => localStorage.getItem('tj:muted')) !== muted0 && await p.$eval('#toast', (e) => /Mudo|Som ligado/.test(e.textContent)), 'M liga/desliga o mudo');
  await p.keyboard.press('m');
  await p.keyboard.press('f');
  await sleep(200);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem('tj:favs') || '[]')).some((f) => f.videoId === 'dQw4w9WgXcQ')), 'F favorita a música');
  await p.keyboard.press('l');
  await sleep(300);
  ok(await p.$eval('#lyrics', (e) => !e.hidden), 'L abre a letra');
  await p.keyboard.press('l');
  await p.focus('#chatInput');
  await p.keyboard.type('n');
  await sleep(300);
  ok(beto.state.current.videoId === 'dQw4w9WgXcQ' && await p.$eval('#chatInput', (e) => e.value === 'n'), 'digitando no chat, N é só uma letra');
  await p.$eval('#chatInput', (e) => { e.value = ''; e.blur(); });
  await p.click('.now-title');
  await p.keyboard.press('n');
  await sleep(800);
  ok(beto.state.current.videoId === 'fJ9rUzIMcZQ', 'N pula a música');
  ok(await p.$eval('#keysBtn', (e) => getComputedStyle(e).display !== 'none'), 'botão ⌨️ aparece no PC');

  // --- abrir/copiar lista ---
  await p.$$eval('.seg button', (bs) => bs.find((x) => /Tocadas/.test(x.textContent)).click());
  await sleep(200);
  ok(await p.$eval('#history', (e) => e.querySelector('[data-ytlist="history"]') && e.querySelector('[data-copylist="history"]')), 'Tocadas tem "Abrir no YouTube" e "Copiar lista"');
  await p.click('[data-ytlist="history"]');
  const opened = await p.evaluate(() => window.__opened[0]);
  ok(opened === 'https://www.youtube.com/watch_videos?video_ids=dQw4w9WgXcQ', 'abre link de playlist do YouTube: ' + opened);
  await p.click('[data-copylist="history"]');
  await sleep(300);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(clip.startsWith('🎧 Tocou na jam') && clip.includes('https://youtu.be/dQw4w9WgXcQ'), 'copia a lista: ' + JSON.stringify(clip.slice(0, 80)));
  await p.$$eval('.seg button', (bs) => bs.find((x) => /Favoritas/.test(x.textContent)).click());
  await sleep(200);
  await p.click('[data-ytlist="favs"]');
  const fo = await p.evaluate(() => window.__opened[1] || ''); ok(fo.includes('watch_videos') && fo.includes('dQw4w9WgXcQ'), 'favoritas também abrem como playlist: ' + fo);
  await p.$$eval('.seg button', (bs) => bs.find((x) => /Próximas/.test(x.textContent)).click());

  // --- dedicar ---
  await p.click('#giftBtn');
  await sleep(200);
  ok(await p.$eval('#giftPop', (e) => !e.hidden && e.textContent.includes('Beto') && !e.textContent.includes('Ana')), 'lista pra dedicar mostra os outros (sem você)');
  await p.screenshot({ path: OUT + '/f1-gift.png' });
  await p.click('[data-gift="Beto"]');
  ok(await p.$eval('#giftBtn', (e) => e.textContent === '🎁 Beto' && e.getAttribute('aria-pressed') === 'true'), 'botão mostra "🎁 Beto"');
  await p.evaluate(() => { document.querySelector('#addInput').value = 'https://youtu.be/OPf0YbXqDm0'; });
  await p.$eval('#addForm', (f) => f.requestSubmit());
  await sleep(2500);
  const it = beto.state.queue.find((q) => q.videoId === 'OPf0YbXqDm0');
  ok(it && it.dedicatedTo === 'Beto', 'música chegou dedicada pro Beto');
  ok(beto.chat.some((t) => /🎁 para Beto/.test(t)), 'chat: "… 🎁 para Beto"');
  ok(await p.$eval('#queue', (e) => e.textContent.includes('🎁 para Beto')), 'fila mostra "🎁 para Beto"');
  ok(await p.$eval('#giftBtn', (e) => e.textContent === '🎁'), 'depois de adicionar, a dedicatória zera');
  const bad = await call(beto, 'add', { input: 'jNQXAC9IVRw', dedicate: 'Fantasma' });
  await sleep(300);
  ok(bad.ok && !beto.state.queue.find((q) => q.videoId === 'jNQXAC9IVRw').dedicatedTo, 'dedicar pra quem não está na sala é ignorado');
  const self = await call(beto, 'add', { input: '9bZkp7q5f0k', dedicate: 'Beto' });
  ok(!self.ok || !beto.state.queue.find((q) => q.videoId === '9bZkp7q5f0k')?.dedicatedTo, 'não dá pra dedicar pra si mesmo');

  // Beto dedica pra Ana e toca agora → Ana recebe aviso
  await call(beto, 'add', { input: 'RgKAFK5djSk', dedicate: 'Ana', next: true });
  await sleep(300);
  const gUid = beto.state.queue[0].uid;
  await call(beto, 'playNow', { uid: gUid });
  await sleep(1200);
  ok(await p.$eval('#toast', (e) => e.textContent.includes('Beto dedicou essa música pra você')), 'Ana recebe "Beto dedicou essa música pra você!"');
  ok(await p.$eval('.now', (e) => e.classList.contains('gifted')) && await p.$eval('#nowSub', (e) => e.textContent.includes('🎁 para Ana')), 'tocando agora mostra o 🎁');
  ok(beto.chat.some((t) => /🎁 Tocando agora .*de Beto para Ana/.test(t)), 'chat: "🎁 Tocando agora …, de Beto para Ana"');
  await p.screenshot({ path: OUT + '/f1-now.png' });

  // celular: barra de adicionar cabe
  const m = await b.newPage();
  await m.emulate(devices['iPhone 13']);
  await m.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await m.type('#nameInput', 'Eva');
  await m.$eval('#joinBtn', (e) => e.click());
  await sleep(1500);
  const fit = await m.$eval('#addForm', (e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth);
  ok(fit, 'barra de adicionar com 🎁 cabe no celular');
  ok(await m.$eval('#keysBtn', (e) => getComputedStyle(e).display === 'none'), 'botão ⌨️ some no celular');
  await m.$eval('#giftBtn', (e) => e.click());
  await sleep(200);
  const popFit = await m.$eval('#giftPop', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
  ok(popFit, 'lista do 🎁 cabe no celular');
  await m.screenshot({ path: OUT + '/f1-mob.png' });
});
