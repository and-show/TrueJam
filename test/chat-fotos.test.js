const { suite, sleep, call, io, BASE, ROOT, OUT } = require('./apoio');

const fs = require('fs');
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

suite('Fotos e GIFs no chat', {}, async ({ ok, b }) => {
  const mk = async (name) => { const s = io(); s.msgs = []; s.on('chat', (m) => s.msgs.push(m)); s.on('state', (x) => (s.st = x)); await call(s, 'join', { roomId: 'img-1', name }); return s; };
  const post = async (t, buf) => { const r = await fetch(`${BASE}/api/img?t=${t}`, { method: 'POST', body: buf, headers: { 'Content-Type': 'image/png' } }); return { code: r.status, ...(await r.json()) }; };
  const send = async (s, buf, d = {}) => post((await call(s, 'imgTicket', d)).ticket, buf);
  const beto = await mk('Beto'); const caio = await mk('Caio');
  ok((await post('inventado', GIF)).code === 403, 'sem ticket: recusa');
  let r = await call(beto, 'imgTicket', { text: 'olha isso' });
  let u = await post(r.ticket, GIF); await sleep(150);
  const m = caio.msgs.at(-1);
  ok(u.ok && m.name === 'Beto' && m.text === 'olha isso' && /^\/api\/img\/[a-f0-9]{24}\.gif$/.test(m.img), 'GIF chega pros outros com legenda');
  ok((await post(r.ticket, GIF)).code === 403, 'ticket só vale uma vez');
  const got = await fetch(BASE + m.img);
  ok(got.headers.get('content-type') === 'image/gif' && got.headers.get('x-content-type-options') === 'nosniff' && Buffer.from(await got.arrayBuffer()).equals(GIF), 'GIF inteiro (animação preservada)');
  ok((await send(beto, Buffer.from('<svg onload=alert(1)>'))).error, 'SVG disfarçado: recusa');
  u = await send(beto, Buffer.concat([GIF, Buffer.alloc(2.2 * 1024 * 1024)]));
  ok(u.code === 413 && /2 MB/.test(u.error), 'maior que 2 MB: ' + u.error);
  caio.emit('chat', { text: 'kkk', replyTo: m.id }); await send(beto, GIF, { replyTo: m.id }); await sleep(200);
  const noCap = beto.msgs.at(-1);
  caio.emit('chat', { text: 'boa', replyTo: noCap.id }); await sleep(200);
  ok(noCap.reply?.name === 'Beto' && beto.msgs.at(-1).reply.text === '📷 Foto', 'responder com foto e responder a uma foto sem legenda');
  ok(/5 imagens/.test((await call(beto, 'imgTicket', {})).error || (await call(beto, 'imgTicket', {})).error || ''), 'limite de 5 por minuto');
  // jogo: legenda não entrega a resposta
  for (const id of ['dQw4w9WgXcQ', 'kJQP7kiw5Fk', 'OPf0YbXqDm0']) await call(caio, 'add', { input: id });
  await call(caio, 'game', { action: 'start' });
  for (let i = 0; i < 40 && caio.st?.game?.phase !== 'play'; i++) await sleep(100);
  await send(caio, GIF, { text: 'despacito' }); await sleep(150);
  ok(beto.msgs.at(-1).img && beto.msgs.at(-1).text === '', 'no jogo a foto vai sem legenda (não entrega a resposta)');
  await call(caio, 'game', { action: 'stop' });

  // tela
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/img-1`, { waitUntil: 'domcontentloaded' });
  await p.type('#nameInput', 'Ana'); await p.$eval('#joinBtn', (e) => e.click()); await sleep(1200);
  fs.writeFileSync(OUT + '/falsa.png', 'nada');
  const inp = await p.$('#imgInput');
  await inp.uploadFile(OUT + '/falsa.png'); await sleep(400);
  ok(await p.$eval('#imgBar', (e) => e.hidden), 'arquivo quebrado: avisa e não anexa');
  await inp.uploadFile(ROOT + '/public/og.png'); await sleep(900);
  ok(await p.$eval('#imgBar', (e) => !e.hidden && /Foto pronta/.test(e.textContent)), 'escolher foto mostra a prévia (não manda sozinha)');
  await p.screenshot({ path: OUT + '/ci1.png' });
  const n = beto.msgs.length;
  await p.type('#chatInput', 'capa nova @Beto'); await p.keyboard.press('Escape'); await p.$eval('#chatForm', (e) => e.requestSubmit()); await sleep(900);
  const mine = beto.msgs.slice(n).find((x) => x.img);
  ok(mine?.text === 'capa nova @Beto' && /\.webp$/.test(mine.img) && await p.$eval('#imgBar', (e) => e.hidden) && await p.$eval('#chatInput', (e) => e.value === ''), 'foto com legenda vai e limpa o campo');
  ok(await p.$$eval('.chat-img img', (a) => a.at(-1).complete && a.at(-1).naturalWidth > 100), 'foto aparece no chat');
  ok(await p.$eval('#messages', (e) => e.scrollHeight - e.scrollTop - e.clientHeight < 5), 'chat rola até a foto');
  // colar
  await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 3000; cv.height = 200; cv.getContext('2d').fillRect(0, 0, 9, 9); const bl = await new Promise((r) => cv.toBlob(r)); const dt = new DataTransfer(); dt.items.add(new File([bl], 'x.png', { type: 'image/png' })); document.querySelector('#chatInput').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  await sleep(600);
  ok(await p.$eval('#imgPrev', (e) => e.naturalWidth) === 1280, 'colar (Ctrl+V) anexa, reduzida pra 1280px');
  await p.click('#imgCancel');
  ok(await p.$eval('#imgBar', (e) => e.hidden), 'cancelar tira a imagem');
  await p.$$eval('.chat-img', (a) => a.at(-1).click()); await sleep(300);
  ok(await p.$eval('#imgModal', (e) => !e.hidden), 'clicar abre grande');
  await p.screenshot({ path: OUT + '/ci2.png' });
  await p.keyboard.press('Escape');
  ok(await p.$eval('#imgModal', (e) => e.hidden), 'Esc fecha');
  await p.screenshot({ path: OUT + '/ci3.png' });
  // mensagem velha sai -> imagem sai da memória
  const flood = await Promise.all([1, 2, 3, 4, 5].map((i) => mk('F' + i)));
  for (let k = 0; k < 5; k++) { for (const f of flood) for (let i = 0; i < 5; i++) f.emit('chat', { text: 'x' + i }); await sleep(k < 4 ? 5100 : 300); }
  ok((await fetch(BASE + m.img)).status === 404, 'imagem some da memória quando a mensagem sai do histórico');
});
