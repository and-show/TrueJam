const { suite, sleep, call, io, waitFor, BASE, OUT } = require('./apoio');

suite('Animações e efeitos', {}, async ({ ok, b }) => {
  const bot = async (roomId, name) => {
    const s = io();
    s.on('state', (x) => (s.st = x));
    const r = await call(s, 'join', { roomId, name });
    s.st = r.state;
    return s;
  };
  const enter = async (p, room, name) => {
    await p.goto(`${BASE}/room/${room}`, { waitUntil: 'load' });
    await sleep(300);
    await p.$eval('#nameInput', (e, n) => { e.value = n; }, name);
    await p.$eval('#joinBtn', (e) => e.click());
    await sleep(900);
  };
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 1000 });
  await enter(p, 'efeitos', 'Ana');
  ok(await waitFor(() => p.$eval('#landing', (e) => getComputedStyle(e).display === 'none'), 3000), 'tela inicial sai de verdade depois da transição');
  ok(await p.evaluate(() => document.fonts.check('16px Outfit')), 'fonte nova carregada');
  const beto = await bot('efeitos', 'Beto');
  for (const id of ['dQw4w9WgXcQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0', 'fJ9rUzIMcZQ']) await call(beto, 'add', { input: id });
  await sleep(900);
  const uids = () => p.$$eval('#queue .item', (a) => a.map((x) => x.dataset.uid));
  const before = await uids();
  ok(before.length === 3, 'fila com 3: ' + JSON.stringify(before) + ' no servidor ' + beto.st.queue.length + ' tocando ' + beto.st.current?.title);
  // mover: o item desliza
  beto.emit('moveNext', { uid: before[2] });
  const moving = await p.evaluate(() => new Promise((res) => {
    let n = 0, seen = 0;
    const f = () => { seen = Math.max(seen, document.querySelector('#queue').getAnimations({ subtree: true }).filter((a) => a.effect.target.classList?.contains('item')).length); if (n++ < 40) requestAnimationFrame(f); else res(seen); };
    f();
  })).catch(() => 0);
  await sleep(600);
  ok((await uids())[0] === before[2], `mudar a ordem funciona (animações vistas: ${moving})`);
  // remover: fantasma aparece e é limpo; contagem certa na hora
  await p.$eval('#queue', (e) => e.scrollIntoView({ block: 'center' }));
  await sleep(200);
  const u = (await uids())[1];
  const ghosts = p.evaluate(() => new Promise((res) => {
    let max = 0;
    const o = new MutationObserver(() => { max = Math.max(max, document.querySelectorAll('.item.ghost').length); });
    o.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { o.disconnect(); res(max); }, 1100);
  }));
  await call(beto, 'remove', { uid: u });
  const g = await ghosts;
  ok(g === 1 && (await uids()).length === 2 && !(await p.$$('.item.ghost')).length, 'remover: item sai deslizando e não sobra nada na tela (' + g + ')');
  // nada mudou = fila não é redesenhada (não corta hover nem animação)
  await p.evaluate(() => { document.querySelector('#queue .item').marca = 1; });
  await call(beto, 'profile', { color: '#a59200', avatar: '' });
  await sleep(400);
  ok(await p.evaluate(() => document.querySelector('#queue .item').marca === 1), 'atualização sem mudança na fila não redesenha');
  // abas
  await p.click('[data-view="favs"]');
  await sleep(600);
  const gl = await p.evaluate(() => { const a = document.querySelector('.seg .active').getBoundingClientRect(), g = document.querySelector('.seg .glide').getBoundingClientRect(); return [a.left - g.left, a.width - g.width, a.top - g.top].map((x) => Math.abs(Math.round(x))); });
  ok(gl.every((x) => x <= 1), 'pastilha para em cima da aba ativa ' + gl);
  await p.click('[data-view="queue"]');
  // barra
  const bar = await p.evaluate(() => { const s = document.querySelector('#volume'); return [s.style.getPropertyValue('--p'), ((s.value - s.min) / (s.max - s.min) * 100).toFixed(1) + '%']; });
  ok(bar[0] === bar[1], 'volume pintado até o lugar certo ' + bar);
  // reações e confete não acumulam
  for (let i = 0; i < 6; i++) await p.$eval('[data-emoji="🎉"]', (e) => e.click());
  await sleep(150);
  const sky = await p.$$eval('.fx-sky > *', (a) => a.length);
  await sleep(3600);
  ok(sky > 40 && sky < 200 && !(await p.$$('.fx-sky > *')).length && !(await p.$$('.float')).length, `confete e emojis aparecem (${sky}) e somem todos`);
  // ondinha
  await p.mouse.click(...await p.$eval('#keysBtn', (e) => { const r = e.getBoundingClientRect(); return [r.left + 9, r.top + 9]; }));
  ok(await p.$eval('#keysModal', (e) => !e.hidden), 'botão com ondinha continua clicável');
  await sleep(700);
  ok(!(await p.$$('.fx-rip')).length, 'ondinha limpa');
  // janela fecha suave, e já libera o clique
  await p.keyboard.press('Escape');
  await sleep(60);
  const closing = await p.$eval('#keysModal', (e) => { const s = getComputedStyle(e); return [s.display, s.pointerEvents]; });
  await sleep(400);
  ok(closing[1] === 'none' && await p.$eval('#keysModal', (e) => getComputedStyle(e).display) === 'none', 'janela some suave sem travar os cliques: ' + closing);
  // chat
  beto.emit('chat', { text: 'x' });
  await p.type('#chatInput', 'oi');
  await p.keyboard.press('Enter');
  await sleep(700);
  const ch = await p.evaluate(() => { const box = document.querySelector('#messages').getBoundingClientRect(); const mine = document.querySelector('.msg.mine').getBoundingClientRect(), his = document.querySelector('.msg[data-id]:not(.mine)'); const h = his.getBoundingClientRect(); his.classList.add('open'); const t = his.querySelector('.mtools'); t.style.display = 'flex'; const tr = t.getBoundingClientRect(); t.style.display = ''; return { mineRight: box.right - mine.right < 14, hisLeft: h.left - box.left < 14, tools: tr.left >= box.left && tr.right <= box.right }; });
  ok(ch.mineRight && ch.hisLeft && ch.tools, 'balões: meus à direita, dos outros à esquerda, reagir não fica cortado ' + JSON.stringify(ch));
  // barra do topo fica presa; lista de pessoas abre por cima
  await p.evaluate(() => { document.querySelector('#app').style.paddingBottom = '1200px'; window.scrollTo(0, 500); });
  await sleep(300);
  const top = await p.$eval('.topbar', (e) => Math.round(e.getBoundingClientRect().top));
  await p.click('#users');
  await sleep(500);
  ok(top === 10 && await p.evaluate(() => { const r = document.querySelector('#usersPop').getBoundingClientRect(); return document.elementFromPoint(r.left + 40, r.bottom - 25)?.closest('#usersPop') !== null; }), 'barra do topo acompanha a rolagem e a lista abre por cima de tudo');
  await p.screenshot({ path: OUT + '/x1-rolado.png' });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nada vaza pro lado');

  // aparelho que pede menos movimento
  const q = await b.newPage();
  await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await enter(q, 'efeitos', 'Calma');
  beto.emit('react', { emoji: '🎉' });
  await sleep(500);
  const calm = await q.evaluate(() => [document.querySelectorAll('.float').length, document.querySelectorAll('.fx-sky > *').length]);
  await sleep(1900);
  ok(calm[0] === 1 && calm[1] === 0 && !(await q.$$('.float')).length, 'menos movimento: a reação aparece parada, sem confete, e some');
  ok(await q.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && !/spinner/.test(a.effect.target.className)).length) === 0, 'menos movimento: nada fica se mexendo');

  // sem o fx.js o app ainda funciona
  const n = await b.newPage();
  await n.setRequestInterception(true);
  n.on('request', (r) => (r.url().endsWith('/fx.js') ? r.abort() : r.continue()));
  await enter(n, 'efeitos', 'Semfx');
  ok(await n.$$eval('#queue .item', (a) => a.length) === 2 && await n.$eval('#nowTitle', (e) => /Rick/.test(e.textContent)), 'se o arquivo de efeitos falhar, o app funciona igual');
});
