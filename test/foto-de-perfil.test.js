const { suite, sleep, call, io, BASE, ROOT, OUT, devices } = require('./apoio');

const fs = require('fs');

suite('Foto de perfil', {}, async ({ ok, b }) => {
  const beto = io();
  fs.writeFileSync(OUT + '/fake.png', '<script>alert(1)</script> isto não é imagem');
  const room = 'im-' + Date.now().toString(36);
  beto.users = []; beto.msgs = []; beto.reacts = [];
  beto.on('users', (u) => (beto.users = u));
  beto.on('chat', (m) => beto.msgs.push(m));
  beto.on('react', (r) => beto.reacts.push(r));
  await call(beto, 'join', { roomId: room, name: 'Beto' });

  // validação no servidor
  const b64 = (x) => Buffer.from(x).toString('base64');
  const r1 = await call(beto, 'profile', { img: 'data:image/png;base64,' + b64('<script>alert(1)</script>') });
  ok(r1.error, 'texto disfarçado de PNG: recusado');
  const r2 = await call(beto, 'profile', { img: 'data:image/svg+xml;base64,' + b64('<svg onload=alert(1)>') });
  ok(r2.error, 'SVG: recusado');
  const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(70000)]);
  const r3 = await call(beto, 'profile', { img: 'data:image/jpeg;base64,' + big.toString('base64') });
  ok(r3.error, 'imagem grande demais: recusada');
  const png = fs.readFileSync(ROOT + '/public/icons/favicon-32.png');
  const r4 = await call(beto, 'profile', { img: 'data:image/png;base64,' + png.toString('base64') });
  ok(r4.ok && /^\/api\/avatar\/[a-f0-9]{20}\.png$/.test(r4.me.avatarImg), 'PNG de verdade: aceito → ' + r4.me.avatarImg);
  const got = await fetch(BASE + r4.me.avatarImg);
  ok(got.ok && got.headers.get('content-type') === 'image/png' && got.headers.get('x-content-type-options') === 'nosniff' && Buffer.from(await got.arrayBuffer()).equals(png), 'foto servida igualzinha, com tipo certo');
  ok((await fetch(BASE + '/api/avatar/naoexiste.png')).status === 404, 'foto que não existe: 404');
  const r5 = await call(beto, 'profile', { avatar: '🐸', color: '#a59200' });
  ok(r5.me.avatarImg === r4.me.avatarImg, 'salvar sem mandar foto mantém a foto');
  const r6 = await call(beto, 'profile', { img: '' });
  ok(r6.me.avatarImg.startsWith('/ouricos/'), 'img vazio tira a foto (volta pra um ouriço)');

  // navegador: escolher foto na tela inicial
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.goto(`${BASE}/room/${room}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => ['tj:avatarImg', 'tj:avatar', 'tj:color'].forEach((k) => localStorage.removeItem(k)));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(300);
  await p.$eval('#nameInput', (e) => { e.value = ''; });
  await p.type('#nameInput', 'Ana');
  await p.click('#landingAvatar');
  ok(await p.$eval('#photoPick', (e) => e.textContent.includes('Escolher foto')) && await p.$eval('#photoRemove', (e) => e.hidden), 'janela tem "📷 Escolher foto"');
  const input = await p.$('#photoInput');
  await input.uploadFile(OUT + '/fake.png');
  await sleep(600);
  ok(await p.$eval('#toast', (e) => /Não consegui abrir|Escolhe uma imagem/.test(e.textContent)) && await p.$eval('#profilePreview', (e) => /ouricos/.test(e.style.backgroundImage)), 'arquivo falso: avisa e não usa');
  await input.uploadFile(ROOT + '/public/og.png'); // retangular 1200x630
  await sleep(800);
  const prev = await p.$eval('#profilePreview', (e) => ({ img: e.classList.contains('has-img'), bg: e.style.backgroundImage.slice(0, 40) }));
  ok(prev.img && prev.bg.startsWith('url("data:image/'), 'prévia mostra a foto');
  ok(await p.$eval('#photoPick', (e) => e.textContent.includes('Trocar foto')) && await p.$eval('#photoRemove', (e) => !e.hidden), 'botões viram "Trocar foto" e "Tirar foto"');
  const dim = await p.evaluate(async () => {
    const src = getComputedStyle(document.querySelector('#profilePreview')).backgroundImage.slice(5, -2);
    const i = new Image(); i.src = src; await i.decode();
    return [i.naturalWidth, i.naturalHeight, src.length];
  });
  ok(dim[0] === 384 && dim[1] === 384 && dim[2] < 55000, `recortada em quadrado 384x384 (${Math.round(dim[2] / 1024)} KB)`);
  await p.screenshot({ path: OUT + '/i1-modal.png' });
  // escolher emoji tira a foto; trocar de novo pra foto
  await p.click('[data-emo="🦊"]');
  ok(await p.$eval('#profilePreview', (e) => !e.classList.contains('has-img') && e.textContent === '🦊'), 'escolher emoji tira a foto');
  await input.uploadFile(ROOT + '/public/icons/icon-512.png');
  await sleep(800);
  await p.click('#profileSave');
  ok(await p.evaluate(() => /^data:image\/(webp|jpeg)/.test(localStorage.getItem('tj:avatarImg') || '')), 'foto guardada no aparelho');
  ok(await p.$eval('#landingAvatar', (e) => e.classList.contains('has-img')), 'tela inicial mostra a foto');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(1500);
  const ana = beto.users.find((u) => u.name === 'Ana');
  ok(ana && /^\/api\/avatar\/[a-f0-9]{20}\.(webp|jpg)$/.test(ana.avatarImg), 'ao entrar, os outros recebem o endereço da foto: ' + ana?.avatarImg);
  ok(await p.$$eval('#users .avatar.has-img', (a) => a.length) === 2, 'foto aparece na lista de pessoas');
  const loaded = await p.evaluate(async (u) => { const i = new Image(); i.src = u; try { await i.decode(); return i.naturalWidth; } catch { return 0; } }, ana.avatarImg);
  ok(loaded === 384, 'a foto carrega do servidor');
  await p.type('#chatInput', 'oi gente');
  await p.keyboard.press('Enter');
  await p.click('#reactions button');
  await sleep(600);
  const msg = beto.msgs.find((m) => m.text === 'oi gente');
  ok(msg?.avatarImg === ana.avatarImg && beto.reacts.at(-1)?.avatarImg === ana.avatarImg, 'chat e reações levam a foto');
  ok(await p.$eval('#messages', (e) => e.querySelector('.msg .who .mini-av')), 'foto pequena antes do nome no chat');
  await p.click('#users');
  await sleep(200);
  await p.screenshot({ path: OUT + '/i2-room.png' });
  await p.click('#users');

  // tirar a foto dentro da sala
  await p.click('#users');
  await p.click('[data-editme]');
  await p.click('#photoRemove');
  await p.click('#profileSave');
  await sleep(600);
  ok(beto.users.find((u) => u.name === 'Ana').avatarImg === '' && beto.users.find((u) => u.name === 'Ana').avatar === '🦊', '"Tirar foto" volta pro emoji de antes');

  // celular: a janela cabe ou rola
  const m = await b.newPage();
  await m.emulate(devices['iPhone SE']);
  await m.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await m.click('#landingAvatar');
  await sleep(300);
  const fit = await m.$eval('.profile-sheet', (e) => {
    const r = e.getBoundingClientRect();
    const save = document.querySelector('#profileSave').getBoundingClientRect();
    return { top: Math.round(r.top), h: Math.round(r.height), vh: innerHeight, scroll: e.scrollHeight > e.clientHeight, saveVisible: save.bottom <= innerHeight };
  });
  ok(fit.top >= 0 && (fit.saveVisible || fit.scroll), 'celular pequeno: janela cabe ou rola até o Salvar ' + JSON.stringify(fit));
  await m.screenshot({ path: OUT + '/i3-mob.png' });
});
