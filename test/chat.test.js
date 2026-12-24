const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

async function bot(room, name) {
  const s = io();
  s.msgs = []; s.reacts = [];
  s.on('chat', (m) => s.msgs.push(m));
  s.on('chatReact', (r) => s.reacts.push(r));
  const r = await call(s, 'join', { roomId: room, name });
  s.me = r.me;
  return s;
}
const lastUser = (s) => [...s.msgs].reverse().find((m) => m.type === 'user');

suite('Chat: responder, reagir e @menções', {}, async ({ ok, b }) => {
  const room = 'ch-' + Date.now().toString(36);
  const beto = await bot(room, 'Beto');
  const caio = await bot(room, 'Caio');
  const weird = await bot(room, 'A.na(');

  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  p.on('dialog', (d) => { ok(false, 'apareceu um alert (XSS!)'); d.dismiss(); });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);

  beto.emit('chat', { text: 'salve' });
  await sleep(500);
  const salve = lastUser(beto);
  const sel = `.msg[data-id="${salve.id}"]`;
  await p.waitForSelector(sel, { timeout: 5000 });
  await p.hover(sel);
  ok(await p.$eval(`${sel} .mtools`, (e) => getComputedStyle(e).display === 'flex'), 'passar o mouse mostra ↩ e as reações');
  await p.screenshot({ path: OUT + '/c1-hover.png' });
  await p.click(`${sel} .mtools [data-mreact="👍"]`);
  await sleep(400);
  ok(JSON.stringify(beto.reacts.at(-1)) === JSON.stringify({ id: salve.id, reacts: { '👍': ['Ana'] } }), 'reação 👍 chega pros outros');
  ok(await p.$eval(`${sel} .mreacts`, (e) => !e.hidden && e.textContent.includes('👍 1') && e.querySelector('.mr.on')), 'aparece "👍 1" marcado');
  caio.emit('chatReact', { id: salve.id, emoji: '👍' });
  await sleep(300);
  ok(await p.$eval(`${sel} .mreacts`, (e) => e.textContent.includes('👍 2')), 'Caio também reage: "👍 2"');
  await p.click(`${sel} .mreacts .mr`);
  await sleep(300);
  ok(await p.$eval(`${sel} .mreacts`, (e) => e.textContent.includes('👍 1') && !e.querySelector('.mr.on')), 'clicar de novo tira a minha');
  caio.emit('chatReact', { id: salve.id, emoji: '💩' });
  caio.emit('chatReact', { id: 'naoexiste', emoji: '👍' });
  await sleep(300);
  ok(beto.reacts.length === 3, 'emoji fora da lista ou mensagem que não existe: ignorado');

  // responder
  await p.hover(sel);
  await p.click(`${sel} .mtools [data-reply]`);
  ok(await p.$eval('#replyBar', (e) => !e.hidden && e.textContent.includes('Respondendo Beto: salve')), 'barra "Respondendo Beto: salve"');
  await p.type('#chatInput', 'opa');
  await p.keyboard.press('Enter');
  await sleep(500);
  const resp = lastUser(beto);
  ok(resp.text === 'opa' && resp.reply && resp.reply.name === 'Beto' && resp.reply.text === 'salve', 'resposta chega com a citação');
  ok(await p.$eval('#replyBar', (e) => e.hidden), 'barra some depois de enviar');
  ok(await p.$eval(`.msg[data-id="${resp.id}"] .quote`, (e) => e.textContent.includes('Beto') && e.textContent.includes('salve')), 'mensagem mostra a citação em cima');
  await p.click(`.msg[data-id="${resp.id}"] .quote`);
  await sleep(200);
  ok(await p.$eval(sel, (e) => e.classList.contains('flash')), 'clicar na citação pisca a mensagem original');
  const fake = await new Promise((r) => { caio.once('chat', r); caio.emit('chat', { text: 'x', replyTo: 'naoexiste' }); });
  ok(!fake.reply, 'responder mensagem que não existe: vai sem citação');

  // menção
  beto.emit('chat', { text: '@ana bora ouvir' });
  await sleep(500);
  const men = lastUser(beto);
  ok(await p.$eval(`.msg[data-id="${men.id}"]`, (e) => e.classList.contains('mention-me') && e.querySelector('.mention.me')?.textContent === '@ana'), '@ana (minúsculo) destaca a mensagem pra Ana');
  caio.emit('chat', { text: 'oi @Beto' });
  await sleep(400);
  const notMe = lastUser(caio);
  ok(await p.$eval(`.msg[data-id="${notMe.id}"]`, (e) => !e.classList.contains('mention-me') && e.querySelector('.mention:not(.me)')), '@Beto aparece colorido mas não destaca pra Ana');
  caio.emit('chat', { text: 'oi @Anabela' });
  await sleep(400);
  ok(await p.$eval(`.msg[data-id="${lastUser(caio).id}"]`, (e) => !e.classList.contains('mention-me')), '@Anabela não conta como @Ana');
  weird.emit('chat', { text: 'teste' });
  beto.emit('chat', { text: 'valeu @A.na( !' });
  await sleep(500);
  ok(await p.$eval(`.msg[data-id="${lastUser(beto).id}"] .mention`, (e) => e.textContent === '@A.na('), 'nome com símbolos (A.na() funciona');
  // responder a mensagem da Ana também chama ela
  const anaMsg = beto.msgs.find((m) => m.name === 'Ana');
  beto.emit('chat', { text: 'kkk', replyTo: anaMsg.id });
  await sleep(400);
  ok(await p.$eval(`.msg[data-id="${lastUser(beto).id}"]`, (e) => e.classList.contains('mention-me')), 'responderem a Ana também destaca pra ela');

  // XSS
  beto.emit('chat', { text: '<img src=x onerror=alert(1)> @Ana <b>oi</b>' });
  await sleep(500);
  ok(await p.$eval('#messages', (e) => !e.querySelector('img, b:not(.quote b)') || [...e.querySelectorAll('b')].every((x) => x.closest('.quote'))) &&
    await p.$eval(`.msg[data-id="${lastUser(beto).id}"] .txt`, (e) => e.textContent.startsWith('<img')), 'HTML na mensagem aparece como texto');

  // autocompletar
  await p.click('#chatInput');
  await p.type('#chatInput', 'ei @Ca');
  await sleep(200);
  ok(await p.$eval('#mentionPop', (e) => !e.hidden && e.textContent.includes('Caio') && !e.textContent.includes('Beto')), '"@Ca" sugere Caio');
  await p.screenshot({ path: OUT + '/c2-mention.png' });
  await p.keyboard.press('Tab');
  ok(await p.$eval('#chatInput', (e) => e.value === 'ei @Caio '), 'Tab completa: "ei @Caio "');
  await p.type('#chatInput', 'e @');
  await sleep(200);
  const n = await p.$$eval('#mentionPop .mp', (a) => a.length);
  ok(n === 3, `"@" sozinho lista os outros 3 (${n})`);
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  const v = await p.$eval('#chatInput', (e) => e.value);
  ok(/^ei @Caio e @\S.* $/.test(v), 'setas + Enter escolhem sem enviar: ' + JSON.stringify(v));
  await p.keyboard.press('Enter');
  await sleep(400);
  ok(lastUser(caio).text === v.trim(), 'Enter de novo envia');
  await p.screenshot({ path: OUT + '/c3-chat.png' });

  // celular: Eva na aba Fila recebe aviso quando é chamada; tocar na mensagem mostra os botões
  const m = await b.newPage();
  await m.emulate(devices['iPhone 13']);
  await m.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await m.$eval('#nameInput', (e) => { e.value = ''; }); await m.type('#nameInput', 'Eva');
  await m.$eval('#joinBtn', (e) => e.click());
  await sleep(1200);
  beto.emit('chat', { text: '@Eva chegou!' });
  await sleep(500);
  ok(await m.$eval('#toast', (e) => !e.hidden && e.textContent.includes('Beto te chamou')), 'celular fora do chat: aviso "Beto te chamou"');
  await m.$$eval('.mtab', (a) => a.find((x) => x.dataset.tab === 'chat').click());
  await sleep(300);
  const last = `.msg[data-id="${lastUser(beto).id}"]`;
  ok(await m.$eval(`${last} .mtools`, (e) => getComputedStyle(e).display === 'none'), 'celular: botões escondidos até tocar');
  await m.$eval(last, (e) => e.click());
  await sleep(200);
  ok(await m.$eval(`${last} .mtools`, (e) => getComputedStyle(e).display === 'flex'), 'celular: tocar na mensagem mostra os botões');
  await m.$eval(`${last} .mtools [data-mreact="🔥"]`, (e) => e.click());
  await sleep(400);
  ok(beto.reacts.at(-1).reacts['🔥']?.includes('Eva'), 'celular: reação funciona');
  await m.screenshot({ path: OUT + '/c4-mob.png' });
});
