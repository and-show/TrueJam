const { PNG } = require('pngjs');
const { suite, sleep, call, io, parado, BASE } = require('./apoio');

suite('Título da música legível', {}, async ({ ok, b }) => {
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/titulo`, { waitUntil: 'load' });
  await p.$eval('#nameInput', (e) => { e.value = 'Ana'; });
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(900);
  const s = io();
  await call(s, 'join', { roomId: 'titulo', name: 'Beto' });
  await call(s, 'add', { input: 'dQw4w9WgXcQ' });
  await p.waitForFunction(() => /Rick Astley/.test(document.querySelector('#nowTitle').textContent));
  await parado(p);
  let min = 1;
  for (let i = 0; i < 12; i++) {
    await sleep(250);
    const o = await p.$eval('#nowTitle', (e) => +getComputedStyle(e).opacity);
    min = Math.min(min, o);
  }
  ok(min === 1, `título fica com a cor cheia depois de trocar (menor opacidade: ${min})`);
  // a cor calculada não acusa uma sombra por cima: tem que olhar o pixel
  const el = await p.$('#nowTitle');
  const im = PNG.sync.read(Buffer.from(await el.screenshot()));
  let claro = 0;
  for (let i = 0; i < im.data.length; i += 4) claro = Math.max(claro, Math.min(im.data[i], im.data[i + 1], im.data[i + 2]));
  ok(claro > 225, 'título não fica embaixo da sombra do vídeo (ponto mais claro: ' + claro + ' de 240)');
});
