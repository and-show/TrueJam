// Contraste de todo texto visível (fundo sólido somado camada a camada) em várias telas.
const { suite, sleep, call, io, parado, BASE, OUT } = require('./apoio');

const audit = (p, root) => p.evaluate((root) => {
  const pc = (s) => { const m = s.match(/[\d.]+/g)?.map(Number) || [0, 0, 0, 0]; return [m[0], m[1], m[2], m[3] ?? 1]; };
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const L = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const out = []; let n = 0;
  const w = document.createTreeWalker(document.querySelector(root), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode.textContent.trim(); const e = w.currentNode.parentElement;
    if (!t || !/[\p{L}\p{N}]/u.test(t) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); if (cs.color === 'rgba(0, 0, 0, 0)' || e.disabled || e.closest('.player-wrap')) continue;
    const layers = []; let grad = false, op = 1;
    for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); op *= Number(s.opacity); if (s.backgroundImage.includes('gradient') && x !== document.body && x !== document.documentElement) { layers.push([232, 25, 47, 1]); grad = /rgb\(201, 15, 38\)/.test(s.backgroundImage); if (!grad) layers.pop(); else break; } const c = pc(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; }
    let bg = [15, 8, 8, 1]; for (const l of layers.reverse()) bg = over(l, bg);
    const fg = over([...pc(cs.color).slice(0, 3), pc(cs.color)[3] * op], bg);
    const [a, b] = [L(fg), L(bg)].sort((x, y) => y - x); const k = (a + 0.05) / (b + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && Number(cs.fontWeight) >= 700);
    n++; if (k < (big ? 3 : 4.5)) out.push(`${k.toFixed(2)} "${t.slice(0, 28)}" ${e.id || e.className}`);
  }
  return { n, bad: [...new Set(out)] };
}, root);

suite('Contraste das cores', {}, async ({ ok, b }) => {
  const bots = [];
  const mk = async (name, color, avatar) => { const s = io(); s.r = await call(s, 'join', { roomId: 'cores', name, color, avatar }); bots.push(s); return s; };
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 1100 });
  const rep = async (nome, root) => { await parado(p); const r = await audit(p, root); ok(!r.bad.length, `${nome}: ${r.n} textos, ${r.bad.length} abaixo do mínimo${r.bad.length ? '\n    ' + r.bad.slice(0, 8).join('\n    ') : ''}`); };
  await p.goto(`${BASE}/room/cores`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.setItem('tj:color', '#7fb8a4')); await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(1300);
  await rep('entrada', '#landing');
  await p.type('#nameInput', 'Ana'); await p.$eval('#joinBtn', (e) => e.click()); await sleep(900);
  const cl = await p.evaluate(() => localStorage.getItem('tj:color')); ok(cl !== '#7fb8a4' && /^#/.test(cl), 'cor antiga salva vira a equivalente nova: ' + cl);
  const names = ['Beto', 'Caio', 'Dani', 'Eva', 'Fred', 'Gabi', 'Hugo', 'Ivo', 'Juca']; for (const n of names) await mk(n);
  const old = await mk('Velho', '#b9cb63'); ok(old.r.me.color !== '#b9cb63' && /^#/.test(old.r.me.color), 'aba antiga aberta: servidor converte a cor');
  for (const id of ['dQw4w9WgXcQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0']) await call(bots[0], 'add', { input: id });
  bots.forEach((s, i) => s.emit('chat', { text: i % 3 ? 'essa é boa demais' : 'aumenta aí @Ana' }));
  ['ok', 'sync', 'mute', 'blocked', 'error', 'idle'].forEach((s, i) => bots[i].emit('status', { s }));
  await sleep(2500); await rep('sala', '#app'); await p.screenshot({ path: OUT + '/cor-sala.png' });
  await p.click('#users'); await sleep(700); await rep('pessoas', '#usersPop'); const curto = await p.$$eval('#usersPop .nm', (a) => a.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.clientWidth < 20).map((e) => e.textContent.trim())); ok(!curto.length, 'todo nome aparece inteiro na lista ' + curto.join()); await p.screenshot({ path: OUT + '/cor-pessoas.png', clip: { x: 880, y: 0, width: 400, height: 640 } }); await p.keyboard.press('Escape');
  for (const [n, btn, modal] of [['sala ⚙️', '#roomSetBtn', '#roomModal'], ['atalhos', '#keysBtn', '#keysModal']]) { await p.$eval(btn, (e) => e.click()); await sleep(350); await rep(n, modal); await p.keyboard.press('Escape'); }
  await p.evaluate(() => { document.querySelector('#users').click(); document.querySelector('[data-editme]').click(); }); await sleep(900); await rep('editar perfil', '#profileModal'); await p.screenshot({ path: OUT + '/cor-perfil.png' }); await p.keyboard.press('Escape');
  const box = await p.$eval('#chatInput', (e) => getComputedStyle(e).borderTopColor); ok(box !== 'rgb(46, 49, 37)', 'borda do campo mais visível: ' + box);
});
