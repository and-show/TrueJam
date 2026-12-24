// Nada pode sair do cartão dos controles nem estourar a largura, em várias telas.
const { suite, sleep, BASE, OUT } = require('./apoio');

suite('Tudo cabe em telas pequenas', {}, async ({ ok, b }) => {
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
  await p.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await p.type('#nameInput', 'Ana'); await p.$eval('#createBtn', (e) => e.click()); await sleep(1000);
  for (const w of [320, 360, 390, 430, 768, 901, 1024, 1280]) {
    await p.setViewport({ width: w, height: 800, isMobile: w < 900, hasTouch: w < 900 }); await sleep(150);
    if (await p.$eval('#app', (e) => e.hidden)) { await sleep(500); await p.$eval('#joinBtn', (e) => e.click()); await sleep(1000); }
    const bad = await p.evaluate(() => {
      const out = [];
      for (const sel of ['.controls', '.add', '.roominfo', '.panel-head', '.queue-opts', '.now', '.chat-form', '.reactions', '.topbar']) {
        const c = document.querySelector(sel); if (!c || !c.offsetWidth) continue;
        const r = c.getBoundingClientRect();
        for (const k of c.children) { const q = k.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1)) out.push(`${sel} > ${k.id || k.className} (+${Math.round(q.right - r.right)}px)`); }
        if (r.right > innerWidth + 1) out.push(sel + ' passa da tela');
      }
      const s = document.querySelector('#seek').offsetWidth; if (s < 40) out.push('barra da música só ' + s + 'px');
      return out;
    });
    ok(!bad.length, `${w}px: ${bad.join('; ') || 'tudo dentro'}`);
    await p.evaluate(() => { scrollTo(0, 0); document.querySelector('#users').click(); }); await sleep(250);
    const pop = await p.$eval('#usersPop', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, innerWidth].map(Math.round); });
    ok(pop[0] >= 0 && pop[1] <= pop[2] && pop[1] - pop[0] > 200, w + 'px: lista de pessoas cabe ' + JSON.stringify(pop));
    if (w === 390) await p.screenshot({ path: OUT + '/fit-pop.png' });
    await p.evaluate(() => document.querySelector('#users').click());
    if (w === 320) await p.screenshot({ path: OUT + '/fit-320.png' });
  }
});
