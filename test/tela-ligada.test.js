const { suite, sleep, BASE, OUT, devices } = require('./apoio');

suite('Manter a tela ligada', {}, async ({ ok, b }) => {
  const p = await b.newPage();
  await p.emulate(devices['Pixel 5']);
  // trava de tela de mentira: conta pedidos e liberações; solta sozinha quando a aba some (igual ao navegador)
  await p.evaluateOnNewDocument(() => {
    window.__wl = { req: 0, rel: 0, active: null };
    const make = () => {
      const ls = [];
      const s = {
        released: false,
        addEventListener: (_e, fn) => ls.push(fn),
        release: async () => { if (s.released) return; s.released = true; window.__wl.rel++; window.__wl.active = null; ls.forEach((f) => f()); },
      };
      return s;
    };
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { window.__wl.req++; return (window.__wl.active = make()); } } });
  });
  await p.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.removeItem('tj:wake'));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(300);
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#createBtn', (e) => e.click());
  await sleep(1200);
  const wl = () => p.evaluate(() => ({ ...window.__wl, active: Boolean(window.__wl.active) }));
  ok(await p.$eval('#wakeBtn', (e) => !e.hidden && e.getBoundingClientRect().width > 0), 'botão ☀️ aparece no celular');
  ok((await wl()).req === 0, 'desligado por padrão: não segura a tela');
  await p.click('#wakeBtn');
  await sleep(300);
  let w = await wl();
  ok(w.req === 1 && w.active, 'ligar: segura a tela');
  ok(await p.$eval('#wakeBtn', (e) => e.getAttribute('aria-pressed') === 'true') && await p.evaluate(() => localStorage.getItem('tj:wake') === '1'), 'botão aceso e lembra a escolha');
  ok(await p.$eval('#toast', (e) => /tela vai ficar ligada/.test(e.textContent)), 'avisa que a tela vai ficar ligada');

  const setHidden = (h) => p.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { get: () => h, configurable: true });
    if (h) window.__wl.active?.release();
    document.dispatchEvent(new Event('visibilitychange'));
  }, h);
  await setHidden(true);
  await sleep(300);
  await setHidden(false);
  await sleep(300);
  w = await wl();
  ok(w.req === 2 && w.active, 'saiu e voltou pra aba: pega a trava de novo');

  await p.click('#wakeBtn');
  await sleep(300);
  w = await wl();
  ok(!w.active && w.rel >= 2, 'desligar: solta a tela');

  // recarregar com a opção ligada: já entra segurando
  await p.click('#wakeBtn');
  await sleep(200);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(300);
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);
  w = await wl();
  ok(w.req === 1 && w.active, 'voltando pra sala com a opção ligada: já segura a tela');
  await p.click('#wakeBtn');
  await sleep(200);

  // telão segura a tela mesmo com a opção desligada (no computador)
  const d = await b.newPage();
  await d.setViewport({ width: 1280, height: 800 });
  await d.evaluateOnNewDocument(() => {
    window.__wl = { req: 0, rel: 0, active: null };
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { window.__wl.req++; const s = { addEventListener() {}, release: async () => { window.__wl.rel++; window.__wl.active = null; } }; return (window.__wl.active = s); } } });
  });
  await d.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await d.evaluate(() => localStorage.removeItem('tj:wake'));
  await d.$eval('#nameInput', (e) => { e.value = ''; });
  await d.type('#nameInput', 'Tv');
  await d.$eval('#createBtn', (e) => e.click());
  await sleep(1200);
  await d.click('#tvBtn');
  await sleep(400);
  ok(await d.evaluate(() => Boolean(window.__wl.active)), 'modo telão segura a tela');
  await d.keyboard.press('Escape');
  await sleep(400);
  ok(await d.evaluate(() => !window.__wl.active), 'saindo do telão solta a tela');
  await d.screenshot({ path: OUT + '/wake-desk.png', clip: { x: 0, y: 560, width: 1280, height: 200 } });
  await p.screenshot({ path: OUT + '/wake-mob.png' });
});
