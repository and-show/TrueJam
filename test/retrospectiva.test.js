const { suite, sleep, call, io, BASE, OUT } = require('./apoio');

const fs = require('fs');

suite('Retrospectiva da jam', { consts: { RECAP_MIN_SEC: 3 } }, async ({ ok, b }) => {
  const mk = async (name, cid) => { const s = io(); s.on('state', (x) => (s.st = x)); await call(s, 'join', { roomId: 'recap-1', name, cid }); return s; };
  const beto = await mk('Beto', 'betobetobetobeto2');
  let r = await call(beto, 'recap');
  ok(r.songs === 0 && r.people.length === 0, 'sala nova: tudo zerado');
  for (const id of ['dQw4w9WgXcQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0']) await call(beto, 'add', { input: id });
  beto.emit('react', { emoji: '🔥' }); beto.emit('react', { emoji: '🔥' }); beto.emit('react', { emoji: '😂' });
  beto.emit('chat', { text: 'boa' });
  await sleep(6500); // 2,5s de largada + ~4s tocando
  beto.emit('pause'); await sleep(3000); beto.emit('play'); await sleep(100);
  await call(beto, 'skip'); await sleep(400);
  r = await call(beto, 'recap');
  ok(r.songs === 1 && r.sec >= 3 && r.sec <= 5, `conta só o tempo tocando (${r.sec}s; ficou 3s em pausa sem contar)`);
  ok(r.loved?.reacts === 3 && /Rick/.test(r.loved.title) && r.reacts === 3 && r.emojis[0][0] === '🔥', 'mais curtida e emojis certos');
  await call(beto, 'skip'); await sleep(200);
  r = await call(beto, 'recap');
  ok(r.songs === 1, 'música pulada logo não conta');
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/recap-1`, { waitUntil: 'domcontentloaded' });
  await p.type('#nameInput', 'Ana'); await p.$eval('#joinBtn', (e) => e.click()); await sleep(1200);
  const caio = await mk('Caio com um nome bem gran', 'caiocaiocaiocaio3');
  await call(caio, 'add', { input: 'fJ9rUzIMcZQ' });
  await call(caio, 'profile', { name: 'Caio <i>', avatar: '' });
  await p.click('#reactions button'); await sleep(300);
  r = await call(beto, 'recap');
  ok(r.people.map((x) => `${x.name}:${x.added}`).join() === 'Beto:3,Caio <i>:1,Ana:0', 'ranking com o nome atual: ' + r.people.map((x) => `${x.name}:${x.added}`).join());
  ok(!/betobeto|"key"/.test(JSON.stringify(r)), 'não vaza a chave do aparelho');
  await p.$eval('.seg-btn[data-view="history"]', (e) => e.click());
  await p.click('[data-recap]'); await sleep(500);
  ok(await p.$eval('#recapBody', (e) => /Rick Astley/.test(e.textContent) && /Caio <i>/.test(e.textContent)), 'janela mostra os números (nome como texto)');
  await p.screenshot({ path: OUT + '/recap.png' });
  // imagem: intercepta o download
  const data = await p.evaluate(async () => {
    let blob; const o = window.URL.createObjectURL; window.URL.createObjectURL = (x) => { blob = x; return o.call(window.URL, x); };
    const cl = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__dl = this.download; };
    document.querySelector('#recapShare').click();
    for (let i = 0; i < 30 && !blob; i++) await new Promise((r) => setTimeout(r, 100));
    HTMLAnchorElement.prototype.click = cl;
    if (!blob) return null;
    const u = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    return { u, name: window.__dl };
  });
  ok(data && data.u.startsWith('data:image/png') && data.name === 'truejam-recap-1.png', 'gera a imagem ' + data?.name);
  if (data) fs.writeFileSync(OUT + '/recap-img.png', Buffer.from(data.u.split(',')[1], 'base64'));
  await p.keyboard.press('Escape');
  ok(await p.$eval('#recapModal', (e) => e.hidden), 'Esc fecha');
});
