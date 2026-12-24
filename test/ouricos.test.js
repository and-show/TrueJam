const { suite, sleep, call, io, BASE, OUT, devices } = require('./apoio');

const PET = /^\/ouricos\/[a-z-]+\.webp$/;

suite('Ouriços como avatar padrão', {}, async ({ ok, b }) => {
  const bot = async (roomId, name, extra = {}) => {
    const s = io();
    s.on('users', (u) => (s.users = u));
    s.on('chat', (m) => (s.last = m));
    s.r = await call(s, 'join', { roomId, name, ...extra });

    return s;
  };
  // servidor
  const many = [];
  for (let i = 0; i < 13; i++) many.push(await bot('cheia', 'P' + i, { cid: 'pessoa0000000000' + String(i).padStart(2, '0') }));
  const imgs = many.map((s) => s.r.me.avatarImg);
  ok(imgs.every((x) => PET.test(x)) && new Set(imgs).size === 13, '13 pessoas sem avatar: 13 ouriços diferentes');
  ok(PET.test((await bot('cheia', 'P14')).r.me.avatarImg), 'a 14ª repete, mas também tem');
  let files = 0;
  for (const u of new Set(imgs)) {
    for (const f of [u, u.replace('.webp', '-g.webp')]) {
      const r = await fetch(BASE + f);
      if (r.ok && r.headers.get('content-type') === 'image/webp' && /max-age=604800/.test(r.headers.get('cache-control'))) files++;
    }
  }
  ok(files === 26, 'os 26 arquivos abrem e ficam em cache: ' + files);
  const emo = await bot('outra', 'Emo', { avatar: '🦊' });
  ok(emo.r.me.avatarImg === '' && emo.r.me.avatar === '🦊', 'quem tem emoji continua com emoji');
  const sonic = '/ouricos/sonic.webp';
  const a1 = await bot('outra', 'A', { img: sonic, autoImg: true });
  const a2 = await bot('outra', 'B', { img: sonic, autoImg: true });
  const a3 = await bot('outra', 'C', { img: sonic });
  ok(a1.r.me.avatarImg === sonic && a2.r.me.avatarImg !== sonic && PET.test(a2.r.me.avatarImg), 'sorteado repetido: servidor dá outro → ' + a2.r.me.avatarImg);
  ok(a3.r.me.avatarImg === sonic, 'escolhido de propósito: pode repetir');
  const me = { cid: 'mesmapessoa000000001', img: '/ouricos/amy.webp', autoImg: true };
  await bot('volta', 'X', me);
  ok((await bot('volta', 'X', me)).r.me.avatarImg === me.img, 'reconectar não troca o ouriço');
  let refused = 0;
  for (const bad of ['/ouricos/../server.js', '/ouricos/x.webp', 'https://a.b/c.png', "/ouricos/sonic.webp');x"]) if ((await call(a1, 'profile', { img: bad })).error) refused++;
  ok(refused === 4, 'endereço inventado é recusado');
  ok((await call(a3, 'profile', { img: '' })).me.avatarImg.startsWith('/ouricos/'), 'sem foto e sem emoji volta pra um ouriço');

  // navegador
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 860 });
  await p.goto(`${BASE}/room/sala`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  const bg = (sel) => p.$eval(sel, (e) => (e.style.backgroundImage.match(/ouricos\/([a-z-]+)\.webp/) || [])[1]);
  const first = await bg('#landingAvatar');
  ok(first && await p.evaluate(() => localStorage.getItem('tj:petAuto') === '1'), 'primeira visita: já vem com ' + first);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(300);
  ok(await bg('#landingAvatar') === first, 'recarregar mantém o mesmo');
  const beto = await bot('sala', 'Beto', { img: `/ouricos/${first}.webp` });
  await p.type('#nameInput', 'Ana');
  await p.$eval('#joinBtn', (e) => e.click());
  await sleep(900);
  const mine = beto.users.find((u) => u.name === 'Ana').avatarImg;
  ok(PET.test(mine) && !mine.includes(`/${first}.`) && await p.evaluate(() => localStorage.getItem('tj:avatarImg')) === mine, 'Beto já usava o mesmo: Ana ganhou outro e o aparelho guardou → ' + mine);
  ok(await p.$$eval('#users .avatar', (a) => a.every((x) => /ouricos/.test(x.style.backgroundImage))), 'ninguém com iniciais');
  await p.evaluate(() => { document.querySelector('#users').click(); document.querySelector('[data-editme]').click(); });
  await sleep(700);
  const grid = await p.$$eval('#petGrid button', (a) => ({ n: a.length, on: a.filter((x) => x.getAttribute('aria-pressed') === 'true').length, names: a.every((x) => x.getAttribute('aria-label')), w: Math.round(a[0].getBoundingClientRect().width) }));
  ok(grid.n === 13 && grid.on === 1 && grid.names && grid.w > 36, 'perfil mostra os 13 com o meu marcado ' + JSON.stringify(grid));
  await p.screenshot({ path: OUT + '/o1-perfil.png' });
  await p.click('[data-pet="/ouricos/shadow.webp"]');
  ok(await bg('#profilePreview') === 'shadow' && await p.$eval('#photoRemove', (e) => e.hidden), 'clicar troca a prévia');
  await p.$eval('#profileSave', (e) => e.click());
  await sleep(500);
  ok(beto.users.find((u) => u.name === 'Ana').avatarImg === '/ouricos/shadow.webp' && await p.evaluate(() => localStorage.getItem('tj:petAuto')) === null, 'salvar: todos veem o Shadow, e agora é fixo');
  beto.emit('chat', { text: 'bora' });
  await p.type('#chatInput', 'oi');
  await p.keyboard.press('Enter');
  await sleep(500);
  ok(beto.last?.avatarImg === '/ouricos/shadow.webp' && await p.$$eval('#messages .mini-av', (a) => a.length) === 2, 'rosto aparece no chat');
  await p.click('#messages .who[data-who="Ana"]');
  await sleep(500);
  const big = await p.$eval('#imgBig', (e) => [e.getAttribute('src'), e.naturalWidth, Math.round(e.getBoundingClientRect().width)]);
  ok(big[0] === '/ouricos/shadow-g.webp' && big[1] === 640 && big[2] === 420, 'ampliado mostra o desenho inteiro ' + big);
  await p.screenshot({ path: OUT + '/o2-grande.png' });
  await p.keyboard.press('Escape');
  await sleep(200);
  await p.click('#users');
  await sleep(400);
  await p.screenshot({ path: OUT + '/o3-sala.png' });

  // celular
  const m = await b.newPage();
  await m.emulate(devices['iPhone SE']);
  await m.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  await m.tap('#landingAvatar');
  await sleep(600);
  await m.screenshot({ path: OUT + '/o4-mob.png' });
  ok(await m.$eval('.profile-sheet', (e) => {
    const r = e.getBoundingClientRect();
    return r.top >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth && (e.scrollHeight <= e.clientHeight || getComputedStyle(e).overflowY === 'auto');
  }), 'celular pequeno: cabe ou rola');
});
