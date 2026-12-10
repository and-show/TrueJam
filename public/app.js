(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const els = {
    landing: $('#landing'), app: $('#app'),
    nameInput: $('#nameInput'), joinExisting: $('#joinExisting'), joinBtn: $('#joinBtn'), joinCode: $('#joinCode'),
    createBox: $('#createBox'), createBtn: $('#createBtn'), codeInput: $('#codeInput'), codeBtn: $('#codeBtn'),
    landingError: $('#landingError'),
    roomCode: $('#roomCode'), copyBtn: $('#copyBtn'), users: $('#users'),
    emptyPlayer: $('#emptyPlayer'), unlockBtn: $('#unlockBtn'),
    nowTitle: $('#nowTitle'), nowSub: $('#nowSub'),
    playBtn: $('#playBtn'), skipBtn: $('#skipBtn'), curTime: $('#curTime'), seek: $('#seek'), durTime: $('#durTime'),
    muteBtn: $('#muteBtn'), volume: $('#volume'),
    addForm: $('#addForm'), addInput: $('#addInput'), addBtn: $('#addBtn'), addError: $('#addError'),
    results: $('#results'), resultsList: $('#resultsList'), closeResults: $('#closeResults'),
    queue: $('#queue'), queueCount: $('#queueCount'), shuffleBtn: $('#shuffleBtn'),
    reactions: $('#reactions'), reactLayer: $('#reactLayer'),
    messages: $('#messages'), chatForm: $('#chatForm'), chatInput: $('#chatInput'),
    toast: $('#toast'),
    layout: $('.layout'), tabQueueCount: $('#tabQueueCount'), chatBadge: $('#chatBadge'),
    lastRoomBtn: $('#lastRoomBtn'), lastRoomCode: $('#lastRoomCode'),
    installBtn: $('#installBtn'), installTop: $('#installTop'), iosModal: $('#iosModal'), iosClose: $('#iosClose'),
  };

  const ICONS = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    skip: '<svg viewBox="0 0 24 24"><path d="M5 5.5v13a1 1 0 0 0 1.53.85L16 13.2V18h2V6h-2v4.8L6.53 4.65A1 1 0 0 0 5 5.5z"/></svg>',
    vol: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm18.7 1.3-1.4-1.4L18 11.17l-2.3-2.3-1.4 1.42L16.6 12.6l-2.3 2.3 1.4 1.4 2.3-2.3 2.3 2.3 1.4-1.4-2.3-2.3z"/></svg>',
    playNow: '<svg viewBox="0 0 24 24"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"/></svg>',
    remove: '<svg viewBox="0 0 24 24"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7l-1.4-1.4L9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z"/></svg>',
    add: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M4 6h11v2H4zm0 5h11v2H4zm0 5h7v2H4zm13-1v-4l5 3-5 3z"/></svg>',
  };

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------
  const socket = io();
  let me = null;
  let myName = '';
  let roomId = null;
  let joined = false;
  let state = null; // { current, queue, playing, position, updatedAt }
  let clockOffset = 0; // relógio do servidor - relógio local (ms)
  let searchEnabled = false;

  let player = null;
  let playerReady = false;
  let loadedUid = null;
  let reportedDuration = false;
  let wantPlaySince = 0;
  let seeking = false;
  let erroredUid = null; // música que deu erro só neste navegador (não fica tentando tocar)

  // Motor de sincronia
  let rate = 1; // velocidade atual (1.05 / 0.95 para corrigir diferenças pequenas sem pular)
  let settleUntil = 0; // depois de um seek, espera o player estabilizar antes de medir
  let checkSeekLead = false;
  let seekLead = Number(localStorage.getItem('tj:seekLead')) || 0.15; // compensação aprendida do tempo de buffer
  let driftSamples = [];
  let lastDrift = null;
  let startTimer = null;
  let prerollMuted = false;
  let muted = localStorage.getItem('tj:muted') === '1';
  let volume = Number(localStorage.getItem('tj:volume') ?? 80);

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (t) => {
    t = Math.max(0, Math.floor(t || 0));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(s).padStart(2, '0');
  };
  const serverNow = () => Date.now() + clockOffset;
  const fmtTotal = (t) => {
    const m = Math.round(t / 60);
    return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}min` : `${m} min`;
  };

  // Posição oficial da sala agora. Se updatedAt está no futuro, a música está "agendada"
  // para começar naquele instante: todos seguram em position até lá.
  function expectedPos() {
    if (!state || !state.current) return 0;
    const p = state.playing ? state.position + Math.max(0, serverNow() - state.updatedAt) / 1000 : state.position;
    return Math.max(0, p);
  }
  const msUntilStart = () => (state?.playing ? state.updatedAt - serverNow() : 0);

  function duration() {
    let d = 0;
    if (playerReady && state?.current && loadedUid === state.current.uid) d = player.getDuration?.() || 0;
    return d || state?.current?.duration || 0;
  }

  let toastTimer;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (els.toast.hidden = true), 3200);
  }

  const emit = (event, data) =>
    new Promise((resolve) => (data === undefined ? socket.emit(event, resolve) : socket.emit(event, data, resolve)));

  // ---------------------------------------------------------------------------
  // Tela inicial
  // ---------------------------------------------------------------------------
  const pathMatch = location.pathname.match(/^\/room\/([a-z0-9-]{3,32})\/?$/i);
  els.nameInput.value = localStorage.getItem('tj:name') || '';
  if (pathMatch) {
    roomId = pathMatch[1].toLowerCase();
    els.joinCode.textContent = roomId;
    els.joinExisting.hidden = false;
    els.createBox.hidden = true;
  }
  (els.nameInput.value ? (pathMatch ? els.joinBtn : els.createBtn) : els.nameInput).focus();

  function randomId() {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    return [...crypto.getRandomValues(new Uint8Array(6))].map((b) => abc[b % abc.length]).join('');
  }

  function getName() {
    const n = els.nameInput.value.trim();
    if (!n) {
      els.landingError.textContent = 'Digite seu nome primeiro 🙂';
      els.nameInput.focus();
      return null;
    }
    localStorage.setItem('tj:name', n);
    return n;
  }

  els.createBtn.onclick = () => { const n = getName(); if (n) enterRoom(randomId(), n); };
  els.joinBtn.onclick = () => { const n = getName(); if (n) enterRoom(roomId, n); };
  els.codeBtn.onclick = () => {
    const n = getName();
    if (!n) return;
    let c = els.codeInput.value.trim();
    const m = c.match(/room\/([a-z0-9-]+)/i);
    if (m) c = m[1];
    c = c.toLowerCase();
    if (!/^[a-z0-9-]{3,32}$/.test(c)) { els.landingError.textContent = 'Código de sala inválido'; return; }
    enterRoom(c, n);
  };
  els.nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') (pathMatch ? els.joinBtn : els.createBtn).click();
  });
  els.codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') els.codeBtn.click(); });

  // Atalho para voltar à última jam (útil principalmente abrindo pelo ícone do app)
  const lastRoom = localStorage.getItem('tj:lastRoom');
  if (!pathMatch && lastRoom && /^[a-z0-9-]{3,32}$/.test(lastRoom)) {
    els.lastRoomCode.textContent = lastRoom;
    els.lastRoomBtn.hidden = false;
    els.lastRoomBtn.onclick = () => { const n = getName(); if (n) enterRoom(lastRoom, n); };
  }

  // ---------------------------------------------------------------------------
  // Instalar como app (PWA)
  //  - Android/Chrome/Edge: o navegador avisa que dá para instalar e a gente mostra o botão.
  //  - iPhone: a Apple não deixa o site abrir o "instalar", então mostramos o passo a passo.
  // ---------------------------------------------------------------------------
  const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installPrompt = null;

  function updateInstallUI() {
    const show = !isStandalone && Boolean(installPrompt || isIOS);
    els.installBtn.hidden = !show;
    els.installTop.hidden = !show;
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    updateInstallUI();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    updateInstallUI();
    toast('TrueJam instalado! Procure o ícone 🎧 na sua tela inicial');
  });
  async function install() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice.catch(() => {});
      installPrompt = null;
      updateInstallUI();
    } else if (isIOS) {
      els.iosModal.hidden = false;
    }
  }
  els.installBtn.onclick = install;
  els.installTop.onclick = install;
  els.iosClose.onclick = () => { els.iosModal.hidden = true; };
  els.iosModal.addEventListener('click', (e) => { if (e.target === els.iosModal) els.iosModal.hidden = true; });
  updateInstallUI();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  window.addEventListener('popstate', () => location.reload());

  function enterRoom(id, name) {
    roomId = id;
    localStorage.setItem('tj:lastRoom', id);
    myName = name;
    if (location.pathname !== `/room/${id}`) history.pushState(null, '', `/room/${id}`);
    els.landing.hidden = true;
    els.app.hidden = false;
    els.roomCode.textContent = id;
    joined = true;
    if (socket.connected) doJoin();
    loadYouTube();
    fetch('/api/config').then((r) => r.json()).then((c) => {
      searchEnabled = Boolean(c.search);
      if (searchEnabled) {
        els.addInput.placeholder = isMobile()
          ? 'Buscar música ou colar link'
          : 'Pesquise uma música ou cole um link de vídeo/playlist do YouTube';
      }
    }).catch(() => {});
  }

  async function doJoin() {
    // Se o servidor reiniciou (nova versão, etc.), manda o que estava tocando para a sala voltar igual.
    const restore = state && (state.current || state.queue.length)
      ? { current: state.current, queue: state.queue, playing: state.playing, position: expectedPos() }
      : undefined;
    const res = await emit('join', { roomId, name: myName, restore });
    if (!res || res.error) return toast(res?.error || 'Não deu para entrar na sala');
    me = res.me;
    els.messages.innerHTML = '';
    res.chat.forEach(addChat);
    await syncClock();
    setState(res.state);
  }

  socket.on('connect', () => { if (joined) doJoin(); });
  socket.on('disconnect', () => { if (joined) toast('Conexão perdida, reconectando…'); });

  // ---------------------------------------------------------------------------
  // Sincronia de relógio (estilo NTP): pega a amostra com menor ida-e-volta
  // ---------------------------------------------------------------------------
  async function syncClock() {
    const samples = [];
    for (let i = 0; i < 5; i++) {
      const t0 = Date.now();
      const st = await emit('ping-time');
      const t1 = Date.now();
      if (typeof st === 'number') samples.push({ rtt: t1 - t0, off: st - (t0 + t1) / 2 });
    }
    if (samples.length) {
      samples.sort((a, b) => a.rtt - b.rtt);
      clockOffset = samples[0].off;
    }
  }
  setInterval(() => { if (joined && socket.connected) syncClock(); }, 30000);

  // ---------------------------------------------------------------------------
  // Eventos da sala
  // ---------------------------------------------------------------------------
  socket.on('state', setState);
  socket.on('users', renderUsers);
  socket.on('chat', addChat);
  socket.on('react', showReaction);

  function setState(s) {
    const changed = !state || s.updatedAt !== state.updatedAt || s.playing !== state.playing;
    state = s;
    if (changed && playerReady) resetCorrection();
    renderNow();
    renderQueue();
    applyState();
  }

  // ---------------------------------------------------------------------------
  // Player do YouTube
  // ---------------------------------------------------------------------------
  let ytLoading = false;
  function loadYouTube() {
    if (ytLoading) return;
    ytLoading = true;
    window.onYouTubeIframeAPIReady = createPlayer;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  function createPlayer() {
    player = new YT.Player('player', {
      width: '100%',
      height: '100%',
      playerVars: { controls: 0, disablekb: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0, modestbranding: 1 },
      events: {
        onReady: () => {
          playerReady = true;
          applyVolume();
          applyState();
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) {
            wantPlaySince = 0;
            els.unlockBtn.hidden = true;
          }
          if (e.data === YT.PlayerState.ENDED && loadedUid && state?.current?.uid === loadedUid) {
            socket.emit('ended', { uid: loadedUid });
          }
        },
        onError: (e) => {
          if (!loadedUid || erroredUid === loadedUid) return;
          erroredUid = loadedUid;
          els.unlockBtn.hidden = true;
          socket.emit('playerError', { uid: loadedUid, code: e.data });
          // Se os outros conseguirem tocar, a música segue para eles; só este navegador fica de fora.
          showAddError(e.data === 101 || e.data === 150
            ? 'Essa música não abriu no seu navegador. Se ninguém da sala conseguir, ela é pulada. No Brave, desligar os Shields (ícone do leão) para este site costuma resolver.'
            : 'Essa música não abriu no seu navegador. Tente recarregar a página (Ctrl+F5).');
        },
      },
    });
  }

  function applyState() {
    if (!playerReady || !state) return;
    const cur = state.current;
    if (!cur) {
      if (loadedUid) { player.stopVideo(); loadedUid = null; }
      els.unlockBtn.hidden = true;
      return;
    }
    if (cur.uid !== loadedUid) {
      loadedUid = cur.uid;
      if (erroredUid) { erroredUid = null; showAddError(''); }
      reportedDuration = false;
      wantPlaySince = 0;
      resetCorrection();
      const start = expectedPos();
      if (state.playing) {
        // Carrega já tocando (mudo se ainda não for a hora) para bufferizar; o syncTick segura até o início.
        if (msUntilStart() > 0) setPrerollMute(true);
        player.loadVideoById({ videoId: cur.videoId, startSeconds: start });
      } else {
        player.cueVideoById({ videoId: cur.videoId, startSeconds: start });
      }
    }
    scheduleStart();
    syncTick();
  }

  // Dispara o play exatamente no instante agendado (sem esperar o próximo tick).
  function scheduleStart() {
    clearTimeout(startTimer);
    const ms = msUntilStart();
    if (ms > 0) startTimer = setTimeout(() => { setPrerollMute(false); syncTick(); }, ms);
  }

  function setPrerollMute(on) {
    if (prerollMuted === on) return;
    prerollMuted = on;
    applyVolume();
  }

  function setRate(r) {
    if (r === rate) return;
    rate = r;
    player.setPlaybackRate(r);
  }

  function resetCorrection() {
    driftSamples = [];
    lastDrift = null;
    settleUntil = Date.now() + 1000;
    if (playerReady && rate !== 1) setRate(1);
  }

  const median = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

  // Roda 4x por segundo: compara o player local com onde a sala "deveria" estar.
  //  - diferença grande (> 1s): pula direto pro ponto certo (com compensação aprendida do buffer)
  //  - diferença pequena (> 40ms): acelera/desacelera 5–10% até alcançar (inaudível, sem travadas)
  function syncTick() {
    if (!playerReady || !state?.current || loadedUid !== state.current.uid || erroredUid === loadedUid) return;
    const S = YT.PlayerState;
    const ps = player.getPlayerState();
    const exp = expectedPos();
    const now = Date.now();

    if (!reportedDuration && ps === S.PLAYING && player.getDuration() > 0) {
      reportedDuration = true;
      socket.emit('duration', { uid: loadedUid, duration: player.getDuration() });
    }

    // Agendado para começar daqui a pouco: fica parado (bufferizado) na posição de início.
    if (state.playing && msUntilStart() > 0) {
      if (ps === S.PLAYING) player.pauseVideo();
      if ((ps === S.PLAYING || ps === S.PAUSED) && Math.abs(player.getCurrentTime() - exp) > 0.05) player.seekTo(exp, true);
      if (rate !== 1) setRate(1);
      settleUntil = now + 600;
      return;
    }
    if (prerollMuted) setPrerollMute(false);

    if (state.playing) {
      if (ps === S.PLAYING) {
        wantPlaySince = 0;
        if (now < settleUntil) return;
        const raw = player.getCurrentTime() - exp;
        driftSamples.push(raw);
        if (driftSamples.length > 3) driftSamples.shift();
        const drift = median(driftSamples);
        lastDrift = drift;

        if (checkSeekLead && driftSamples.length >= 3) {
          // Aprende quanto o player atrasa depois de um seek, para os próximos caírem certinho.
          checkSeekLead = false;
          seekLead = Math.min(1.5, Math.max(0, seekLead - drift * 0.7));
          localStorage.setItem('tj:seekLead', seekLead.toFixed(3));
        }

        const abs = Math.abs(drift);
        if (abs > 1) {
          setRate(1);
          player.seekTo(exp + seekLead, true);
          driftSamples = [];
          settleUntil = now + 1200;
          checkSeekLead = true;
        } else if (abs > 0.04 || (rate !== 1 && abs > 0.012 && Math.sign(drift) === (rate > 1 ? -1 : 1))) {
          const step = abs > 0.3 ? 0.1 : 0.05;
          setRate(drift < 0 ? 1 + step : 1 - step); // atrasado → acelera; adiantado → desacelera
        } else if (rate !== 1) {
          setRate(1);
        }
      } else if (ps === S.ENDED) {
        const d = duration();
        if (d && exp < d - 2) player.seekTo(exp, true); // alguém voltou a música
      } else if (ps !== S.BUFFERING) {
        // Não está tocando mas deveria (carregando, pausado, ou autoplay bloqueado).
        player.playVideo();
        if (!wantPlaySince) wantPlaySince = now;
        else if (now - wantPlaySince > 3000) els.unlockBtn.hidden = false;
      }
    } else {
      els.unlockBtn.hidden = true;
      if (rate !== 1) setRate(1);
      lastDrift = null;
      if (ps === S.PLAYING || ps === S.BUFFERING) player.pauseVideo();
      else if (ps === S.PAUSED && Math.abs(player.getCurrentTime() - exp) > 0.05) player.seekTo(exp, true);
    }
  }
  setInterval(syncTick, 250);

  els.unlockBtn.onclick = () => {
    els.unlockBtn.hidden = true;
    wantPlaySince = 0;
    if (state?.playing) {
      player.seekTo(expectedPos(), true);
      player.playVideo();
    }
  };

  function applyVolume() {
    els.volume.value = volume;
    els.muteBtn.innerHTML = muted || volume === 0 ? ICONS.mute : ICONS.vol;
    if (!playerReady) return;
    player.setVolume(volume);
    muted || prerollMuted ? player.mute() : player.unMute();
  }

  // ---------------------------------------------------------------------------
  // Controles
  // ---------------------------------------------------------------------------
  els.skipBtn.innerHTML = ICONS.skip;
  applyVolume();

  els.playBtn.onclick = () => {
    if (!state?.current) return toast('Adicione uma música primeiro');
    socket.emit(state.playing ? 'pause' : 'play');
  };
  els.skipBtn.onclick = () => { if (state?.current) socket.emit('skip'); };

  els.seek.addEventListener('input', () => { seeking = true; });
  els.seek.addEventListener('change', () => {
    seeking = false;
    const d = duration();
    if (d && state?.current) socket.emit('seek', { time: (els.seek.value / 1000) * d });
  });

  els.volume.addEventListener('input', () => {
    volume = Number(els.volume.value);
    muted = volume === 0;
    localStorage.setItem('tj:volume', volume);
    localStorage.setItem('tj:muted', muted ? '1' : '0');
    applyVolume();
  });
  els.muteBtn.onclick = () => {
    muted = !muted;
    if (!muted && volume === 0) volume = 50;
    localStorage.setItem('tj:muted', muted ? '1' : '0');
    applyVolume();
  };

  els.copyBtn.onclick = async () => {
    const link = `${location.origin}/room/${roomId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copiado! Manda pros amigos 🎉');
    } catch {
      prompt('Copie o link da jam:', link);
    }
  };

  document.addEventListener('keydown', (e) => {
    if (els.app.hidden || e.target.closest('input, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); els.playBtn.click(); }
  });

  // Atualiza barra de progresso e botão de play ~4x por segundo
  setInterval(() => {
    if (els.app.hidden) return;
    const d = duration();
    const t = d ? Math.min(expectedPos(), d) : expectedPos();
    if (!seeking) els.seek.value = d ? (t / d) * 1000 : 0;
    els.curTime.textContent = fmt(seeking && d ? (els.seek.value / 1000) * d : t);
    els.durTime.textContent = fmt(d);
    const icon = state?.playing ? 'pause' : 'play';
    if (els.playBtn.dataset.icon !== icon) {
      els.playBtn.dataset.icon = icon;
      els.playBtn.innerHTML = ICONS[icon];
    }
  }, 250);

  // ---------------------------------------------------------------------------
  // Adicionar músicas / busca
  // ---------------------------------------------------------------------------
  const looksLikeLink = (v) => /youtu\.?be|^https?:\/\//i.test(v) || (!searchEnabled && /^[\w-]{11}$/.test(v));

  function showAddError(msg) {
    els.addError.textContent = msg || '';
    els.addError.hidden = !msg;
  }

  els.addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = els.addInput.value.trim();
    if (!v) return;
    showAddError('');
    if (looksLikeLink(v)) addVideo(v);
    else if (searchEnabled) search(v);
    else showAddError('Ainda não dá para pesquisar pelo nome. Abra a música no YouTube, copie o link da barra de endereço (ou Compartilhar → Copiar link) e cole aqui.');
  });

  async function addVideo(input, next = false) {
    els.addBtn.disabled = true;
    showAddError('');
    const hadCurrent = Boolean(state?.current);
    const timeout = new Promise((r) => setTimeout(() => r({ error: 'O servidor não respondeu. Ele está ligado? Tente recarregar a página.' }), 10000));
    const res = await Promise.race([emit('add', { input, next }), timeout]);
    els.addBtn.disabled = false;
    if (!res || res.error) return showAddError(res?.error || 'Não deu para adicionar');
    els.addInput.value = '';
    if (res.added) toast(`Playlist “${res.playlist}”: ${res.added} músicas na fila${res.skipped ? ` (${res.skipped} não podem tocar aqui)` : ''}`);
    else toast(next ? 'Vai tocar a seguir!' : hadCurrent ? 'Adicionada à fila!' : 'Tocando agora!');
  }

  async function search(q) {
    els.addBtn.disabled = true;
    els.results.hidden = false;
    els.resultsList.innerHTML = '<div class="placeholder">Procurando…</div>';
    try {
      const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      els.resultsList.innerHTML = data.items.length
        ? data.items.map((it) => `
          <div class="item">
            <img src="${esc(it.thumb)}" alt="" loading="lazy">
            <div class="meta">
              <div class="item-title" title="${esc(it.title)}">${esc(it.title)}</div>
              <div class="sub">${esc([it.author, it.duration ? fmt(it.duration) : ''].filter(Boolean).join(' · '))}</div>
            </div>
            <div class="actions">
              <button class="icon-btn sm" data-add="${esc(it.videoId)}" title="Adicionar à fila">${ICONS.add}</button>
              <button class="icon-btn sm" data-next="${esc(it.videoId)}" title="Tocar a seguir">${ICONS.next}</button>
            </div>
          </div>`).join('')
        : '<div class="placeholder">Nada encontrado 😶</div>';
    } catch (err) {
      els.resultsList.innerHTML = `<div class="placeholder">${esc(err.message || 'Falha na busca')}</div>`;
    } finally {
      els.addBtn.disabled = false;
    }
  }

  els.resultsList.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.add) addVideo(b.dataset.add);
    if (b.dataset.next) addVideo(b.dataset.next, true);
  });
  els.closeResults.onclick = () => { els.results.hidden = true; };
  els.shuffleBtn.onclick = () => socket.emit('shuffle');

  // ---------------------------------------------------------------------------
  // Reações: o emoji sobe flutuando por cima do vídeo para todo mundo
  // ---------------------------------------------------------------------------
  const REACTIONS = ['🔥', '😂', '❤️', '👏', '😮', '🎉'];
  els.reactions.innerHTML = REACTIONS.map((e) => `<button class="react-btn" type="button" data-emoji="${e}" title="Reagir ${e}">${e}</button>`).join('');
  els.reactions.addEventListener('click', (e) => {
    const b = e.target.closest('[data-emoji]');
    if (b) socket.emit('react', { emoji: b.dataset.emoji });
  });

  function showReaction({ emoji, name, color }) {
    if (els.app.hidden || els.reactLayer.childElementCount > 40) return;
    const layer = els.reactLayer;
    const el = document.createElement('div');
    el.className = 'float';
    el.style.left = `${8 + Math.random() * 80}%`;
    el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 80)}px`);
    el.style.setProperty('--dy', `${-Math.round(layer.clientHeight * (0.55 + Math.random() * 0.3))}px`);
    const e = document.createElement('span');
    e.className = 'e';
    e.textContent = emoji;
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = name;
    n.style.color = color;
    el.append(e, n);
    layer.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }

  // ---------------------------------------------------------------------------
  // Renderização
  // ---------------------------------------------------------------------------
  function renderNow() {
    const cur = state?.current;
    els.emptyPlayer.hidden = Boolean(cur);
    if (cur) {
      els.nowTitle.textContent = cur.title;
      els.nowSub.textContent = [cur.author, `adicionada por ${cur.addedBy}`].filter(Boolean).join(' · ');
      document.title = `${state.playing ? '▶' : '❚❚'} ${cur.title} — TrueJam`;
    } else {
      els.nowTitle.textContent = 'Nada tocando';
      els.nowSub.textContent = 'A fila está vazia';
      document.title = 'TrueJam';
    }
  }

  function renderQueue() {
    const q = state?.queue || [];
    const total = q.reduce((sum, it) => sum + (it.duration || 0), 0);
    els.queueCount.textContent = q.length ? `(${q.length}${total ? ` · ${fmtTotal(total)}` : ''})` : '';
    els.shuffleBtn.hidden = q.length < 2;
    els.tabQueueCount.textContent = q.length ? `(${q.length})` : '';
    els.queue.innerHTML = q.length
      ? q.map((it, i) => `
        <div class="item">
          <span class="idx">${i + 1}</span>
          <img src="${esc(it.thumb)}" alt="" loading="lazy">
          <div class="meta">
            <div class="item-title" title="${esc(it.title)}">${esc(it.title)}</div>
            <div class="sub">${esc([it.duration ? fmt(it.duration) : '', it.author, `por ${it.addedBy}`].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="actions">
            ${i > 0 ? `<button class="icon-btn sm" data-movenext="${esc(it.uid)}" title="Tocar a seguir">${ICONS.next}</button>` : ''}
            <button class="icon-btn sm" data-playnow="${esc(it.uid)}" title="Tocar agora">${ICONS.playNow}</button>
            <button class="icon-btn sm" data-remove="${esc(it.uid)}" title="Remover">${ICONS.remove}</button>
          </div>
        </div>`).join('')
      : '<div class="placeholder">Fila vazia. Adiciona alguma coisa boa aí 👀</div>';
  }

  els.queue.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.playnow) socket.emit('playNow', { uid: b.dataset.playnow });
    if (b.dataset.movenext) socket.emit('moveNext', { uid: b.dataset.movenext });
    if (b.dataset.remove) socket.emit('remove', { uid: b.dataset.remove });
  });

  function renderUsers(users) {
    const shown = users.slice(0, 8);
    els.users.innerHTML =
      shown.map((u) => `<div class="avatar${me && u.id === me.id ? ' me' : ''}" style="background:${esc(u.color)}" title="${esc(u.name)}">${esc(u.name.slice(0, 2).toUpperCase())}</div>`).join('') +
      `<span class="users-count">${users.length} ${users.length === 1 ? 'pessoa' : 'pessoas'} na jam</span>`;
  }

  // ---------------------------------------------------------------------------
  // Chat
  // ---------------------------------------------------------------------------
  const isMobile = () => matchMedia('(max-width: 900px)').matches;
  let activeTab = 'queue';
  let unread = 0;
  els.layout.dataset.tab = activeTab;

  function setTab(tab) {
    activeTab = tab;
    els.layout.dataset.tab = tab;
    document.querySelectorAll('.mtab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'chat') {
      unread = 0;
      els.chatBadge.hidden = true;
      els.messages.scrollTop = els.messages.scrollHeight;
    }
  }
  document.querySelectorAll('.mtab').forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });

  function addChat(m) {
    const atBottom = els.messages.scrollHeight - els.messages.scrollTop - els.messages.clientHeight < 60;
    const div = document.createElement('div');
    const time = new Date(m.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (m.type === 'system') {
      div.className = 'msg system';
      div.textContent = m.text;
      if (/Pulando/.test(m.text) && Date.now() - m.ts < 5000) showAddError(m.text);
    } else {
      div.className = 'msg';
      div.innerHTML = `<span class="who" style="color:${esc(m.color)}">${esc(m.name)}</span>${esc(m.text)}<span class="at">${time}</span>`;
    }
    els.messages.appendChild(div);
    if (atBottom) els.messages.scrollTop = els.messages.scrollHeight;
    if (m.type === 'user' && isMobile() && activeTab !== 'chat' && Date.now() - m.ts < 5000) {
      unread++;
      els.chatBadge.textContent = unread > 9 ? '9+' : unread;
      els.chatBadge.hidden = false;
    }
  }

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = els.chatInput.value.trim();
    if (!text) return;
    socket.emit('chat', { text });
    els.chatInput.value = '';
  });
})();
