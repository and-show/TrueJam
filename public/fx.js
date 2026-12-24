// Movimento e efeitos. Só enfeite: se algo aqui falhar ou o aparelho pedir menos movimento,
// o app continua igual. Anima só "transform" e "opacity" (placa de vídeo), pra não atrapalhar o vídeo.
window.FX = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 900px)');
  const on = () => !calm.matches && !document.hidden && typeof Element.prototype.animate === 'function';
  const OUT = 'cubic-bezier(.22, 1, .36, 1)';
  const SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Camada por cima de tudo, onde voam partículas e itens saindo da fila
  let sky;
  const layer = () => {
    if (!sky) {
      sky = document.createElement('div');
      sky.className = 'fx-sky';
      sky.setAttribute('aria-hidden', 'true');
      document.body.append(sky);
    }
    return sky;
  };
  const fly = (el, frames, opts) => {
    layer().append(el);
    const a = el.animate(frames, opts);
    a.onfinish = a.oncancel = () => el.remove();
  };

  // ---------- lista que se move: cada item desliza do lugar antigo pro novo ----------
  // render() troca o conteúdo; "to" é para onde voa o item que virou a música atual
  function list(box, render, { playing, to } = {}) {
    if (!on() || !box.offsetParent) return render();
    const old = new Map([...box.querySelectorAll('.item[data-uid]')].map((el) => [el.dataset.uid, { el, r: el.getBoundingClientRect() }]));
    render();
    const now = [...box.querySelectorAll('.item[data-uid]')];
    let fresh = 0;
    for (const el of now) {
      const was = old.get(el.dataset.uid);
      old.delete(el.dataset.uid);
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight + 200 || r.bottom < -200) continue; // fora da tela: nem anima
      if (was) {
        const dy = was.r.top - r.top;
        if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 420, easing: OUT });
      } else {
        el.animate([{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }],
          { duration: 420, delay: Math.min(fresh++, 8) * 40, easing: SPRING, fill: 'backwards' });
      }
    }
    // quem saiu: vai embora pro lado, ou voa até "tocando agora"
    let gone = 0;
    for (const [uid, { el, r }] of old) {
      if (gone++ > 4 || r.bottom < 0 || r.top > innerHeight) continue;
      el.className = 'item ghost';
      el.removeAttribute('data-uid');
      el.querySelector('.actions')?.remove();
      Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
      const t = uid === playing && to?.offsetParent ? to.getBoundingClientRect() : null;
      fly(el, t
        ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${t.left - r.left}px, ${t.top - r.top}px) scale(.7)` }]
        : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(48px) scale(.96)' }],
      { duration: t ? 520 : 260, easing: OUT });
    }
  }

  // ---------- abas: a pastilha desliza até a aba ativa ----------
  function glide(box) {
    if (!box) return;
    const act = box.querySelector('.active');
    if (!act || !act.offsetWidth) return;
    let g = box.querySelector(':scope > .glide');
    const first = !g;
    if (first) {
      g = document.createElement('i');
      g.className = 'glide';
      g.setAttribute('aria-hidden', 'true');
      box.prepend(g);
      box.classList.add('has-glide');
    }
    if (first) g.style.transition = 'none';
    g.style.width = `${act.offsetWidth}px`;
    g.style.height = `${act.offsetHeight}px`;
    g.style.transform = `translate(${act.offsetLeft}px, ${act.offsetTop}px)`;
    if (first) requestAnimationFrame(() => { g.style.transition = ''; });
  }
  const tabs = [...document.querySelectorAll('.seg, .mtabs')];
  if (window.ResizeObserver) {
    const ro = new ResizeObserver((es) => es.forEach((e) => glide(e.target.closest('.seg, .mtabs'))));
    tabs.forEach((t) => { ro.observe(t); t.querySelectorAll('button').forEach((b) => ro.observe(b)); });
  }

  // ---------- partículas ----------
  // emojis pulando do botão clicado
  function burst(el, emoji) {
    if (!on()) return;
    const r = el.getBoundingClientRect();
    const n = phone.matches ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'fx-bit';
      s.textContent = emoji;
      s.style.left = `${r.left + r.width / 2}px`;
      s.style.top = `${r.top + r.height / 2}px`;
      const ang = -Math.PI / 2 + rnd(-1.15, 1.15), d = rnd(50, 125);
      const x = Math.cos(ang) * d, y = Math.sin(ang) * d;
      fly(s, [
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${rnd(0.7, 1.15)}) rotate(${rnd(-60, 60)}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${x * 1.25}px), calc(-50% + ${y + 70}px)) scale(.5) rotate(${rnd(-140, 140)}deg)`, opacity: 0 },
      ], { duration: rnd(650, 1050), easing: OUT });
    }
  }

  // confete saindo dos dois cantos de baixo de um elemento
  let lastConfetti = 0;
  const PAPER = ['#e8192f', '#ff8a90', '#ffe4d8', '#ffa531', '#fff', '#75c8ec', '#cef375'];
  function confetti(el) {
    if (!on() || !el?.offsetParent || Date.now() - lastConfetti < 1200) return;
    lastConfetti = Date.now();
    const r = el.getBoundingClientRect();
    const base = Math.min(r.bottom, innerHeight) - 10;
    const n = phone.matches ? 26 : 64;
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      const s = document.createElement('i');
      s.className = 'fx-paper';
      s.style.background = PAPER[i % PAPER.length];
      s.style.left = `${left ? r.left + 16 : r.right - 16}px`;
      s.style.top = `${base}px`;
      const x = (left ? 1 : -1) * rnd(0.05, 0.62) * r.width, up = -rnd(0.45, 1.05) * Math.min(r.height, 520);
      const spin = `rotate3d(${rnd(-1, 1).toFixed(2)}, ${rnd(-1, 1).toFixed(2)}, .4, `;
      fly(s, [
        { transform: `translate(0, 0) ${spin}0deg)`, opacity: 1, easing: 'cubic-bezier(.1, .8, .3, 1)' },
        { transform: `translate(${x * 0.8}px, ${up}px) ${spin}${rnd(300, 700)}deg)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.4, 0, .8, .6)' },
        { transform: `translate(${x}px, ${rnd(20, 120)}px) ${spin}${rnd(900, 1500)}deg)`, opacity: 0 },
      ], { duration: rnd(1700, 2900) });
    }
  }

  // ---------- texto que troca (nome da música) ----------
  function swapText(el, text, delay = 0) {
    if (el.textContent === text) return false;
    el.textContent = text;
    if (on()) {
      el.animate([{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay, easing: OUT, fill: 'backwards' });
    }
    return true;
  }

  // Pulinho. "since" continua de onde estava quando a lista é redesenhada no meio da animação
  function pop(el, since = 0) {
    if (!on() || !el || since > 480) return;
    const a = el.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: SPRING });
    a.currentTime = since;
  }

  // ---------- barra deslizante: pinta o pedaço já percorrido ----------
  function range(el) {
    const p = `${((el.value - el.min) / (el.max - el.min || 1) * 100).toFixed(1)}%`;
    if (el.dataset.p === p) return;
    el.dataset.p = p;
    el.style.setProperty('--p', p);
  }
  document.addEventListener('input', (e) => { if (e.target.type === 'range') range(e.target); });

  // ---------- ondinha onde clicou ----------
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('.btn, .icon-btn, .chip, .react-btn, .mtab, .open-room');
    if (!b || b.disabled || !on()) return;
    const r = b.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const box = document.createElement('span');
    box.className = 'fx-rip';
    const dot = document.createElement('i');
    Object.assign(dot.style, { width: `${size}px`, height: `${size}px`, left: `${e.clientX - r.left - size / 2}px`, top: `${e.clientY - r.top - size / 2}px` });
    box.append(dot);
    b.append(box);
    const a = dot.animate([{ transform: 'scale(0)', opacity: 0.35 }, { transform: 'scale(1)', opacity: 0 }], { duration: 560, easing: OUT });
    a.onfinish = a.oncancel = () => box.remove();
  });

  // ---------- tela inicial: cartão inclina com o mouse e uma turma flutua em volta ----------
  const landing = document.querySelector('#landing');
  const card = landing?.querySelector('.card');
  if (card && matchMedia('(hover: hover)').matches) {
    let raf = 0;
    landing.addEventListener('pointermove', (e) => {
      if (raf || !on()) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / innerWidth, y = (e.clientY - r.top - r.height / 2) / innerHeight;
        card.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
        card.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
      });
    });
  }
  // [ouriço, cor, x%, y%, tamanho, duração]
  const CREW = [['sonic', '#ffa805', 13, 20, 104, 9], ['amy', '#a2faf8', 21, 66, 84, 11], ['shadow', '#fed1bf', 6, 48, 72, 8],
    ['tails', '#75c8ec', 82, 18, 92, 10], ['knuckles', '#cef375', 88, 56, 108, 12], ['rouge', '#da71c4', 76, 78, 76, 9]];
  if (landing && !landing.hidden && !phone.matches) {
    const crew = document.createElement('div');
    crew.className = 'crew';
    crew.setAttribute('aria-hidden', 'true');
    crew.innerHTML = CREW.map(([n, c, x, y, s, d], i) =>
      `<i style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;background-color:${c};background-image:url('/ouricos/${n}.webp');--d:${d}s;--i:${i}"></i>`).join('');
    landing.prepend(crew);
  }

  return { list, glide, tabs: () => tabs.forEach(glide), burst, confetti, swapText, pop, range };
})();
