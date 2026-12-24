// No celular, tocar em Chat tem que mostrar a conversa e o campo de escrever inteiros, com ou sem teclado.
const { suite, sleep, call, io, parado, BASE, OUT, devices } = require('./apoio');

// onde cada parte está na tela e o que está por cima do campo de escrever
const medir = (p) => p.evaluate(() => {
  const r = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return { top: Math.round(q.top), bottom: Math.round(q.bottom), h: Math.round(q.height) }; };
  const campo = document.querySelector('#chatInput');
  const c = campo.getBoundingClientRect();
  const m = document.querySelector('#messages');
  const mini = document.querySelector('#mini');
  return {
    abas: r('.mtabs'), chat: r('.chat'), msgs: r('#messages'), campo: r('#chatForm'), tela: window.visualViewport.height,
    mini: mini.checkVisibility() ? r('#mini').top : null,
    livre: document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2) === campo,
    fim: m.scrollHeight - m.scrollTop - m.clientHeight < 5,
    lado: document.documentElement.scrollWidth <= innerWidth,
  };
});

suite('Chat no celular', {}, async ({ ok, b }) => {
  const beto = io();
  await call(beto, 'join', { roomId: 'chat-cel', name: 'Beto' });
  for (let i = 0; i < 12; i++) { beto.emit('chat', { text: `mensagem ${i} pra encher o chat e ver se cabe tudo na tela` }); await sleep(1010); }

  for (const [nome, comMusica] of [['iPhone SE', false], ['iPhone SE', true], ['iPhone 13', true], ['Pixel 5', true]]) {
    if (comMusica) await call(beto, 'add', { input: 'dQw4w9WgXcQ' });
    const aqui = `${nome}${comMusica ? '' : ' sem música'}`;
    const p = await b.newPage();
    await p.emulate(devices[nome]);
    await p.goto(`${BASE}/room/chat-cel`, { waitUntil: 'domcontentloaded' });
    await sleep(300);
    await p.$eval('#nameInput', (e) => { e.value = 'Ana'; });
    await p.$eval('#joinBtn', (e) => e.click());
    await sleep(1200);
    await p.$eval('.mtab[data-tab="chat"]', (e) => e.click());
    await sleep(1200);
    await parado(p);
    let t = await medir(p);
    ok(t.abas.top >= 0 && t.campo.bottom <= (t.mini ?? t.tela) && t.livre, `${aqui}: abas e campo de escrever na tela, sem nada por cima ${JSON.stringify(t)}`);
    ok(t.msgs.h >= 0.55 * t.tela - 40 && t.fim && t.lado, `${aqui}: a conversa ocupa a maior parte da tela e mostra a última mensagem (${t.msgs.h} de ${t.tela}px)`);
    await p.screenshot({ path: `${OUT}/chat-cel-${nome.replace(' ', '-')}${comMusica ? '' : '-vazio'}.png` });

    // rolagem suave que não acontece (celular ocupado): vai direto; mas se a pessoa mexeu, deixa ela em paz
    for (const mexeu of [false, true]) {
      await p.evaluate((mexeu) => {
        scrollTo(0, 0);
        const abas = document.querySelector('.mtabs');
        const rolar = Element.prototype.scrollIntoView;
        abas.scrollIntoView = (o) => { if (o.behavior !== 'smooth') rolar.call(abas, o); };
        document.querySelector('.mtab[data-tab="chat"]').click();
        if (mexeu) window.dispatchEvent(new Event('touchstart'));
      }, mexeu);
      await sleep(1100);
      const topo = (await medir(p)).abas.top;
      ok(mexeu ? topo > 100 : topo < 100, `${aqui}: ${mexeu ? 'quem rolou sozinho não é puxado de volta' : 'rolagem que falhou é completada'} (abas em ${topo}px)`);
    }
    await p.evaluate(() => { delete document.querySelector('.mtabs').scrollIntoView; });

    // teclado: o navegador de teste não tem um, então finge que a área visível encolheu
    const teclado = (px) => p.evaluate((px) => {
      const alto = document.documentElement.clientHeight - px;
      Object.defineProperty(window.visualViewport, 'height', { get: () => alto, configurable: true });
      window.visualViewport.dispatchEvent(new Event('resize'));
    }, px);
    await p.focus('#chatInput');
    await teclado(300);
    await sleep(300);
    t = await medir(p);
    ok(t.abas.top >= 0 && t.campo.bottom <= t.tela && t.livre && t.mini === null && t.fim && t.msgs.h >= 90, `${aqui}: com o teclado aberto o campo fica em cima dele ${JSON.stringify(t)}`);

    // enviar não fecha o teclado e a mensagem aparece
    await p.type('#chatInput', `oi do ${nome}`);
    const [x, y] = await p.$eval('#chatForm [type="submit"]', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.click(x, y);
    await sleep(700);
    t = await medir(p);
    ok(await p.evaluate((n) => document.activeElement.id === 'chatInput' && document.querySelector('#messages').lastElementChild.textContent.includes(`oi do ${n}`), nome) && t.fim, `${aqui}: enviar mantém o teclado e rola até a mensagem`);
    await teclado(0);
    await sleep(300);
    t = await medir(p);
    ok(t.campo.bottom <= (t.mini ?? t.tela) && t.livre && t.fim, `${aqui}: fechou o teclado, volta ao normal`);

    // avisos não tampam o campo
    await p.evaluate(() => { const a = document.querySelector('#toast'); a.textContent = 'Aviso de teste'; a.hidden = false; });
    await sleep(600);
    ok((await medir(p)).livre, `${aqui}: aviso não tampa o campo`);
    await p.close();
  }
});
