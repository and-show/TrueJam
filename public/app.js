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
    connBanner: $('#connBanner'), connText: $('#connText'), syncPill: $('#syncPill'), syncText: $('#syncText'),
    history: $('#history'), favs: $('#favs'), favBtn: $('#favBtn'), usersPop: $('#usersPop'),
    lyrics: $('#lyrics'), lyricsBody: $('#lyricsBody'), lyricsSrc: $('#lyricsSrc'), lyricsBtn: $('#lyricsBtn'),
    lyricsEarlier: $('#lyricsEarlier'), lyricsLater: $('#lyricsLater'), lyricsClose: $('#lyricsClose'),
    mini: $('#mini'), miniInfo: $('#miniInfo'), miniThumb: $('#miniThumb'), miniTitle: $('#miniTitle'), miniSub: $('#miniSub'),
    miniPlay: $('#miniPlay'), miniSkip: $('#miniSkip'), miniBar: $('#miniBar'),
    ambient: $('#ambient'), eq: $('#eq'),
    queueOpts: $('#queueOpts'), fairBtn: $('#fairBtn'), radioBtn: $('#radioBtn'),
    layout: $('.layout'), tabQueueCount: $('#tabQueueCount'), chatBadge: $('#chatBadge'),
    lastRoomBtn: $('#lastRoomBtn'), lastRoomCode: $('#lastRoomCode'),
    installBtn: $('#installBtn'), installTop: $('#installTop'), iosModal: $('#iosModal'), iosClose: $('#iosClose'),
    landingAvatar: $('#landingAvatar'), profileModal: $('#profileModal'), profilePreview: $('#profilePreview'),
    profileName: $('#profileName'), petGrid: $('#petGrid'), emojiGrid: $('#emojiGrid'), colorGrid: $('#colorGrid'),
    profileCancel: $('#profileCancel'), profileSave: $('#profileSave'),
    photoPick: $('#photoPick'), photoRemove: $('#photoRemove'), photoInput: $('#photoInput'),
    profileNameRow: $('#profileNameRow'), profileNameInput: $('#profileNameInput'),
    replyBar: $('#replyBar'), replyText: $('#replyText'), replyCancel: $('#replyCancel'), mentionPop: $('#mentionPop'),
    tvBtn: $('#tvBtn'), tvSide: $('#tvSide'), tvExit: $('#tvExit'), tvQr: $('#tvQr'), tvLink: $('#tvLink'),
    tvTitle: $('#tvTitle'), tvSub: $('#tvSub'), tvQueue: $('#tvQueue'), tvUsers: $('#tvUsers'),
    gameBtn: $('#gameBtn'), gameBar: $('#gameBar'), gameText: $('#gameText'), gameLeft: $('#gameLeft'),
    gameScores: $('#gameScores'), gameStop: $('#gameStop'), gameCover: $('#gameCover'), gameCoverLeft: $('#gameCoverLeft'),
    gameGuessBtn: $('#gameGuessBtn'),
    nowBox: $('.now'), giftBtn: $('#giftBtn'), giftPop: $('#giftPop'),
    similarBtn: $('#similarBtn'), keysBtn: $('#keysBtn'),
    roomSetBtn: $('#roomSetBtn'), roomModal: $('#roomModal'), roomTitle: $('#roomTitle'), roomOwner: $('#roomOwner'),
    pwStatus: $('#pwStatus'), pwForm: $('#pwForm'), pwSet: $('#pwSet'), pwSave: $('#pwSave'), pwClear: $('#pwClear'),
    roomHint: $('#roomHint'), roomClose: $('#roomClose'), pubToggle: $('#pubToggle'),
    openRooms: $('#openRooms'), openList: $('#openList'), pls: $('#pls'),
    imgBar: $('#imgBar'), imgPrev: $('#imgPrev'), imgInfo: $('#imgInfo'), imgCancel: $('#imgCancel'),
    imgBtn: $('#imgBtn'), imgInput: $('#imgInput'), imgModal: $('#imgModal'), imgBig: $('#imgBig'), imgName: $('#imgName'), photoCard: $('#photoCard'),
    recapModal: $('#recapModal'), recapBody: $('#recapBody'), recapClose: $('#recapClose'), recapShare: $('#recapShare'),
    meBtn: $('#meBtn'), meModal: $('#meModal'), meAvatar: $('#meAvatar'), meName: $('#meName'), meSince: $('#meSince'),
    meEdit: $('#meEdit'), meTiles: $('#meTiles'), meArtists: $('#meArtists'), meRooms: $('#meRooms'),
    meReset: $('#meReset'), meClose: $('#meClose'),
    pwModal: $('#pwModal'), pwJoinForm: $('#pwJoinForm'), pwJoin: $('#pwJoin'), pwErr: $('#pwErr'), wakeBtn: $('#wakeBtn'), keysModal: $('#keysModal'), keysClose: $('#keysClose'),
    timeoutBar: $('#timeoutBar'), kickBar: $('#kickBar'), kickText: $('#kickText'), kickLeft: $('#kickLeft'), kickBtn: $('#kickBtn'),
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
    heart: '<svg viewBox="0 0 24 24"><path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z"/></svg>',
    heartFill: '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    grip: '<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>',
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
  let bgStopped = false; // o navegador/YouTube pausou aqui com a aba no fundo, mas a sala segue tocando
  let bgTipPending = false;
  let seeking = false;
  let erroredUid = null; // música que deu erro só neste navegador (não fica tentando tocar)

  // Motor de sincronia
  let rate = 1; // velocidade atual (1.05 / 0.95 para corrigir diferenças pequenas sem pular)
  let settleUntil = 0; // depois de um seek, espera o player estabilizar antes de medir
  let checkSeekLead = false;
  let seekLead = Number(localStorage.getItem('tj:seekLead')) || 0.15; // compensação aprendida do tempo de buffer
  let driftSamples = [];
  let lastDrift = null;
  // Celular: o relógio do player oscila mais e cada troca de velocidade/pulo pesa no vídeo,
  // então a correção é mais tolerante e muda de ideia com menos frequência.
  // Animações (fx.js). Se o arquivo não carregar, tudo funciona igual, só sem enfeite.
  const none = () => {};
  const FX = window.FX || { list: (_box, render) => render(), tabs: none, burst: none, confetti: none, pop: none, range: none, swapText: (el, t) => { el.textContent = t; } };
  const MOBILE = matchMedia('(pointer: coarse)').matches;
  let rateSince = 0; // quando a velocidade mudou pela última vez
  let lastHardSeek = 0; // último pulo grande (para não ficar pulando em loop com internet ruim)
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
  function toast(msg, action) {
    els.toast.textContent = '';
    const text = document.createElement('span');
    text.textContent = msg;
    els.toast.appendChild(text);
    if (action) {
      const b = document.createElement('button');
      b.className = 'toast-btn';
      b.textContent = action.label;
      b.onclick = () => { els.toast.hidden = true; action.run(); };
      els.toast.appendChild(b);
    }
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (els.toast.hidden = true), action ? 7000 : 3200);
  }

  const emit = (event, data) =>
    new Promise((resolve) => (data === undefined ? socket.emit(event, resolve) : socket.emit(event, data, resolve)));

  const AVATARS = ['🎧', '🎸', '🥁', '🎹', '🎤', '🎷', '🎺', '🪕', '🦊', '🐼', '🐸', '🐙', '🦄', '🐯', '🐨', '🐵',
    '🦖', '🐧', '🦉', '🐝', '🦩', '🐳', '🦋', '🌵', '🍕', '🍩', '🍉', '🥑', '🌶️', '🔥', '⚡', '🌙', '⭐', '🌈', '👽', '🤖',
    '👻', '😎', '🤠'];
  // Escolhidas pra serem as mais diferentes possíveis entre si, inclusive pra quem tem daltonismo (igual no servidor)
  const AVATAR_COLORS = ['#cef375', '#ffa805', '#fed1bf', '#2f9f83', '#a59200', '#da71c4', '#75c8ec', '#8c97fe', '#a2faf8', '#a1c386'];
  const OLD_COLORS = ['#b9cb63', '#ff8f45', '#e9d8a6', '#7fb8a4', '#f2c94c', '#e0785a', '#a3b8e0', '#d6a2c9', '#9fd3c7', '#f4a261']; // paleta antiga: quem já tinha cor fica com a equivalente
  if (OLD_COLORS.includes(localStorage.getItem('tj:color'))) localStorage.setItem('tj:color', AVATAR_COLORS[OLD_COLORS.indexOf(localStorage.getItem('tj:color'))]);
  let profile = { avatar: localStorage.getItem('tj:avatar') || '', color: localStorage.getItem('tj:color') || '', img: localStorage.getItem('tj:avatarImg') || '' };
  // 🦔 Ouriços: o avatar de quem não escolheu foto nem emoji (igual no servidor)
  const PETS = [['sonic', 'Sonic'], ['tails', 'Tails'], ['knuckles', 'Knuckles'], ['amy', 'Amy'], ['shadow', 'Shadow'], ['silver', 'Silver'], ['blaze', 'Blaze'],
    ['rouge', 'Rouge'], ['cream', 'Cream'], ['jet', 'Jet'], ['metal', 'Metal Sonic'], ['super-sonic', 'Super Sonic'], ['super-shadow', 'Super Shadow']]
    .map(([id, name]) => ({ name, img: `/ouricos/${id}.webp` }));
  const isPet = (img) => PETS.some((p) => p.img === img);
  const randomPet = () => PETS[Math.floor(Math.random() * PETS.length)].img;
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(profile.img) && !isPet(profile.img)) profile.img = '';
  if (!AVATARS.includes(profile.avatar)) profile.avatar = '';
  // sorteado (não escolhido): se alguém na sala já tiver o mesmo, o servidor dá outro
  function setAutoPet(img) {
    profile.img = img;
    try { localStorage.setItem('tj:avatarImg', img); localStorage.setItem('tj:petAuto', '1'); } catch { /* sem espaço: sorteia de novo na próxima */ }
  }
  const petAuto = () => localStorage.getItem('tj:petAuto') === '1' && isPet(profile.img);
  if (!profile.img && !profile.avatar) setAutoPet(randomPet());
  if (!AVATAR_COLORS.includes(profile.color)) profile.color = '';
  const initials = (name) => (name || '').trim().slice(0, 2).toUpperCase() || '?';
  let cid = localStorage.getItem('tj:cid');
  if (!/^[a-z0-9]{16,40}$/.test(cid || '')) {
    cid = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join('');
    localStorage.setItem('tj:cid', cid);
  }
  // 🎮 Durante uma rodada do jogo o nome da música fica escondido em todo lugar.
  const mystery = () => state?.game?.phase === 'play';
  const MYSTERY = '🎵 Música misteriosa';
  const addedBy = (it) => (it.addedAvatar ? `${it.addedAvatar} ${it.addedBy}` : it.addedBy) + (it.dedicatedTo ? ` · 🎁 para ${it.dedicatedTo}` : '');

  // ---------------------------------------------------------------------------
  // Tela inicial
  // ---------------------------------------------------------------------------
  const pathMatch = location.pathname.match(/^\/room\/([a-z0-9-]{3,32})\/?$/i);
  els.nameInput.value = localStorage.getItem('tj:name') || '';
  els.nameInput.addEventListener('input', () => paintLanding());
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

  // 🌐 Salas abertas na tela inicial (atualiza a cada 15 s enquanto ela está aberta)
  async function loadOpenRooms() {
    if (joined || pathMatch) return;
    try {
      const r = await fetch('/api/rooms').then((x) => x.json());
      if (!joined) renderOpenRooms(r.rooms || []);
    } catch {}
  }
  function renderOpenRooms(list) {
    els.openRooms.hidden = !list.length;
    els.openList.innerHTML = list.map((r) => `
      <button type="button" class="open-room" data-room="${esc(r.id)}" title="Entrar na sala ${esc(r.id)}">
        ${r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy">` : '<span class="or-ico">🎧</span>'}
        <span class="or-meta">
          <b>${esc(r.now || 'Escolhendo a próxima música…')}</b>
          <small>${r.playing ? '<i class="eq-mini"></i>' : '⏸ '}sala ${esc(r.id)} · 👥 ${r.people}${r.locked ? ' · 🔒 com senha' : ''}</small>
        </span>
      </button>`).join('');
  }
  els.openList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-room]');
    if (!b) return;
    const n = getName();
    if (n) enterRoom(b.dataset.room, n);
  });
  loadOpenRooms();
  const openTimer = setInterval(() => {
    if (joined) return clearInterval(openTimer);
    if (!document.hidden) loadOpenRooms();
  }, 15000);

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
    applyWake();
    if (socket.connected) doJoin();
    loadYouTube();
    fetch('/api/config').then((r) => r.json()).then((c) => {
      searchEnabled = Boolean(c.search);
      els.radioBtn.hidden = !searchEnabled; // o rádio usa a mesma chave da busca
      renderFavBtn();
      renderHistory();
      renderFavs();
      if (searchEnabled) {
        els.addInput.placeholder = isMobile()
          ? 'Buscar música ou colar link'
          : 'Pesquise uma música ou cole um link de vídeo/playlist do YouTube';
      }
    }).catch(() => {});
  }

  function showHistory(list) {
    els.messages.innerHTML = '';
    msgById.clear();
    chatLive = false; // o histórico aparece pronto; só mensagem nova entra animada
    list.forEach((m) => addChat(m));
    chatLive = true;
  }

  async function doJoin() {
    // Se o servidor reiniciou (nova versão, etc.), manda o que estava tocando para a sala voltar igual.
    const songs = state && (state.current || state.queue.length)
      ? { current: state.current, queue: state.queue, history: state.history, playing: state.playing, position: expectedPos(), fair: state.fair, radio: state.radio }
      : {};
    const savedPw = localStorage.getItem(pwKey()) || '';
    const restore = state
      ? { ...songs, room: { wasOwner: amOwner(), locks: state.settings?.locks, public: state.settings?.public, password: state.settings?.hasPassword ? savedPw || undefined : undefined } }
      : undefined;
    const password = joinPw || savedPw || undefined;
    const token = localStorage.getItem(tokKey()) || undefined;
    let before = 0;
    const join = (data) => new Promise((done) => socket.emit('join', data, (r) => {
      before = stateCount;
      // já aqui, na hora: mensagem que chegar logo em seguida entra embaixo do histórico em vez de ser apagada com ele
      if (r?.chat) { me = r.me; showHistory(r.chat); }
      done(r);
    }));
    const res = await join({
      roomId, name: myName, cid, avatar: profile.avatar, img: profile.img || undefined, autoImg: petAuto() || undefined, color: profile.color || undefined,
      restore, password, token, claim: localStorage.getItem(ownerKey()) === '1' || undefined,
    });
    if (res?.needPassword) {
      if (token) localStorage.removeItem(tokKey()); // passe velho (trocaram a senha)
      return askPassword(res.error, Boolean(password));
    }
    if (!res || res.error) return toast(res?.error || 'Não deu para entrar na sala');
    if (password) localStorage.setItem(pwKey(), password);
    if (res.token) localStorage.setItem(tokKey(), res.token);
    joinPw = '';
    els.pwModal.hidden = true;
    noteJam();
    if (petAuto() && isPet(me.avatarImg) && me.avatarImg !== profile.img) { setAutoPet(me.avatarImg); paintLanding(); }
    sentStatus = null; // o servidor começa como "sync": manda o status real de novo
    await syncClock();
    // se a sala mudou enquanto o relógio era acertado, o estado que veio na entrada já está velho
    setState(stateCount === before ? res.state : state);
  }

  // ---------------------------------------------------------------------------
  // 🔒 Senha pra entrar
  // ---------------------------------------------------------------------------
  const pwKey = () => `tj:pw:${roomId}`;
  const ownerKey = () => `tj:owner:${roomId}`;
  const tokKey = () => `tj:tok:${roomId}`;
  socket.on('roomToken', ({ room, token }) => {
    if (room !== roomId) return;
    if (token) localStorage.setItem(tokKey(), token);
    else localStorage.removeItem(tokKey());
  });
  let joinPw = '';
  function askPassword(msg, tried) {
    if (tried) localStorage.removeItem(pwKey()); // a guardada não serve mais (trocaram a senha)
    els.pwErr.textContent = msg || '';
    els.pwErr.hidden = !tried;
    els.pwModal.hidden = false;
    els.pwJoin.value = '';
    setTimeout(() => els.pwJoin.focus(), 50);
  }
  els.pwJoinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = els.pwJoin.value.trim();
    if (!v) return els.pwJoin.focus();
    joinPw = v;
    doJoin();
  });

  let wasDisconnected = false;
  socket.on('connect', () => {
    els.connBanner.hidden = true;
    if (wasDisconnected && joined) toast('Reconectado ✅');
    wasDisconnected = false;
    if (joined) doJoin();
  });
  socket.on('disconnect', () => {
    if (!joined) return;
    wasDisconnected = true;
    els.connText.textContent = 'Conexão perdida. Reconectando…';
    els.connBanner.hidden = false;
  });
  // O servidor no Render "dorme" e leva ~1 min para acordar: avisa em vez de parecer travado.
  socket.io.on('reconnect_attempt', (n) => {
    if (joined && n >= 3) els.connText.textContent = 'O servidor está acordando, pode levar até 1 minuto…';
  });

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
  let stateCount = 0;
  socket.on('state', (s) => { stateCount++; setState(s); });
  socket.on('users', renderUsers);
  socket.on('chat', (m) => addChat(m));
  socket.on('react', showReaction);
  socket.on('notice', (msg) => toast(msg));
  socket.on('chatReact', ({ id, reacts }) => {
    const m = msgById.get(id);
    if (m) m.reacts = reacts;
    const el = els.messages.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (el) renderMsgReacts(el, reacts);
  });

  function setState(s) {
    const changed = !state || s.updatedAt !== state.updatedAt || s.playing !== state.playing;
    state = s;
    if (changed && playerReady) resetCorrection();
    renderNow();
    renderQueue();
    renderKick();
    renderTv();
    renderRoom();
    if (!els.usersPop.hidden) renderUsersPop();
    renderHistory();
    renderSkip();
    renderModes();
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
            if (bgStopped) { bgStopped = false; updateMediaSession(); }
          } else if (e.data === YT.PlayerState.PAUSED && document.hidden && state?.playing && !bgStopped) {
            bgStopped = true;
            bgTipPending = true;
            updateMediaSession(); // mostra ▶ na tela de bloqueio pra pessoa poder voltar o som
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
    rateSince = Date.now();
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
        // Se acabou de pular e já atrasou de novo (internet engasgando), não pula outra vez:
        // alcança acelerando 10%, que não trava o vídeo.
        const seekAt = now - lastHardSeek < 15000 ? 3 : MOBILE ? 1.5 : 1;
        const startAt = MOBILE ? 0.08 : 0.04;
        const holding = now - rateSince < (MOBILE ? 1500 : 500);
        if (abs > seekAt) {
          setRate(1);
          player.seekTo(exp + seekLead, true);
          driftSamples = [];
          settleUntil = now + 1200;
          checkSeekLead = true;
          lastHardSeek = now;
        } else if (abs > startAt || (rate !== 1 && abs > 0.012 && Math.sign(drift) === (rate > 1 ? -1 : 1))) {
          const step = abs > 0.3 ? 0.1 : 0.05;
          const want = drift < 0 ? 1 + step : 1 - step; // atrasado → acelera; adiantado → desacelera
          // passou do ponto (sinal trocou) → volta pro normal na hora; senão segura um pouco antes de trocar
          if (rate !== 1 && Math.sign(want - 1) !== Math.sign(rate - 1)) setRate(1);
          else if (!holding) setRate(want);
        } else if (rate !== 1) {
          setRate(1);
        }
      } else if (ps === S.BUFFERING) {
        // Engasgou: descarta as medidas antigas e espera voltar a tocar antes de medir de novo.
        driftSamples = [];
        settleUntil = Math.max(settleUntil, now + 700);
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

  // Volta a tocar só neste aparelho, já no ponto certo da sala (não mexe na sala de ninguém).
  function resumeLocal() {
    if (!playerReady || !state?.playing || !state.current || loadedUid !== state.current.uid) return;
    wantPlaySince = 0;
    resetCorrection();
    player.seekTo(expectedPos(), true);
    player.playVideo();
  }

  // Voltou pra aba: sincroniza na hora em vez de esperar a correção gradual.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (state?.playing && playerReady && player.getPlayerState?.() !== YT.PlayerState.PLAYING) resumeLocal();
    if (bgTipPending && MOBILE && !localStorage.getItem('tj:bgTip')) {
      localStorage.setItem('tj:bgTip', '1');
      toast('A música parou quando você saiu da aba? No Brave: Configurações → Mídia → ligar "Áudio em segundo plano".', { label: 'Entendi', run() {} });
    }
    bgTipPending = false;
  });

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
  els.skipBtn.innerHTML = ICONS.skip + '<span id="skipVotes" class="vote-badge" hidden></span>';
  applyVolume();

  els.playBtn.onclick = () => {
    if (!state?.current) return toast('Adicione uma música primeiro');
    socket.emit(state.playing ? 'pause' : 'play');
  };
  els.skipBtn.onclick = () => {
    if (!state?.current) return;
    socket.emit('skip', {}, (res) => {
      if (res?.cancelled) toast('Voto para pular cancelado');
      else if (res?.votes) toast(`Seu voto foi contado (${res.votes}/${res.needed}). Precisa de metade da sala.`);
    });
  };

  function renderSkip() {
    const sk = state?.skip || { votes: 0, needed: 1, voters: [] };
    const badge = document.getElementById('skipVotes');
    const voted = Boolean(me && sk.voters.includes(me.id));
    badge.hidden = !sk.votes;
    badge.textContent = `${sk.votes}/${sk.needed}`;
    els.skipBtn.classList.toggle('voted', voted);
    els.miniSkip.classList.toggle('voted', voted);
    els.skipBtn.title = sk.needed > 1
      ? (voted ? 'Cancelar meu voto para pular' : `Votar para pular (${sk.votes}/${sk.needed})`)
      : 'Pular';
  }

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

  // Atalhos de teclado (PC). Não valem enquanto digita ou com uma janela aberta.
  const anyModalOpen = () => [...document.querySelectorAll('.modal')].some((m) => !m.hidden);
  document.addEventListener('keydown', (e) => {
    if (els.app.hidden || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?') { e.preventDefault(); els.keysModal.hidden = !els.keysModal.hidden; return; }
    if (anyModalOpen()) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') { e.preventDefault(); els.playBtn.click(); }
    else if (k === 'n') els.skipBtn.click();
    else if (k === 'm') { els.muteBtn.click(); toast(muted ? 'Mudo 🔇' : 'Som ligado 🔊'); }
    else if (k === 'l' && !els.lyricsBtn.hidden) els.lyricsBtn.click();
    else if (k === 'f' && !els.favBtn.hidden) els.favBtn.click();
    else if (k === 't' && typeof toggleTv === 'function') toggleTv();
    else return;
    e.preventDefault();
  });
  els.keysBtn.onclick = () => { els.keysModal.hidden = false; };
  els.keysClose.onclick = () => { els.keysModal.hidden = true; };
  els.keysModal.addEventListener('click', (e) => { if (e.target === els.keysModal) els.keysModal.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') els.keysModal.hidden = true; });

  // Atualiza barra de progresso e botão de play ~4x por segundo
  setInterval(() => {
    if (els.app.hidden) return;
    const d = duration();
    const t = d ? Math.min(expectedPos(), d) : expectedPos();
    if (!seeking) els.seek.value = d ? (t / d) * 1000 : 0;
    FX.range(els.seek);
    FX.range(els.volume);
    els.curTime.textContent = fmt(seeking && d ? (els.seek.value / 1000) * d : t);
    els.durTime.textContent = fmt(d);
    renderSyncPill();
    reportStatus();
    if (state?.kick) renderKick();
    if (state?.game) renderGameClock();
    if (wasTimedOut) renderTimeout();
    const icon = state?.playing ? 'pause' : 'play';
    if (els.playBtn.dataset.icon !== icon) {
      els.playBtn.dataset.icon = icon;
      els.playBtn.innerHTML = ICONS[icon];
      els.miniPlay.innerHTML = ICONS[icon];
    }
    if (!els.mini.hidden) els.miniBar.style.width = d ? `${Math.min(100, (t / d) * 100)}%` : '0';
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
    const res = await Promise.race([emit('add', { input, next, dedicate: gift || undefined }), timeout]);
    els.addBtn.disabled = false;
    if (!res || res.error) return showAddError(res?.error || 'Não deu para adicionar');
    els.addInput.value = '';
    bumpStat('added', res.added || 1);
    if (gift && !res.added) { toast(`🎁 Dedicada para ${gift}!`); setGift(''); return; }
    if (res.added) toast(`Playlist “${res.playlist}”: ${res.added} músicas na fila${res.skipped ? ` (${res.skipped} não podem tocar aqui)` : ''}`);
    else toast(next ? 'Vai tocar a seguir!' : hadCurrent ? 'Adicionada à fila!' : 'Tocando agora!');
  }

  // 🎁 Dedicar: escolhe a pessoa; vale pra próxima música que você adicionar
  let gift = '';
  function setGift(name) {
    gift = name;
    els.giftBtn.setAttribute('aria-pressed', String(Boolean(name)));
    els.giftBtn.textContent = name ? `🎁 ${name}` : '🎁';
    els.giftBtn.title = name ? `A próxima música vai dedicada para ${name} (clique pra mudar)` : 'Dedicar a próxima música pra alguém';
  }
  function renderGiftPop() {
    const others = users.filter((u) => !me || u.id !== me.id);
    els.giftPop.innerHTML = '<div class="head">Dedicar a próxima música para:</div>' + (others.length
      ? others.map((u) => `<button type="button" class="g${gift === u.name ? ' on' : ''}" data-gift="${esc(u.name)}">${avatar(u)}<span>${esc(u.name)}</span></button>`).join('') +
        (gift ? '<button type="button" class="g none" data-gift="">Não dedicar</button>' : '')
      : '<div class="empty-g">Chama a galera pra jam primeiro 😄</div>');
  }
  els.giftBtn.onclick = (e) => {
    e.stopPropagation();
    els.giftPop.hidden = !els.giftPop.hidden;
    if (!els.giftPop.hidden) renderGiftPop();
  };
  els.giftPop.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('[data-gift]');
    if (!b) return;
    setGift(b.dataset.gift);
    els.giftPop.hidden = true;
    if (gift) { toast(`Agora escolhe a música pra ${gift} 🎁`); els.addInput.focus(); }
  });
  document.addEventListener('click', () => { els.giftPop.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') els.giftPop.hidden = true; });

  async function search(q) {
    els.addBtn.disabled = true;
    els.results.hidden = false;
    els.resultsList.innerHTML = `<div class="placeholder">Procurando…</div>${'<div class="item skel" aria-hidden="true"><i></i><span><b></b><b></b></span></div>'.repeat(4)}`;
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
    if (!b) return;
    socket.emit('react', { emoji: b.dataset.emoji });
    FX.burst(b, b.dataset.emoji);
    bumpStat('reacts');
  });

  function showReaction({ emoji, name, color, avatar, avatarImg }) {
    if (els.app.hidden || els.reactLayer.childElementCount > 40) return;
    const layer = els.reactLayer;
    const el = document.createElement('div');
    el.className = 'float';
    el.style.left = `${8 + Math.random() * 80}%`;
    el.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 50)}deg`);
    if (emoji === '🎉') FX.confetti(layer);
    el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 80)}px`);
    el.style.setProperty('--dy', `${-Math.round(layer.clientHeight * (0.55 + Math.random() * 0.3))}px`);
    const e = document.createElement('span');
    e.className = 'e';
    e.textContent = emoji;
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = avatar && !avatarImg ? `${avatar} ${name}` : name;
    n.style.color = color;
    if (avatarImg) {
      const ph = document.createElement('span');
      ph.className = 'mini-av';
      ph.style.backgroundImage = `url("${avatarImg}")`;
      ph.style.backgroundColor = color;
      n.prepend(ph);
    }
    el.append(e, n);
    layer.appendChild(el);
    el.addEventListener('animationend', (ev) => { if (ev.target === el) el.remove(); }); // o emoji de dentro também tem animação
  }

  // ---------------------------------------------------------------------------
  // Renderização
  // ---------------------------------------------------------------------------
  let lastGiftUid = null;
  let baseTitle = 'TrueJam';
  let mentionUnread = 0;
  function refreshTitle() { document.title = (mentionUnread ? `(${mentionUnread}) 💬 ` : '') + baseTitle; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && mentionUnread) { mentionUnread = 0; refreshTitle(); } });
  function renderNow() {
    const cur = state?.current;
    // Alguém dedicou essa música pra mim
    if (cur && cur.uid !== lastGiftUid) {
      lastGiftUid = cur.uid;
      if (cur.dedicatedTo && me && cur.dedicatedTo === me.name) toast(`🎁 ${cur.addedBy} dedicou essa música pra você!`);
    }
    els.nowBox.classList.toggle('gifted', Boolean(cur?.dedicatedTo));
    els.emptyPlayer.hidden = Boolean(cur);
    if (cur) {
      const hide = mystery();
      FX.swapText(els.nowTitle, hide ? MYSTERY : cur.title);
      FX.swapText(els.nowSub, hide
        ? `🎮 Rodada ${state.game.round} de ${state.game.total} · escreve o nome no chat`
        : [cur.author, `adicionada por ${addedBy(cur)}`].filter(Boolean).join(' · '), 70);
      baseTitle = hide ? '🎮 Adivinha a música — TrueJam' : `${state.playing ? '▶' : '❚❚'} ${cur.title} — TrueJam`;
    } else {
      els.nowTitle.textContent = 'Nada tocando';
      els.nowSub.textContent = 'A fila está vazia';
      baseTitle = 'TrueJam';
    }
    refreshTitle();
    // Modo ambiente (capa desfocada atrás do vídeo) e equalizador
    const amb = cur && !mystery() ? `url("https://i.ytimg.com/vi/${cur.videoId}/hqdefault.jpg")` : '';
    if (els.ambient.dataset.bg !== amb) { els.ambient.dataset.bg = amb; els.ambient.style.backgroundImage = amb || 'none'; }
    els.ambient.classList.toggle('on', Boolean(cur));
    document.body.classList.toggle('playing', Boolean(cur && state.playing));
    els.ambient.classList.toggle('paused', !state?.playing);
    els.eq.hidden = !cur;
    els.eq.classList.toggle('paused', !state?.playing);
    renderFavBtn();
    updateMediaSession();
    renderLyrics();
    renderMini();
    renderGame();
  }

  // ---------------------------------------------------------------------------
  // Letra sincronizada (lrclib.net, buscada pelo servidor)
  // ---------------------------------------------------------------------------
  let lyricsOpen = localStorage.getItem('tj:lyrics') === '1';
  const lyricsCache = new Map(); // videoId -> Promise<resultado>
  let lyricsFor = null; // videoId que está na tela
  let lyricsLines = []; // [{ t, el }]
  let lyricsActive = -2;
  let lyricsOffsets = {};
  try { lyricsOffsets = JSON.parse(localStorage.getItem('tj:lyricsOffsets') || '{}') || {}; } catch {}

  function parseLrc(text) {
    const out = [];
    for (const raw of String(text).split(/\r?\n/)) {
      const times = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
      if (!times.length) continue;
      const line = raw.replace(/\[[^\]]*\]/g, '').trim();
      for (const m of times) out.push({ t: Number(m[1]) * 60 + Number(m[2]), text: line });
    }
    return out.sort((a, b) => a.t - b.t);
  }

  function getLyrics(videoId) {
    if (!lyricsCache.has(videoId)) {
      lyricsCache.set(videoId, fetch(`/api/lyrics?videoId=${encodeURIComponent(videoId)}`)
        .then((r) => r.json())
        .catch(() => ({ error: 'Sem conexão para buscar a letra' }))
        .then((d) => { if (d.error) lyricsCache.delete(videoId); return d; }));
    }
    return lyricsCache.get(videoId);
  }

  async function renderLyrics() {
    const cur = mystery() ? null : state?.current;
    els.lyricsBtn.hidden = !cur;
    els.lyricsBtn.setAttribute('aria-pressed', String(lyricsOpen));
    els.lyricsBtn.title = lyricsOpen ? 'Esconder a letra' : 'Mostrar a letra';
    els.lyrics.hidden = !lyricsOpen || !cur;
    if (els.lyrics.hidden || lyricsFor === cur.videoId) return;
    const videoId = (lyricsFor = cur.videoId);
    lyricsLines = [];
    lyricsActive = -2;
    els.lyricsSrc.textContent = '';
    els.lyricsEarlier.hidden = els.lyricsLater.hidden = true;
    els.lyricsBody.className = 'lyrics-body';
    els.lyricsBody.innerHTML = '<div class="lyrics-msg">🎤 Procurando a letra…</div>';
    const d = await getLyrics(videoId);
    if (lyricsFor !== videoId) return; // trocou de música enquanto buscava
    if (d.error || !d.found) {
      els.lyricsBody.innerHTML = `<div class="lyrics-msg"><div>${esc(d.error || 'Não achei a letra dessa música 😕')}<br><small>As letras vêm do lrclib.net e nem toda música está lá.</small></div></div>`;
      return;
    }
    els.lyricsSrc.textContent = `${d.track} · ${d.artist}`;
    els.lyricsSrc.title = 'Letra: lrclib.net';
    if (d.synced) {
      const lines = parseLrc(d.synced);
      els.lyricsBody.innerHTML = lines.map((l) => `<div class="ln">${esc(l.text) || '♪'}</div>`).join('');
      const nodes = els.lyricsBody.children;
      lyricsLines = lines.map((l, i) => ({ t: l.t, el: nodes[i] }));
      els.lyricsEarlier.hidden = els.lyricsLater.hidden = false;
      lyricsTick(true);
    } else {
      els.lyricsSrc.textContent += ' (sem tempo marcado)';
      els.lyricsBody.classList.add('plain');
      els.lyricsBody.textContent = d.plain;
      els.lyricsBody.scrollTop = 0;
    }
  }

  // Usa o tempo do próprio player (é o que a pessoa está ouvindo).
  function lyricsPos() {
    let t = expectedPos();
    if (playerReady && state?.current && loadedUid === state.current.uid && player.getPlayerState?.() === YT.PlayerState.PLAYING) {
      t = player.getCurrentTime();
    }
    return t + (lyricsOffsets[lyricsFor] || 0);
  }

  function lyricsTick(force) {
    if (els.lyrics.hidden || !lyricsLines.length) return;
    const t = lyricsPos() + 0.15; // acende um tiquinho antes, junto com a voz
    let i = -1;
    while (i + 1 < lyricsLines.length && lyricsLines[i + 1].t <= t) i++;
    if (i === lyricsActive && force !== true) return;
    lyricsLines.forEach((l, k) => {
      l.el.classList.toggle('on', k === i);
      l.el.classList.toggle('past', k < i);
    });
    lyricsActive = i;
    const el = lyricsLines[Math.max(i, 0)].el;
    const body = els.lyricsBody;
    body.scrollTo({ top: el.offsetTop - body.clientHeight / 2 + el.offsetHeight / 2, behavior: force === true ? 'auto' : 'smooth' });
  }
  setInterval(lyricsTick, 120);

  function setLyricsOpen(open) {
    lyricsOpen = open;
    localStorage.setItem('tj:lyrics', open ? '1' : '0');
    if (!open) lyricsFor = null;
    renderLyrics();
  }
  els.lyricsBtn.onclick = () => setLyricsOpen(!lyricsOpen);
  els.lyricsClose.onclick = () => setLyricsOpen(false);

  function nudgeLyrics(delta) {
    if (!lyricsFor) return;
    const off = Math.round(((lyricsOffsets[lyricsFor] || 0) + delta) * 10) / 10;
    if (off) lyricsOffsets[lyricsFor] = off;
    else delete lyricsOffsets[lyricsFor];
    const keys = Object.keys(lyricsOffsets);
    if (keys.length > 200) delete lyricsOffsets[keys[0]];
    localStorage.setItem('tj:lyricsOffsets', JSON.stringify(lyricsOffsets));
    toast(off ? `Letra ${off > 0 ? 'adiantada' : 'atrasada'} ${Math.abs(off).toFixed(1).replace('.', ',')}s (só para você)` : 'Letra no tempo original');
    lyricsTick(true);
  }
  els.lyricsEarlier.onclick = () => nudgeLyrics(0.5);
  els.lyricsLater.onclick = () => nudgeLyrics(-0.5);

  // ---------------------------------------------------------------------------
  // Mini player: no celular, quando o vídeo sai da tela, fica uma barrinha embaixo
  // ---------------------------------------------------------------------------
  let playerOnScreen = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { playerOnScreen = e.isIntersecting; renderMini(); }, { threshold: 0.2 })
      .observe(document.querySelector('.player-wrap'));
  }
  matchMedia('(max-width: 900px)').addEventListener?.('change', () => renderMini());

  function renderMini() {
    const cur = state?.current;
    const show = Boolean(cur) && !playerOnScreen && !els.app.hidden && matchMedia('(max-width: 900px)').matches;
    els.mini.hidden = !show;
    document.body.classList.toggle('has-mini', show);
    if (!show) return;
    const key = `${cur.uid}|${mystery()}`;
    if (els.mini.dataset.uid !== key) {
      els.mini.dataset.uid = key;
      els.miniThumb.src = mystery() ? '/icons/icon-192.png' : `https://i.ytimg.com/vi/${cur.videoId}/mqdefault.jpg`;
      els.miniTitle.textContent = mystery() ? MYSTERY : cur.title;
    }
    els.miniSub.textContent = mystery() ? `🎮 Rodada ${state.game.round} de ${state.game.total}` : state.playing ? (cur.author || `por ${addedBy(cur)}`) : 'Pausado';
  }
  els.miniSkip.innerHTML = ICONS.skip;
  els.miniPlay.onclick = () => els.playBtn.click();
  els.miniSkip.onclick = () => els.skipBtn.click();
  els.miniInfo.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  // ---------------------------------------------------------------------------
  // Tela de bloqueio / central de mídia do celular e do PC (Media Session)
  // ---------------------------------------------------------------------------
  const hasMediaSession = 'mediaSession' in navigator && typeof MediaMetadata !== 'undefined';
  let mediaUid = null;
  function updateMediaSession() {
    if (!hasMediaSession) return;
    const ms = navigator.mediaSession;
    const cur = state?.current;
    if (!cur) {
      mediaUid = null;
      ms.metadata = null;
      ms.playbackState = 'none';
      return;
    }
    if (mediaUid !== `${cur.uid}|${mystery()}`) {
      mediaUid = `${cur.uid}|${mystery()}`;
      ms.metadata = mystery() ? new MediaMetadata({
        title: MYSTERY, artist: 'TrueJam · Adivinha a música', album: `TrueJam · jam ${roomId}`,
        artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      }) : new MediaMetadata({
        title: cur.title,
        artist: cur.author || '',
        album: `TrueJam · jam ${roomId}`,
        artwork: [
          { src: `https://i.ytimg.com/vi/${cur.videoId}/mqdefault.jpg`, sizes: '320x180', type: 'image/jpeg' },
          { src: `https://i.ytimg.com/vi/${cur.videoId}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' },
        ],
      });
    }
    ms.playbackState = state.playing && !bgStopped ? 'playing' : 'paused';
  }
  if (hasMediaSession) {
    const on = (action, fn) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch {} };
    on('play', () => {
      if (!state?.current) return;
      if (!state.playing) socket.emit('play');
      else resumeLocal(); // a sala já está tocando; só este aparelho tinha parado
    });
    on('pause', () => {
      if (bgStopped) return; // aqui já está parado; não pausa a sala dos outros
      if (state?.playing) socket.emit('pause');
    });
    on('nexttrack', () => els.skipBtn.click());
    // A sala controla a posição: avançar/voltar pela tela de bloqueio ficaria fora de sincronia.
    on('seekbackward', null);
    on('seekforward', null);
    on('previoustrack', null);
  }

  // ---------------------------------------------------------------------------
  // Favoritas (salvas só neste aparelho)
  // ---------------------------------------------------------------------------
  let favs = [];
  try { favs = JSON.parse(localStorage.getItem('tj:favs') || '[]').filter((f) => /^[\w-]{11}$/.test(f?.videoId)); } catch {}
  const isFav = (videoId) => favs.some((f) => f.videoId === videoId);

  function toggleFav(it) {
    if (!it) return;
    if (isFav(it.videoId)) {
      favs = favs.filter((f) => f.videoId !== it.videoId);
      toast('Tirada das favoritas');
    } else {
      favs.unshift({ videoId: it.videoId, title: it.title, author: it.author || '', duration: it.duration || 0 });
      if (favs.length > 300) favs.length = 300;
      toast('Salva nas suas favoritas ❤️');
    }
    localStorage.setItem('tj:favs', JSON.stringify(favs));
    renderFavBtn();
    renderFavs();
    renderHistory();
  }

  // ✨ Tocar parecidas: o servidor busca músicas do mesmo artista/estilo e põe 5 no fim da fila.
  let similarBusy = false;
  async function askSimilar(videoId) {
    if (similarBusy || !videoId) return;
    similarBusy = true;
    document.querySelectorAll('[data-similar], #similarBtn').forEach((b) => (b.disabled = true));
    toast('✨ Procurando músicas parecidas…');
    const r = await emit('similar', { videoId });
    similarBusy = false;
    document.querySelectorAll('[data-similar], #similarBtn').forEach((b) => (b.disabled = false));
    if (!r || r.error) return toast(r?.error || 'Não deu pra buscar agora');
    bumpStat('added', r.count);
    toast(`✨ ${r.count} ${r.count === 1 ? 'música parecida entrou' : 'músicas parecidas entraram'} na fila`);
  }
  const similarBtnHtml = (id) => (searchEnabled
    ? `<button class="icon-btn sm similar" data-similar="${esc(id)}" title="Pôr na fila músicas parecidas com essa">✨</button>`
    : '');
  els.similarBtn.onclick = () => askSimilar(state?.current?.videoId);

  function renderFavBtn() {
    els.similarBtn.hidden = !searchEnabled || !state?.current || mystery();
    const cur = mystery() ? null : state?.current;
    els.favBtn.hidden = !cur;
    if (!cur) return;
    const on = isFav(cur.videoId);
    els.favBtn.setAttribute('aria-pressed', String(on));
    els.favBtn.title = on ? 'Tirar das minhas favoritas' : 'Salvar nas minhas favoritas';
    if (els.favBtn.dataset.on !== String(on)) { els.favBtn.dataset.on = String(on); els.favBtn.innerHTML = on ? ICONS.heartFill : ICONS.heart; }
  }
  els.favBtn.onclick = () => {
    const cur = state?.current;
    if (cur && !isFav(cur.videoId)) cur.duration = cur.duration || Math.round(duration());
    toggleFav(cur);
  };

  // Abrir uma lista no YouTube como playlist (até 50) ou copiar como texto pra mandar pros amigos.
  const listTools = (kind) => `<div class="list-tools">
      ${kind === 'history' ? '<button type="button" class="chip" data-recap title="Resumo da jam: quem mais adicionou, a mais curtida, artistas…">📊 Retrospectiva</button>' : ''}
      <button type="button" class="chip" data-ytlist="${kind}" title="Abre todas no YouTube numa playlist (até 50). De lá dá pra salvar na sua conta.">▶ Abrir no YouTube</button>
      <button type="button" class="chip" data-copylist="${kind}" title="Copia os nomes e links pra colar no WhatsApp/Discord">📋 Copiar lista</button>
    </div>`;
  const listItems = (kind) => (kind === 'favs' ? favs : [...(state?.history || [])].reverse()); // tocadas: na ordem em que tocaram
  async function listAction(b) {
    const kind = b.dataset.ytlist || b.dataset.copylist;
    const items = listItems(kind);
    if (!items.length) return;
    if (b.dataset.ytlist) {
      const ids = [...new Set(items.map((it) => it.videoId))].slice(0, 50);
      window.open(`https://www.youtube.com/watch_videos?video_ids=${ids.join(',')}`, '_blank', 'noopener');
      if (items.length > 50) toast('O YouTube só aceita 50 de uma vez: abri as primeiras 50');
      return;
    }
    const head = kind === 'favs' ? '❤️ Minhas favoritas no TrueJam' : `🎧 Tocou na jam ${roomId}`;
    const text = [head, ...items.map((it, i) => `${i + 1}. ${it.title} — https://youtu.be/${it.videoId}`)].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast(`Lista copiada (${items.length} músicas) 📋`);
    } catch {
      prompt('Copie a lista:', text);
    }
  }

  // ---------------------------------------------------------------------------
  // 💾 Playlists salvas (neste aparelho): guarda a fila, as tocadas ou as favoritas com um nome
  // ---------------------------------------------------------------------------
  const PL_MAX = 40;
  const PL_SONGS = 200;
  let pls = [];
  try { pls = JSON.parse(localStorage.getItem('tj:pls') || '[]').filter((p) => p?.id && Array.isArray(p.items)); } catch {}
  let plSource = ''; // de onde vem a playlist que está sendo salva agora ('' = formulário fechado)
  const PL_SOURCES = {
    queue: { label: 'a fila', get: () => [state?.current, ...(state?.queue || [])] },
    history: { label: 'as tocadas', get: () => [...(state?.history || [])].reverse() },
    favs: { label: 'as favoritas', get: () => favs },
  };
  function plItems(kind) {
    const seen = new Set();
    return PL_SOURCES[kind].get()
      .filter((it) => it?.videoId && !it.mystery && !seen.has(it.videoId) && seen.add(it.videoId))
      .slice(0, PL_SONGS)
      .map((it) => ({ videoId: it.videoId, title: it.title, author: it.author || '', duration: it.duration || 0 }));
  }
  function savePls() {
    try { localStorage.setItem('tj:pls', JSON.stringify(pls)); return true; } catch { toast('Sem espaço no aparelho pra guardar mais playlists'); return false; }
  }
  const plTime = (p) => {
    const min = Math.round(p.items.reduce((a, it) => a + (it.duration || 0), 0) / 60);
    return min ? (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : `${min} min`) : '';
  };
  function renderPls() {
    els.pls.innerHTML = `<div class="list-tools">${Object.entries(PL_SOURCES).map(([k, s]) =>
      `<button type="button" class="chip" data-plsave="${k}" aria-pressed="${plSource === k}">💾 Salvar ${s.label}</button>`).join('')}</div>` +
      (plSource ? `<form class="pw-row pl-form"><input class="field" name="pl" maxlength="40" placeholder="Nome da playlist (ex.: Churrasco)" autocomplete="off"><button class="btn primary">Salvar</button></form>` : '') +
      (pls.length ? pls.map((p) => `
        <div class="item">
          <img src="https://i.ytimg.com/vi/${esc(p.items[0]?.videoId)}/mqdefault.jpg" alt="" loading="lazy">
          <div class="meta">
            <div class="item-title" title="${esc(p.items.slice(0, 15).map((it) => it.title).join('\n'))}">${esc(p.name)}</div>
            <div class="sub">${esc([`${p.items.length} ${p.items.length === 1 ? 'música' : 'músicas'}`, plTime(p)].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="actions">
            <button class="icon-btn sm" data-plload="${esc(p.id)}" title="Pôr tudo na fila">${ICONS.add}</button>
            <button class="icon-btn sm" data-plyt="${esc(p.id)}" title="Abrir no YouTube (até 50)">${ICONS.playNow}</button>
            <button class="icon-btn sm" data-pldel="${esc(p.id)}" title="Apagar a playlist">${ICONS.remove}</button>
          </div>
        </div>`).join('')
        : plSource ? '' : '<div class="placeholder">Gostou da fila de hoje? Salva com um nome e carrega outro dia com um toque.<br>As playlists ficam salvas neste aparelho.</div>');
  }
  els.pls.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.plsave) {
      const k = b.dataset.plsave;
      if (plSource === k) plSource = '';
      else if (k !== 'favs' && mystery()) return toast('Durante o jogo não dá: entregaria as músicas 🤫');
      else if (!plItems(k).length) return toast(`Não tem nada pra salvar: ${PL_SOURCES[k].label} ${k === 'queue' ? 'está vazia' : 'estão vazias'}`);
      else plSource = k;
      renderPls();
      els.pls.querySelector('input')?.focus();
      return;
    }
    const p = pls.find((x) => x.id === (b.dataset.plload || b.dataset.plyt || b.dataset.pldel));
    if (!p) return;
    if (b.dataset.plyt) {
      window.open(`https://www.youtube.com/watch_videos?video_ids=${p.items.slice(0, 50).map((it) => it.videoId).join(',')}`, '_blank', 'noopener');
      return;
    }
    if (b.dataset.pldel) {
      const i = pls.indexOf(p);
      pls.splice(i, 1);
      savePls();
      renderPls();
      toast(`“${p.name}” apagada`, { label: 'Desfazer', run() { pls.splice(i, 0, p); savePls(); renderPls(); } });
      return;
    }
    b.disabled = true;
    const r = await emit('addMany', { name: p.name, items: p.items });
    b.disabled = false;
    if (!r || r.error) return toast(r?.error || 'Não deu pra carregar agora');
    bumpStat('added', r.added);
    toast(`💾 “${p.name}”: ${r.added} na fila${r.skipped ? ` (${r.skipped} não entraram)` : ''}`);
  });
  els.pls.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = els.pls.querySelector('input');
    const name = input.value.trim().slice(0, 40);
    if (!name) return input.focus();
    const items = plItems(plSource);
    const same = pls.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (!items.length) return toast('Não tem nada pra salvar');
    if (!same && pls.length >= PL_MAX) return toast(`Dá pra guardar até ${PL_MAX} playlists. Apaga alguma primeiro.`);
    if (same && !confirm(`Já existe “${same.name}”. Trocar as músicas dela?`)) return;
    const before = pls;
    pls = [{ id: same?.id || Math.random().toString(36).slice(2, 12), name, items, at: Date.now() }, ...pls.filter((p) => p !== same)];
    if (!savePls()) { pls = before; return; }
    plSource = '';
    renderPls();
    toast(`💾 “${name}” salva com ${items.length} ${items.length === 1 ? 'música' : 'músicas'}`);
  });
  renderPls();

  // ---------------------------------------------------------------------------
  // 👤 Meu perfil: números guardados só neste aparelho
  // ---------------------------------------------------------------------------
  const freshStats = () => ({ since: Date.now(), sec: 0, added: 0, reacts: 0, jams: 0, artists: {} });
  let stats = freshStats();
  try {
    const s = JSON.parse(localStorage.getItem('tj:stats'));
    if (s && typeof s === 'object') stats = { ...stats, ...s, artists: s.artists && typeof s.artists === 'object' ? s.artists : {} };
  } catch {}
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem('tj:rooms') || '[]').filter((r) => /^[a-z0-9-]{3,32}$/.test(r?.id)); } catch {}
  function saveStats() { try { localStorage.setItem('tj:stats', JSON.stringify(stats)); } catch {} }
  function bumpStat(k, n = 1) { stats[k] = (Number(stats[k]) || 0) + (Number(n) || 0); saveStats(); }
  // Conta uma jam nova por sala a cada 6 h (recarregar a página não infla o número)
  function noteJam() {
    const old = recent.find((r) => r.id === roomId);
    if (!old || Date.now() - old.at > 6 * 3600 * 1000) bumpStat('jams');
    recent = [{ id: roomId, at: Date.now() }, ...recent.filter((r) => r.id !== roomId)].slice(0, 8);
    try { localStorage.setItem('tj:rooms', JSON.stringify(recent)); } catch {}
  }
  const artistOf = (it) => {
    const m = String(it.title || '').match(/^(.+?)\s+[-–—|]\s+/);
    return (m ? m[1] : String(it.author || '')).replace(/vevo$/i, '').replace(/\s*-\s*topic$/i, '').replace(/\s*[([].*$/, '').replace(/\s+(ft|feat)\.?\s.*$/i, '').trim().slice(0, 60);
  };
  // Tempo ouvindo: só conta com o som saindo aqui de verdade
  let heardAt = 0;
  setInterval(() => {
    const now = Date.now();
    const cur = state?.current;
    const hearing = cur && state.playing && playerReady && !muted && volume > 0 && player.getPlayerState?.() === 1;
    if (hearing && heardAt) {
      const sec = Math.min((now - heardAt) / 1000, 70); // aba no fundo roda mais devagar
      stats.sec += sec;
      const a = artistOf(cur);
      if (a) stats.artists[a] = (stats.artists[a] || 0) + sec;
      const names = Object.keys(stats.artists);
      if (names.length > 300) stats.artists = Object.fromEntries(Object.entries(stats.artists).sort((x, y) => y[1] - x[1]).slice(0, 200));
      saveStats();
    }
    heardAt = hearing ? now : 0;
  }, 5000);
  const longTime = (sec) => {
    const min = Math.floor(sec / 60);
    if (min < 1) return Math.floor(sec) + 's';
    return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
  };
  // ---------------------------------------------------------------------------
  // 📊 Retrospectiva da jam (os números vêm do servidor; a imagem é desenhada aqui)
  // ---------------------------------------------------------------------------
  let recapData = null;
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  async function openRecap() {
    const r = await emit('recap', {});
    if (!r || r.error) return toast(r?.error || 'Não deu agora');
    r.people = r.people.filter((p) => p.added > 0);
    recapData = r;
    const max = Math.max(1, ...r.people.map((p) => p.added));
    els.recapBody.innerHTML = !r.songs && !r.people.length
      ? '<div class="placeholder">Ainda não tem o que contar. Deixa tocar umas músicas e volta aqui!</div>'
      : `<div class="me-tiles">${[
          [longTime(r.sec), 'de música'], [r.songs, r.songs === 1 ? 'música tocada' : 'músicas tocadas'],
          [r.reacts, `${r.reacts === 1 ? 'reação' : 'reações'} ${r.emojis.map((e) => e[0]).join('')}`],
        ].map(([n, l]) => `<div class="tile"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>` +
        (r.loved ? `<div class="room-sec"><div class="room-lbl">❤️ A mais curtida</div><div class="recap-loved"><img src="${esc(r.loved.thumb)}" alt=""><div><b>${esc(r.loved.title)}</b><small>${plural(r.loved.reacts, 'reação', 'reações')} · por ${esc(r.loved.by)}</small></div></div></div>` : '') +
        (r.people.length ? `<div class="room-sec"><div class="room-lbl">🎶 Quem mais adicionou</div>${r.people.map((p) =>
          `<div class="bar-row"><span class="bar-n">${esc(p.name)}</span><span class="bar"><i style="width:${Math.round((p.added / max) * 100)}%"></i></span><span class="bar-v">${p.added}</span></div>`).join('')}</div>` : '') +
        (r.artists.length ? `<div class="room-sec"><div class="room-lbl">🎤 Artistas da noite</div>${r.artists.map((a) =>
          `<div class="bar-row"><span class="bar-n">${esc(a.name)}</span><span class="bar"><i style="width:${Math.max(4, Math.round((a.sec / r.artists[0].sec) * 100))}%"></i></span><span class="bar-v">${longTime(a.sec)}</span></div>`).join('')}</div>` : '') +
        '<p class="room-note">Música que tocou menos de 20 segundos não conta. Os números zeram quando a sala fica vazia por 30 min ou o servidor reinicia.</p>';
    els.recapShare.hidden = !r.songs && !r.people.length;
    els.recapModal.hidden = false;
  }
  const closeRecap = () => { els.recapModal.hidden = true; };
  els.recapClose.onclick = closeRecap;
  els.recapModal.addEventListener('click', (e) => { if (e.target === els.recapModal) closeRecap(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.recapModal.hidden) closeRecap(); });

  // Imagem 1080x1350 (formato de post). Sem a capa do YouTube: o navegador não deixa exportar imagem de outro site.
  function drawRecap(r) {
    const css = getComputedStyle(document.documentElement);
    const v = (n) => css.getPropertyValue(n).trim();
    const W = 1080, H = 1350, X = 80;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const font = (px, w = 400) => { g.font = `${w} ${px}px system-ui, "Segoe UI", Roboto, sans-serif`; };
    const fit = (t, max) => { let x = String(t); if (g.measureText(x).width <= max) return x; const a = [...x]; while (a.length && g.measureText(a.join('') + '…').width > max) a.pop(); return a.join('').trimEnd() + '…'; };
    const text = (t, x, y, color, max = W - X - x) => { g.fillStyle = color; g.fillText(fit(t, max), x, y); };
    g.fillStyle = v('--bg'); g.fillRect(0, 0, W, H);
    for (const [cx, cy, rad, col] of [[0, 0, 900, v('--act')], [W, 80, 700, v('--act')]]) {
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, 'transparent');
      g.globalAlpha = 0.22; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    }
    font(64, 900); text('True', X, 140, v('--text'));
    text('Jam', X + g.measureText('True').width, 140, v('--act'));
    font(30); text(`Jam ${roomId} · ${new Date(r.since).toLocaleDateString('pt-BR')}`, X, 190, v('--muted'));
    font(150, 800); text(longTime(r.sec), X, 370, v('--text'));
    font(36); text(`de música · ${plural(r.songs, 'música', 'músicas')} · ${plural(r.reacts, 'reação', 'reações')} ${r.emojis.map((e) => e[0]).join(' ')}`, X, 425, v('--muted'));
    let y = 520;
    const head = (t) => { font(28, 700); text(t, X, y, v('--sel-hi')); y += 56; };
    const bars = (rows) => {
      const top = Math.max(1, ...rows.map((x) => x[1]));
      for (const [n, val, label] of rows) {
        font(36, 600); text(n, X, y, v('--text'), 440);
        g.fillStyle = v('--panel2'); g.beginPath(); g.roundRect(540, y - 24, 320, 20, 10); g.fill();
        g.fillStyle = v('--sel'); g.beginPath(); g.roundRect(540, y - 24, Math.max(20, 320 * (val / top)), 20, 10); if (val) g.fill();
        font(32); text(label, 885, y, v('--muted'), 130);
        y += 58;
      }
      y += 34;
    };
    if (r.loved) {
      head('A mais curtida');
      font(42, 700); text(r.loved.title, X, y, v('--text')); y += 48;
      font(30); text(`${plural(r.loved.reacts, 'reação', 'reações')} · por ${r.loved.by}`, X, y, v('--muted')); y += 84;
    }
    if (r.people.length) { head('Quem mais adicionou'); bars(r.people.slice(0, 4).map((p) => [p.name, p.added, String(p.added)])); }
    if (r.artists.length) { head('Artistas da noite'); bars(r.artists.map((a) => [a.name, a.sec, longTime(a.sec)])); }
    font(30); text(`Ouvido junto em ${location.host}`, X, H - 70, v('--muted'));
    return cv;
  }
  els.recapShare.onclick = async () => {
    if (!recapData) return;
    const blob = await new Promise((r) => drawRecap(recapData).toBlob(r, 'image/png'));
    if (!blob) return toast('Não consegui fazer a imagem');
    const file = new File([blob], `truejam-${roomId}.png`, { type: 'image/png' });
    if (MOBILE && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Retrospectiva da jam' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast('📸 Imagem salva. Manda pra galera!');
  };

  function openMe() {
    const nm = me ? me.name : els.nameInput.value.trim();
    paintAvatar(els.meAvatar, me ? me.avatar : profile.avatar, me?.color || profile.color, nm, profile.img);
    els.meName.textContent = nm || 'Seu perfil';
    els.meSince.textContent = `no TrueJam desde ${new Date(stats.since).toLocaleDateString('pt-BR')}`;
    els.meTiles.innerHTML = [
      [longTime(stats.sec), 'ouvindo'], [stats.jams, stats.jams === 1 ? 'jam' : 'jams'],
      [stats.added, stats.added === 1 ? 'música adicionada' : 'músicas adicionadas'], [stats.reacts, stats.reacts === 1 ? 'reação' : 'reações'],
      [favs.length, favs.length === 1 ? 'favorita' : 'favoritas'], [pls.length, pls.length === 1 ? 'playlist' : 'playlists'],
    ].map(([n, l]) => `<div class="tile"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('');
    const top = Object.entries(stats.artists).sort((a, b) => b[1] - a[1]).slice(0, 5).filter(([, s]) => s >= 30);
    els.meArtists.hidden = !top.length;
    els.meArtists.innerHTML = '<div class="room-lbl">🎤 Quem você mais ouviu</div>' + top.map(([n, s]) =>
      `<div class="bar-row"><span class="bar-n">${esc(n)}</span><span class="bar"><i style="width:${Math.max(4, Math.round((s / top[0][1]) * 100))}%"></i></span><span class="bar-v">${longTime(s)}</span></div>`).join('');
    const rs = recent.filter((r) => !joined || r.id !== roomId);
    els.meRooms.hidden = !rs.length;
    els.meRooms.innerHTML = '<div class="room-lbl">🕘 Salas recentes</div><div class="me-rooms">' + rs.map((r) =>
      `<button type="button" class="chip" data-goroom="${esc(r.id)}" title="Última vez: ${esc(new Date(r.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}">${esc(r.id)}</button>`).join('') + '</div>';
    els.meModal.hidden = false;
  }
  const closeMe = () => { els.meModal.hidden = true; };
  els.meBtn.onclick = openMe;
  els.meClose.onclick = closeMe;
  els.meEdit.onclick = () => { closeMe(); openProfile(); };
  els.meModal.addEventListener('click', (e) => {
    if (e.target === els.meModal) return closeMe();
    const g = e.target.closest('[data-goroom]');
    if (!g) return;
    if (joined) { location.href = `/room/${g.dataset.goroom}`; return; }
    closeMe();
    const n = getName();
    if (n) enterRoom(g.dataset.goroom, n);
  });
  els.meReset.onclick = () => {
    if (!confirm('Zerar seus números e a lista de salas recentes? Favoritas e playlists continuam.')) return;
    stats = freshStats();
    recent = [];
    saveStats();
    localStorage.removeItem('tj:rooms');
    openMe();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.meModal.hidden) closeMe(); });

  function renderFavs() {
    els.favs.innerHTML = favs.length
      ? listTools('favs') + favs.map((it) => `
        <div class="item">
          <img src="https://i.ytimg.com/vi/${esc(it.videoId)}/mqdefault.jpg" alt="" loading="lazy">
          <div class="meta">
            <div class="item-title" title="${esc(it.title)}">${esc(it.title)}</div>
            <div class="sub">${esc([it.duration ? fmt(it.duration) : '', it.author].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="actions">
            <button class="icon-btn sm" data-favadd="${esc(it.videoId)}" title="Adicionar à fila">${ICONS.add}</button>
            <button class="icon-btn sm" data-favnext="${esc(it.videoId)}" title="Tocar a seguir">${ICONS.next}</button>
            ${similarBtnHtml(it.videoId)}
            <button class="icon-btn sm faved" data-unfav="${esc(it.videoId)}" title="Tirar das favoritas">${ICONS.heartFill}</button>
          </div>
        </div>`).join('')
      : '<div class="placeholder">Toque no 🤍 ao lado do nome da música que está tocando para guardar aqui.<br>As favoritas ficam salvas neste aparelho e servem em qualquer jam.</div>';
  }
  els.favs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ytlist || b.dataset.copylist) return listAction(b);
    if (b.dataset.favadd) addVideo(b.dataset.favadd);
    if (b.dataset.favnext) addVideo(b.dataset.favnext, true);
    if (b.dataset.similar) askSimilar(b.dataset.similar);
    if (b.dataset.unfav) toggleFav(favs.find((f) => f.videoId === b.dataset.unfav));
  });

  // ---------------------------------------------------------------------------
  // Fila justa e rádio (valem para a sala toda)
  // ---------------------------------------------------------------------------
  function renderModes() {
    els.fairBtn.setAttribute('aria-pressed', String(Boolean(state?.fair)));
    els.radioBtn.setAttribute('aria-pressed', String(Boolean(state?.radio)));
  }
  els.fairBtn.onclick = () => socket.emit('setMode', { fair: !state?.fair }, (r) => {
    if (r?.error) return toast(r.error);
    toast(state?.fair ? 'Fila justa ligada: as músicas de cada pessoa se intercalam ⚖️' : 'Fila justa desligada');
  });
  els.radioBtn.onclick = () => socket.emit('setMode', { radio: !state?.radio }, (r) => {
    if (r?.error) return toast(r.error);
    if (r?.noSeed) return toast('Rádio ligado! Coloque uma música para ele saber o estilo 📻');
    toast(state?.radio ? 'Rádio ligado: quando a fila acabar, entram músicas parecidas 📻' : 'Rádio desligado');
  });

  // ---------------------------------------------------------------------------
  // Como eu estou ouvindo (aparece para os outros na lista de pessoas)
  // ---------------------------------------------------------------------------
  const STATUS = {
    ok: ['ok', 'sincronizado'],
    sync: ['wait', 'ajustando…'],
    mute: ['muted', 'no mudo'],
    blocked: ['warn', 'sem som: precisa tocar na tela'],
    error: ['off', 'a música não abre aqui'],
    idle: ['ok', 'conectado'],
  };
  let sentStatus = null;
  let candStatus = null;
  let candSince = 0;

  function myStatus() {
    if (!state?.current) return 'idle';
    if (erroredUid && erroredUid === loadedUid) return 'error';
    if (!els.unlockBtn.hidden) return 'blocked';
    if (muted || volume === 0) return 'mute';
    if (!playerReady || loadedUid !== state.current.uid) return 'sync';
    if (!state.playing) return 'ok';
    if (msUntilStart() > 0 || lastDrift == null) return 'sync';
    return Math.abs(lastDrift) <= 0.08 ? 'ok' : 'sync';
  }

  // Só avisa o servidor quando o status fica estável por 1,5s (evita piscar ok/ajustando).
  function reportStatus() {
    if (!me || !socket.connected) return;
    const s = myStatus();
    if (s !== candStatus) { candStatus = s; candSince = Date.now(); }
    if (s !== sentStatus && Date.now() - candSince >= 1500) {
      sentStatus = s;
      socket.emit('status', { s });
    }
  }

  function renderSyncPill() {
    const set = (st, text) => {
      els.syncPill.hidden = false;
      if (els.syncPill.dataset.s !== st) els.syncPill.dataset.s = st;
      if (els.syncText.textContent !== text) els.syncText.textContent = text;
    };
    if (!socket.connected) return set('off', 'Offline');
    if (!state?.current) { els.syncPill.hidden = true; return; }
    if (erroredUid && erroredUid === loadedUid) return set('warn', 'Não toca aqui');
    if (!els.unlockBtn.hidden) return set('warn', 'Toque para ouvir');
    if (state.playing && msUntilStart() > 0) return set('wait', 'Começando…');
    if (!state.playing) return set('ok', 'Pausado');
    if (lastDrift == null) return set('wait', 'Sincronizando…');
    const ms = Math.round(Math.abs(lastDrift) * 1000);
    if (ms <= 80) return set('ok', 'Sincronizado');
    set('wait', `Ajustando… ${ms > 999 ? (ms / 1000).toFixed(1) + 's' : ms + 'ms'}`);
  }

  let drag = null;
  let queueRenderPending = false;

  let queueHtml = '';
  function renderQueue() {
    if (drag) { queueRenderPending = true; return; } // não redesenha no meio de um arrasto
    queueRenderPending = false;
    const q = state?.queue || [];
    const total = q.reduce((sum, it) => sum + (it.duration || 0), 0);
    els.queueCount.innerHTML = q.length ? `(${q.length}${total ? `<span class="tot"> · ${fmtTotal(total)}</span>` : ''})` : '';
    els.shuffleBtn.hidden = q.length < 2;
    els.tabQueueCount.textContent = q.length ? `(${q.length})` : '';
    const html = q.length
      ? q.map((it, i) => (state.game ? { ...it, title: MYSTERY, author: '', thumb: '/icons/icon-192.png', mystery: true } : it)).map((it, i) => `
        <div class="item${it.mystery ? ' mystery' : ''}" data-uid="${esc(it.uid)}">
          <span class="grip" data-grip title="Arraste para mudar a ordem">${ICONS.grip}</span>
          <span class="idx">${i + 1}</span>
          <img src="${esc(it.thumb)}" alt="" loading="lazy">
          <div class="meta">
            <div class="item-title" title="${esc(it.title)}">${esc(it.title)}</div>
            <div class="sub">${esc([it.duration ? fmt(it.duration) : '', it.author, `por ${addedBy(it)}`].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="actions">
            ${i > 0 ? `<button class="icon-btn sm" data-movenext="${esc(it.uid)}" title="Tocar a seguir">${ICONS.next}</button>` : ''}
            <button class="icon-btn sm" data-playnow="${esc(it.uid)}" title="Tocar agora">${ICONS.playNow}</button>
            <button class="icon-btn sm" data-remove="${esc(it.uid)}" title="Remover">${ICONS.remove}</button>
          </div>
        </div>`).join('')
      : `<div class="placeholder">${state?.radio
        ? '📻 Fila vazia. O rádio está ligado e escolhe as próximas sozinho.'
        : 'Fila vazia. Adiciona alguma coisa boa aí 👀'}</div>`;
    if (html === queueHtml) return; // nada mudou: não interrompe animação nem hover
    queueHtml = html;
    FX.list(els.queue, () => { els.queue.innerHTML = html; }, { playing: state?.current?.uid, to: els.nowTitle });
  }

  els.queue.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.playnow) {
      socket.emit('playNow', { uid: b.dataset.playnow }, (res) => {
        if (res?.voted) toast(`Ela toca a seguir. Seu voto para pular a atual foi contado (${res.votes}/${res.needed})`);
      });
    }
    if (b.dataset.movenext) socket.emit('moveNext', { uid: b.dataset.movenext });
    if (b.dataset.remove) {
      socket.emit('remove', { uid: b.dataset.remove }, (res) => {
        if (!res?.ok) return res?.error && toast(res.error);
        toast(`Removida: “${res.title}”`, {
          label: 'Desfazer',
          run: () => socket.emit('undoRemove', { uid: res.uid }, (r) => r?.error && toast(r.error)),
        });
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Arrastar para reordenar (mouse e toque): segura a alça ⋮⋮ e arrasta
  // ---------------------------------------------------------------------------
  els.queue.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const item = grip.closest('.item');
    const items = [...els.queue.querySelectorAll('.item')];
    queueHtml = ''; // a ordem na tela vai mudar por fora do renderQueue
    drag = { item, uid: item.dataset.uid, from: items.indexOf(item), pointerId: e.pointerId, y: e.clientY, raf: 0 };
    item.classList.add('dragging');
    document.body.classList.add('is-dragging');
    grip.setPointerCapture(e.pointerId);
  });

  els.queue.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag.y = e.clientY;
    placeDragged();
    // Rola a página sozinho quando o dedo/mouse chega perto da borda
    if (!drag.raf) {
      const step = () => {
        if (!drag) return;
        const edge = 70;
        const dy = drag.y < edge ? -12 : drag.y > innerHeight - edge ? 12 : 0;
        if (dy) { window.scrollBy(0, dy); placeDragged(); drag.raf = requestAnimationFrame(step); }
        else drag.raf = 0;
      };
      drag.raf = requestAnimationFrame(step);
    }
  });

  function placeDragged() {
    const others = [...els.queue.querySelectorAll('.item:not(.dragging)')];
    const before = others.find((o) => { const r = o.getBoundingClientRect(); return drag.y < r.top + r.height / 2; });
    if (before) { if (drag.item.nextElementSibling !== before) els.queue.insertBefore(drag.item, before); }
    else if (els.queue.lastElementChild !== drag.item) els.queue.appendChild(drag.item);
  }

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    cancelAnimationFrame(drag.raf);
    const to = [...els.queue.querySelectorAll('.item')].indexOf(drag.item);
    drag.item.classList.remove('dragging');
    document.body.classList.remove('is-dragging');
    if (to >= 0 && to !== drag.from) socket.emit('move', { uid: drag.uid, to });
    drag = null;
    if (queueRenderPending) renderQueue();
    else els.queue.querySelectorAll('.item .idx').forEach((el, i) => { el.textContent = i + 1; });
  }
  els.queue.addEventListener('pointerup', endDrag);
  els.queue.addEventListener('pointercancel', endDrag);

  // ---------------------------------------------------------------------------
  // Próximas | Tocadas
  // ---------------------------------------------------------------------------
  let queueView = 'queue';
  document.querySelectorAll('.seg-btn').forEach((b) => {
    b.onclick = () => {
      queueView = b.dataset.view;
      document.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
      els.queue.hidden = queueView !== 'queue';
      els.queueOpts.hidden = queueView !== 'queue';
      els.history.hidden = queueView !== 'history';
      els.favs.hidden = queueView !== 'favs';
      els.pls.hidden = queueView !== 'pls';
      FX.tabs();
    };
  });

  function renderHistory() {
    const h = state?.history || [];
    els.history.innerHTML = h.length
      ? listTools('history') + h.map((it) => `
        <div class="item">
          <img src="${esc(it.thumb)}" alt="" loading="lazy">
          <div class="meta">
            <div class="item-title" title="${esc(it.title)}">${esc(it.title)}</div>
            <div class="sub">${esc([`tocou às ${new Date(it.playedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, it.author, `por ${addedBy(it)}`].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="actions">
            <button class="icon-btn sm" data-readd="${esc(it.videoId)}" title="Adicionar de novo no fim da fila">${ICONS.add}</button>
            <button class="icon-btn sm" data-readdnext="${esc(it.videoId)}" title="Tocar a seguir">${ICONS.next}</button>
            ${similarBtnHtml(it.videoId)}
            <button class="icon-btn sm${isFav(it.videoId) ? ' faved' : ''}" data-histfav="${esc(it.uid)}" title="${isFav(it.videoId) ? 'Tirar das favoritas' : 'Salvar nas favoritas'}">${isFav(it.videoId) ? ICONS.heartFill : ICONS.heart}</button>
          </div>
        </div>`).join('')
      : '<div class="placeholder">Nada tocou ainda nesta jam.</div>';
  }

  els.history.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ytlist || b.dataset.copylist) return listAction(b);
    if (b.hasAttribute('data-recap')) return openRecap();
    if (b.dataset.readd) addVideo(b.dataset.readd);
    if (b.dataset.readdnext) addVideo(b.dataset.readdnext, true);
    if (b.dataset.similar) askSimilar(b.dataset.similar);
    if (b.dataset.histfav) toggleFav((state?.history || []).find((h) => h.uid === b.dataset.histfav));
  });

  // Bolinha em cada avatar mostra como a pessoa está ouvindo; clicar abre a lista com os detalhes.
  let users = [];
  const stOf = (u) => STATUS[u.status] || STATUS.sync;
  const timedOut = (u) => (u.timeoutUntil || 0) > serverNow();
  // data-photo/data-who: é o que a foto ampliada usa. "view" = na lista de pessoas, dá pra abrir pelo teclado também
  const bigPhoto = (img) => (isPet(img) ? img.replace('.webp', '-g.webp') : img); // ouriço: no avatar vai o rosto, ampliado vai o desenho inteiro
  const photoAttrs = (img, name) => ` data-photo="${esc(bigPhoto(img))}" data-who="${esc(name)}"`;
  const avatar = (u, view) =>
    `<div class="avatar${me && u.id === me.id ? ' me' : ''}${u.avatar && !u.avatarImg ? ' emo' : ''}${u.avatarImg ? ' has-img' : ''}${timedOut(u) ? ' to' : ''}"${u.avatarImg ? photoAttrs(u.avatarImg, u.name) + ' title=""' : ''}${u.avatarImg && view === true ? ` role="button" tabindex="0" aria-label="Ver a foto de ${esc(u.name)}"` : ''} style="background-color:${esc(u.color)}${u.avatarImg ? `;background-image:url('${esc(u.avatarImg)}')` : ''}">${esc(u.avatarImg ? initials(u.name) : u.avatar || initials(u.name))}<i class="dot" data-s="${stOf(u)[0]}"></i></div>`;

  // ---------------------------------------------------------------------------
  // 👑 Coroa: configurações da sala
  // ---------------------------------------------------------------------------
  function amOwner() { return Boolean(me && users.find((u) => u.id === me.id)?.owner); }
  const lockedForMe = (k) => Boolean(state?.settings?.locks?.[k] && state.settings.ownerHere && !amOwner());
  function renderRoom() {
    const s = state?.settings;
    if (!s) return;
    const mine = amOwner();
    if (mine) localStorage.setItem(ownerKey(), '1');
    else if (users.some((u) => u.owner)) localStorage.removeItem(ownerKey());
    els.roomSetBtn.textContent = s.hasPassword ? '🔒' : '⚙️';
    els.roomSetBtn.title = s.hasPassword ? 'Sala com senha: coroa, senha e travas' : 'Coroa, senha e travas da sala';
    for (const k of ['player', 'skip', 'queue']) document.body.classList.toggle(`lock-${k}`, lockedForMe(k));
    if (els.roomModal.hidden) return;
    els.roomTitle.textContent = `Sala ${roomId}`;
    els.roomOwner.innerHTML = s.owner
      ? `👑 Coroa: <b>${esc(s.owner)}</b>${mine ? ' (você)' : s.ownerHere ? '' : ' <small>(fora da sala agora: as travas estão valendo só quando está na sala)</small>'}`
      : '👑 Ninguém está com a coroa agora';
    els.pwStatus.textContent = s.hasPassword ? 'A sala tem senha: quem chegar pelo link precisa dela.' : 'Sem senha: qualquer pessoa com o link entra.';
    els.pwForm.hidden = !mine;
    els.pwClear.hidden = !mine || !s.hasPassword;
    els.pwSave.textContent = s.hasPassword ? 'Trocar' : 'Pôr senha';
    els.roomModal.querySelectorAll('[data-lock]').forEach((cb) => {
      cb.checked = Boolean(s.locks[cb.dataset.lock]);
      cb.disabled = !mine;
    });
    els.pubToggle.checked = Boolean(s.public);
    els.pubToggle.disabled = !mine;
    els.roomHint.textContent = mine
      ? 'Pra passar a coroa, abre a lista de pessoas e toca no 👑 ao lado do nome. Se você sair por mais de 10 minutos, a coroa passa pra quem está há mais tempo na sala.'
      : 'Só quem tem a coroa muda essas opções.';
  }
  function openRoom() {
    els.roomModal.hidden = false;
    renderRoom();
  }
  const closeRoom = () => { els.roomModal.hidden = true; };
  els.roomSetBtn.onclick = openRoom;
  els.roomClose.onclick = closeRoom;
  els.roomModal.addEventListener('click', (e) => { if (e.target === els.roomModal) closeRoom(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.roomModal.hidden) closeRoom(); });
  els.pwForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = els.pwSet.value.trim();
    if (!v) return els.pwSet.focus();
    const r = await emit('roomSettings', { password: v });
    if (!r || r.error) return toast(r?.error || 'Não deu agora');
    localStorage.setItem(pwKey(), v);
    els.pwSet.value = '';
    toast('🔒 Senha salva. Manda ela junto com o convite!');
  });
  els.pwClear.onclick = async () => {
    const r = await emit('roomSettings', { password: null });
    if (!r || r.error) return toast(r?.error || 'Não deu agora');
    localStorage.removeItem(pwKey());
    toast('🔓 Sala sem senha');
  };
  els.roomModal.addEventListener('change', async (e) => {
    const cb = e.target.closest('[data-lock], #pubToggle');
    if (!cb) return;
    const r = await emit('roomSettings', cb === els.pubToggle ? { public: cb.checked } : { locks: { [cb.dataset.lock]: cb.checked } });
    if (!r || r.error) {
      cb.checked = !cb.checked;
      toast(r?.error || 'Não deu agora');
    }
  });

  const seenAt = new Map(); // id -> quando apareceu
  function renderUsers(list) {
    const first = !seenAt.size;
    for (const id of seenAt.keys()) if (!list.some((u) => u.id === id)) seenAt.delete(id);
    list.forEach((u) => { if (!seenAt.has(u.id)) seenAt.set(u.id, first ? 0 : Date.now()); });
    users = list;
    renderRoom();
    els.users.innerHTML = users.slice(0, 8).map(avatar).join('') +
      `<span class="users-count">${users.length} ${users.length === 1 ? 'pessoa' : 'pessoas'} na jam</span>`;
    [...els.users.querySelectorAll('.avatar')].forEach((el, i) => FX.pop(el, Date.now() - seenAt.get(users[i].id)));
    els.users.title = users.map((u) => `${u.name}: ${stOf(u)[1]}`).join('\n');
    if (!els.usersPop.hidden) renderUsersPop();
    renderTimeout();
    renderTv();
  }

  // ---------------------------------------------------------------------------
  // 🎮 Jogo "Adivinha a música"
  // ---------------------------------------------------------------------------
  let gameKey = '';
  function renderGame() {
    const g = state?.game;
    els.gameBar.hidden = !g;
    els.gameCover.hidden = !mystery();
    els.gameBtn.textContent = g ? '🎮 Parar jogo' : '🎮 Jogo';
    els.gameBtn.classList.toggle('on', Boolean(g));
    document.body.classList.toggle('game-on', Boolean(g));
    if (!wasTimedOut) els.chatInput.placeholder = isMobile()
      ? (mystery() ? 'Chuta a música… 🎮' : 'Mensagem…')
      : (mystery() ? 'Chuta o nome da música… 🎮' : 'Manda uma mensagem… (@ chama alguém)');
    if (!g) { gameKey = ''; return; }
    const key = JSON.stringify([g.round, g.phase, g.scores, g.reveal]);
    if (key !== gameKey) {
      gameKey = key;
      els.gameBar.classList.toggle('reveal', g.phase === 'reveal');
      if (g.phase === 'play') {
        els.gameText.textContent = `🎮 Rodada ${g.round}/${g.total} · que música é essa? Chuta no chat!`;
      } else {
        const r = g.reveal || {};
        if (r.winner) FX.confetti(els.reactLayer);
        els.gameText.textContent = r.winner ? `🎉 ${r.winner} acertou (+${r.pts})! Era “${r.title}”` : `⏰ Ninguém acertou! Era “${r.title}”`;
      }
      const medals = ['🥇', '🥈', '🥉'];
      els.gameScores.innerHTML = g.scores.length
        ? g.scores.slice(0, 6).map((x) => `<span class="gs${me && x.name === me.name ? ' me' : ''}">${medals[g.scores.findIndex((y) => y.pts === x.pts)] || ''}${x.avatar ? esc(x.avatar) + ' ' : ''}${esc(x.name)} <b>${x.pts}</b></span>`).join('')
        : '<span class="gs empty">ninguém pontuou ainda</span>';
    }
    renderGameClock();
  }
  function renderGameClock() {
    const g = state?.game;
    if (!g) return;
    const left = Math.max(0, Math.ceil((g.endsAt - serverNow()) / 1000));
    els.gameLeft.textContent = g.phase === 'play' ? `⏱ ${left}s` : (g.round < g.total ? `próxima em ${left}s` : 'última rodada!');
    els.gameLeft.classList.toggle('hurry', g.phase === 'play' && left <= 10);
    els.gameCoverLeft.textContent = `${left}s`;
  }
  async function toggleGame() {
    const r = await emit('game', { action: state?.game ? 'stop' : 'start' });
    if (!r || r.error) toast(r?.error || 'Não deu agora');
  }
  els.gameBtn.onclick = toggleGame;
  els.gameStop.onclick = toggleGame;
  els.gameGuessBtn.onclick = () => { if (isMobile()) setTab('chat'); els.chatInput.focus(); els.chatInput.scrollIntoView({ block: 'nearest' }); };

  // ---------------------------------------------------------------------------
  // Modo telão: vídeo grande + QR pra galera entrar + próximas (pra TV/notebook na festa)
  // ---------------------------------------------------------------------------
  let tvOn = false;
  let tvWentFullscreen = false;
  // ☀️ Manter a tela ligada (Wake Lock): a tela não apaga enquanto a jam está aberta.
  // O navegador solta a trava quando a aba sai da frente; pegamos de novo quando ela volta.
  let wakeWanted = localStorage.getItem('tj:wake') === '1';
  let wakeLock = null;
  let wakeBusy = false;
  async function applyWake() {
    if (!('wakeLock' in navigator) || wakeBusy) return;
    const want = (wakeWanted || tvOn) && joined && !document.hidden;
    wakeBusy = true;
    try {
      if (want && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) {
        const l = wakeLock;
        wakeLock = null;
        await l.release();
      }
    } catch { wakeLock = null; } finally { wakeBusy = false; }
    if (Boolean(wakeLock) !== ((wakeWanted || tvOn) && joined && !document.hidden) && !document.hidden) setTimeout(applyWake, 1000);
  }
  function renderWake() {
    els.wakeBtn.setAttribute('aria-pressed', String(wakeWanted));
    els.wakeBtn.title = wakeWanted ? 'Tela ligada: não vai apagar (toque pra desligar)' : 'Manter a tela ligada';
  }
  els.wakeBtn.hidden = !('wakeLock' in navigator);
  renderWake();
  els.wakeBtn.onclick = () => {
    wakeWanted = !wakeWanted;
    localStorage.setItem('tj:wake', wakeWanted ? '1' : '');
    renderWake();
    applyWake();
    toast(wakeWanted ? '☀️ A tela vai ficar ligada enquanto a jam estiver aberta' : 'A tela volta a apagar normalmente');
  };
  document.addEventListener('visibilitychange', applyWake);

  function toggleTv(on = !tvOn) {
    tvOn = on;
    applyWake(); // no telão a tela não pode apagar
    document.body.classList.toggle('tv', on);
    els.tvSide.hidden = !on;
    els.tvBtn.setAttribute('aria-pressed', String(on));
    if (on) {
      els.tvQr.src = `/api/qr?room=${encodeURIComponent(roomId)}`;
      els.tvLink.textContent = `${location.host}/room/${roomId}`;
      renderTv();
      tvWentFullscreen = false;
      document.documentElement.requestFullscreen?.().then(() => { tvWentFullscreen = true; }).catch(() => {});
      scrollTo(0, 0);
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }
  function renderTv() {
    if (!tvOn) return;
    const cur = state?.current;
    els.tvTitle.textContent = cur ? (mystery() ? MYSTERY : cur.title) : 'Nada tocando';
    els.tvSub.textContent = cur ? `adicionada por ${addedBy(cur)}` : 'Adiciona uma música pelo celular 👆';
    const q = (state?.queue || []).slice(0, 5);
    els.tvQueue.innerHTML = q.length
      ? q.map((it) => (state.game ? { ...it, title: MYSTERY, thumb: '/icons/icon-192.png' } : it)).map((it, i) => `<div class="tv-q"><span class="n">${i + 1}</span><img src="${esc(it.thumb)}" alt=""><div><div class="t">${esc(it.title)}</div><div class="s">por ${esc(addedBy(it))}</div></div></div>`).join('') +
        ((state.queue.length > 5) ? `<div class="tv-more">+ ${state.queue.length - 5} na fila</div>` : '')
      : '<div class="tv-more">A fila está vazia</div>';
    els.tvUsers.innerHTML = users.slice(0, 12).map(avatar).join('') + `<span>${users.length} na jam</span>`;
  }
  els.tvBtn.onclick = () => toggleTv();
  els.tvExit.onclick = () => toggleTv(false);
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && tvOn && tvWentFullscreen) toggleTv(false); // saiu da tela cheia (Esc) → sai do telão
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tvOn && !anyModalOpen()) toggleTv(false); });

  // ---------------------------------------------------------------------------
  // Timeout por votação
  // ---------------------------------------------------------------------------
  const myUntil = () => (me && users.find((u) => u.id === me.id)?.timeoutUntil) || 0;
  const iAmTimedOut = () => myUntil() > serverNow();
  let wasTimedOut = false;

  function renderTimeout() {
    const on = iAmTimedOut();
    els.timeoutBar.hidden = !on;
    if (on) {
      els.timeoutBar.textContent = `⏳ Você está de timeout por ${fmt((myUntil() - serverNow()) / 1000)}. Dá pra ouvir, mas não dá pra mexer na fila, nos controles nem no chat.`;
    }
    if (on === wasTimedOut) return;
    wasTimedOut = on;
    document.body.classList.toggle('timed-out', on);
    for (const el of [els.playBtn, els.skipBtn, els.seek, els.chatInput, els.addInput, els.addBtn, els.miniPlay, els.miniSkip]) el.disabled = on;
    els.chatInput.placeholder = on ? 'Você está de timeout ⏳' : 'Manda uma mensagem…';
    if (!on && me) toast('Seu timeout acabou ✅');
    renderKick();
  }

  let kickKey = '';
  function renderKick() {
    const k = state?.kick;
    els.kickBar.hidden = !k || !me;
    if (!k || !me) { kickKey = ''; return; }
    const mine = k.target === me.id;
    const voted = k.voters.includes(me.id);
    const key = [k.target, k.votes, k.needed, voted, iAmTimedOut()].join('|');
    if (key !== kickKey) {
      kickKey = key;
      const who = (k.targetAvatar ? k.targetAvatar + ' ' : '') + k.targetName;
      els.kickBar.classList.toggle('mine', mine);
      els.kickText.textContent = mine
        ? `🫣 A galera está votando pra te dar timeout de 5 min · ${k.votes}/${k.needed} votos`
        : `⏳ Timeout de 5 min para ${who}? ${k.votes}/${k.needed} votos`;
      els.kickBtn.hidden = mine || iAmTimedOut();
      els.kickBtn.textContent = voted ? 'Tirar meu voto' : 'Votar sim';
      els.kickBtn.classList.toggle('primary', !voted);
    }
    els.kickLeft.textContent = `${Math.max(0, Math.ceil((k.endsAt - serverNow()) / 1000))}s`;
  }
  els.kickBtn.onclick = async () => {
    if (!state?.kick) return;
    const r = await emit('kickVote', { target: state.kick.target });
    if (!r || r.error) toast(r?.error || 'Não deu agora');
  };

  function renderUsersPop() {
    const listening = users.filter((u) => u.status === 'ok').length;
    const head = state?.current
      ? `${listening} de ${users.length} ${users.length === 1 ? 'ouvindo' : 'ouvindo junto'}`
      : `${users.length} ${users.length === 1 ? 'pessoa' : 'pessoas'} na jam`;
    els.usersPop.innerHTML = `<div class="head">${head}</div>` + users.map((u) => `
      <div class="u${me && u.id === me.id ? ' mine' : ''}"${me && u.id === me.id ? ' data-editname title="Trocar meu nome"' : ''}>
        ${avatar(u, !(me && u.id === me.id))}
        <span class="nm">${esc(u.name)}${u.owner ? ' <span class="crown" title="Tem a coroa da sala">👑</span>' : ''}${me && u.id === me.id ? ' <small>(você)</small>' : ''}</span>
        ${timedOut(u)
          ? `<span class="stx to">⏳ timeout ${fmt(Math.max(0, (u.timeoutUntil - serverNow()) / 1000))}</span>`
          : `<span class="stx"><i class="dot" data-s="${stOf(u)[0]}"></i>${esc(stOf(u)[1])}</span>`}
        ${me && u.id !== me.id && !timedOut(u) && !iAmTimedOut()
          ? `<button type="button" class="icon-btn sm kick-btn${state?.kick?.target === u.id && state.kick.voters.includes(me.id) ? ' voted' : ''}" data-kick="${esc(u.id)}" title="Votar timeout de 5 min para ${esc(u.name)}">⏳</button>`
          : ''}
        ${me && u.id !== me.id && amOwner()
          ? `<button type="button" class="icon-btn sm crown-btn" data-crown="${esc(u.id)}" data-name="${esc(u.name)}" title="Passar a coroa pra ${esc(u.name)}">👑</button>`
          : ''}
      </div>`).join('') +
      '<button type="button" class="edit-me" data-me>👤 Meu perfil</button>' +
      '<button type="button" class="edit-me" data-editme>✏️ Mudar nome, avatar e cor</button>' +
      '<button type="button" class="edit-me" data-roomset>⚙️ Coroa, senha e travas da sala</button>';
  }

  function toggleUsersPop(show = els.usersPop.hidden) {
    els.usersPop.hidden = !show;
    els.users.setAttribute('aria-expanded', String(show));
    if (show) renderUsersPop();
  }
  els.users.addEventListener('click', () => toggleUsersPop());
  els.usersPop.addEventListener('keydown', (e) => {
    const ph = e.target.closest('[data-photo][role="button"]');
    if (ph && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPhoto(ph); }
  });
  els.usersPop.addEventListener('click', async (e) => {
    const ph = e.target.closest('[data-photo][role="button"]'); // na própria linha, tocar continua abrindo a edição
    if (ph) return openPhoto(ph);
    if (e.target.closest('[data-me]')) {
      toggleUsersPop(false);
      return openMe();
    }
    if (e.target.closest('[data-roomset]')) {
      toggleUsersPop(false);
      return openRoom();
    }
    const cr = e.target.closest('[data-crown]');
    if (cr) {
      if (!confirm(`Passar a coroa 👑 pra ${cr.dataset.name}? Quem tem a coroa cuida da senha e das travas da sala.`)) return;
      const r = await emit('giveCrown', { target: cr.dataset.crown });
      if (!r || r.error) toast(r?.error || 'Não deu agora');
      return;
    }
    const k = e.target.closest('[data-kick]');
    if (k) {
      const r = await emit('kickVote', { target: k.dataset.kick });
      if (!r || r.error) toast(r?.error || 'Não deu agora');
      else if (r.cancelled) toast('Voto retirado');
      return;
    }
    const edit = e.target.closest('[data-editme], [data-editname]');
    if (!edit) return;
    toggleUsersPop(false);
    openProfile(edit.hasAttribute('data-editname'));
  });
  els.users.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleUsersPop(); }
  });
  document.addEventListener('click', (e) => {
    if (!els.usersPop.hidden && !e.target.closest('.users-wrap, .modal')) toggleUsersPop(false); // fechar a foto não fecha a lista
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !anyModalOpen()) toggleUsersPop(false); });
  renderFavs();

  // ---------------------------------------------------------------------------
  // Perfil: emoji + cor (fica salvo no aparelho e vale pra todas as jams)
  // ---------------------------------------------------------------------------
  let draft = null;

  function paintAvatar(el, av, color, name, img) {
    el.classList.toggle('emo', Boolean(av) && !img);
    el.classList.toggle('has-img', Boolean(img));
    el.textContent = img ? initials(name) : av || initials(name);
    el.style.backgroundColor = color || 'var(--line2)';
    el.style.backgroundImage = img ? `url("${img}")` : 'none';
  }
  function paintLanding() { paintAvatar(els.landingAvatar, profile.avatar, profile.color, els.nameInput.value, profile.img); }
  const inRoom = () => Boolean(joined && me);
  const profileName = () => (inRoom() ? els.profileNameInput.value.trim() || me.name : els.nameInput.value.trim());

  function openProfile(focusName) {
    draft = { avatar: me ? me.avatar || '' : profile.avatar, color: me?.color || profile.color, img: profile.img };
    // Na sala dá pra trocar o nick aqui mesmo; na tela inicial o nome fica no campo de lá.
    els.profileNameRow.hidden = !inRoom();
    if (inRoom()) els.profileNameInput.value = me.name;
    renderPicker();
    els.profileModal.hidden = false;
    if (focusName === true && inRoom()) { els.profileNameInput.focus(); els.profileNameInput.select(); }
  }
  els.profileNameInput.addEventListener('input', () => renderPicker());
  els.profileNameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') els.profileSave.click(); });
  function closeProfile() { els.profileModal.hidden = true; }

  function renderPicker() {
    const name = profileName();
    els.profileName.textContent = name ? `Assim a galera vai te ver, ${name}` : 'Assim a galera vai te ver na jam';
    els.petGrid.style.setProperty('--pet-bg', draft.color || 'var(--line2)');
    if (!els.petGrid.childElementCount) {
      els.petGrid.innerHTML = PETS.map((p) => `<button type="button" data-pet="${p.img}" style="background-image:url('${p.img}')" title="${p.name}" aria-label="${p.name}"></button>`).join('');
    }
    els.petGrid.querySelectorAll('[data-pet]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pet === draft.img)));
    els.emojiGrid.innerHTML =
      AVATARS.map((e) => `<button type="button" data-emo="${e}" aria-pressed="${!draft.img && draft.avatar === e}">${e}</button>`).join('');
    els.colorGrid.innerHTML = AVATAR_COLORS.map((c) =>
      `<button type="button" data-color="${c}" style="background:${c}" aria-pressed="${draft.color === c}" aria-label="Cor ${c}"></button>`).join('');
    paintAvatar(els.profilePreview, draft.avatar, draft.color, name, draft.img);
    const ownPhoto = Boolean(draft.img) && !isPet(draft.img);
    els.photoRemove.hidden = !ownPhoto;
    els.photoPick.textContent = ownPhoto ? '📷 Trocar foto' : '📷 Escolher foto';
    els.emojiGrid.classList.toggle('dim', Boolean(draft.img));
  }

  // Foto: recorta o centro num quadrado e reduz pra 384x384 aqui mesmo (fica em torno de 30 KB).
  // Foto muito detalhada que não couber no limite cai pra um tamanho menor
  async function shrinkPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      if (!side) throw new Error('vazia');
      const cv = document.createElement('canvas');
      const ctx = cv.getContext('2d');
      for (const px of [384, 256, 128]) {
        cv.width = cv.height = px;
        ctx.imageSmoothingQuality = 'high'; // mudar o tamanho do canvas zera isso
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, px, px);
        for (const q of [0.85, 0.7, 0.5]) {
          let out = cv.toDataURL('image/webp', q);
          if (!out.startsWith('data:image/webp')) out = cv.toDataURL('image/jpeg', q); // Safari não gera webp
          if (out.length < 55000) return out;
        }
      }
      throw new Error('grande');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  els.photoPick.onclick = () => els.photoInput.click();
  els.photoInput.addEventListener('change', async () => {
    const f = els.photoInput.files[0];
    els.photoInput.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast('Escolhe uma imagem 🙂');
    try {
      draft.img = await shrinkPhoto(f);
      renderPicker();
    } catch {
      toast('Não consegui abrir essa imagem. Tenta outra (JPG ou PNG).');
    }
  });
  els.photoRemove.onclick = () => { draft.img = draft.avatar ? '' : randomPet(); renderPicker(); };
  els.petGrid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pet]');
    if (!b) return;
    draft.img = b.dataset.pet;
    draft.avatar = '';
    renderPicker();
  });

  els.emojiGrid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-emo]');
    if (!b) return;
    draft.avatar = b.dataset.emo;
    draft.img = '';
    renderPicker();
  });
  els.colorGrid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    draft.color = b.dataset.color;
    renderPicker();
  });
  els.profileSave.onclick = async () => {
    const newName = inRoom() ? els.profileNameInput.value.trim() : null;
    if (newName === '') { els.profileNameInput.focus(); return toast('O nome não pode ficar vazio'); }
    profile = { avatar: draft.avatar, color: draft.color || '', img: draft.img || '' };
    localStorage.setItem('tj:avatar', profile.avatar);
    localStorage.removeItem('tj:petAuto'); // agora foi escolhido: ninguém troca
    localStorage.setItem('tj:color', profile.color);
    try { localStorage.setItem('tj:avatarImg', profile.img); } catch { toast('Não deu pra guardar a foto neste aparelho'); }
    closeProfile();
    paintLanding();
    if (!joined || !me) return;
    const renamed = newName && newName !== me.name;
    const r = await emit('profile', { avatar: profile.avatar, color: profile.color, img: profile.img, name: newName });
    if (!r || r.error) return toast(r?.error || 'Não deu para salvar agora');
    me = r.me;
    myName = me.name; // reconectando, entra com o nome novo
    localStorage.setItem('tj:name', me.name);
    els.nameInput.value = me.name;
    toast(renamed ? `Agora você é ${me.name} ✨` : 'Perfil atualizado ✨');
  };
  els.profileCancel.onclick = closeProfile;
  els.profileModal.addEventListener('click', (e) => { if (e.target === els.profileModal) closeProfile(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.profileModal.hidden) closeProfile(); });
  els.landingAvatar.onclick = openProfile;
  paintLanding();

  // ---------------------------------------------------------------------------
  // Chat
  // ---------------------------------------------------------------------------
  const isMobile = () => matchMedia('(max-width: 900px)').matches;
  let activeTab = 'queue';
  let chatLive = true;
  let unread = 0;
  els.layout.dataset.tab = activeTab;

  function setTab(tab) {
    activeTab = tab;
    els.layout.dataset.tab = tab;
    document.querySelectorAll('.mtab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    FX.tabs();
    if (tab === 'chat') {
      unread = 0;
      els.chatBadge.hidden = true;
      els.messages.scrollTop = els.messages.scrollHeight;
      showChat();
    }
  }
  // No celular o chat fica embaixo do vídeo: rola até ele aparecer inteiro
  const mtabs = document.querySelector('.mtabs');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let chatCheck = 0;
  function showChat(jump) {
    if (!isMobile()) return;
    mtabs.scrollIntoView({ block: 'start', behavior: jump || calm.matches ? 'auto' : 'smooth' });
    // celular ocupado (vídeo carregando) às vezes larga a rolagem suave no meio: aí vai direto
    clearTimeout(chatCheck);
    chatCheck = setTimeout(() => {
      if (activeTab === 'chat' && Math.abs(mtabs.getBoundingClientRect().top) > 100) mtabs.scrollIntoView({ block: 'start' });
    }, 800);
  }
  // a pessoa rolou sozinha? não puxa a tela dela de volta
  ['touchstart', 'wheel'].forEach((ev) => window.addEventListener(ev, () => clearTimeout(chatCheck), { passive: true }));
  // Com o teclado aberto sobra pouca tela: o chat encolhe pra caber em cima dele
  const vv = window.visualViewport;
  let keyboardOpen = false;
  function fitKeyboard() {
    const h = vv.height * vv.scale; // o zoom da pessoa não conta como teclado
    const open = isMobile() && document.documentElement.clientHeight - h > 120;
    document.documentElement.style.setProperty('--vvh', `${Math.round(h)}px`);
    const was = keyboardOpen;
    document.body.classList.toggle('teclado', open);
    keyboardOpen = open;
    if (activeTab === 'chat' && (open ? document.activeElement === els.chatInput : was)) showChat(true);
  }
  vv?.addEventListener('resize', fitKeyboard);
  // Mudou de tamanho (teclado, girar a tela)? Quem estava vendo a última mensagem continua vendo
  let chatAtEnd = true;
  els.messages.addEventListener('scroll', () => { chatAtEnd = els.messages.scrollHeight - els.messages.scrollTop - els.messages.clientHeight < 60; }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { if (chatAtEnd) els.messages.scrollTop = els.messages.scrollHeight; }).observe(els.messages);
  // Tocar em Enviar não fecha o teclado
  els.chatForm.querySelector('[type="submit"]').addEventListener('mousedown', (e) => e.preventDefault());
  document.querySelectorAll('.mtab').forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });

  // ---- chat turbinado: responder, reagir e @menção ----
  const CHAT_REACTS = ['👍', '😂', '❤️', '🔥', '😮', '😢'];
  const msgById = new Map();
  const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let replyTo = null;

  function withMentions(text) {
    const html = esc(text);
    const names = [...new Set([...users.map((u) => u.name), me?.name].filter(Boolean))].sort((x, y) => y.length - x.length);
    if (!names.length) return html;
    const re = new RegExp(`@(${names.map((n) => reEsc(esc(n))).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    return html.replace(re, (all, n) => `<span class="mention${me && n.toLowerCase() === esc(me.name).toLowerCase() ? ' me' : ''}">${all}</span>`);
  }
  const mentionsMe = (m) => Boolean(me && m.name !== me.name &&
    (new RegExp(`@${reEsc(me.name)}(?![\\p{L}\\p{N}])`, 'iu').test(m.text) || m.reply?.name === me.name));

  function renderMsgReacts(el, reacts) {
    const box = el.querySelector('.mreacts');
    if (!box) return;
    const list = Object.entries(reacts || {});
    box.hidden = !list.length;
    box.innerHTML = list.map(([e, names]) =>
      `<button type="button" class="mr${me && names.includes(me.name) ? ' on' : ''}" data-mreact="${e}" title="${esc(names.join(', '))}">${e} ${names.length}</button>`).join('');
  }

  function startReply(id) {
    const m = msgById.get(id);
    if (!m) return;
    replyTo = id;
    const t = m.text || '📷 Foto';
    els.replyText.textContent = `↩ Respondendo ${m.name}: ${t.length > 60 ? t.slice(0, 60) + '…' : t}`;
    els.replyBar.hidden = false;
    if (isMobile()) setTab('chat');
    els.chatInput.focus();
  }
  function cancelReply() { replyTo = null; els.replyBar.hidden = true; }
  els.replyCancel.onclick = cancelReply;

  els.messages.addEventListener('click', (e) => {
    const msg = e.target.closest('.msg[data-id]');
    const r = e.target.closest('[data-mreact]');
    if (r && msg) { socket.emit('chatReact', { id: msg.dataset.id, emoji: r.dataset.mreact }); msg.classList.remove('open'); return; }
    if (e.target.closest('[data-reply]') && msg) { msg.classList.remove('open'); startReply(msg.dataset.id); return; }
    const im = e.target.closest('[data-img]');
    if (im) { openImg(im.dataset.img); return; }
    const ph = e.target.closest('[data-photo]');
    if (ph) { openPhoto(ph); return; }
    const j = e.target.closest('[data-jump]');
    if (j) {
      const t = els.messages.querySelector(`[data-id="${CSS.escape(j.dataset.jump)}"]`);
      if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1400); }
      return;
    }
    // no celular não tem "passar o mouse": tocar na mensagem mostra os botões
    if (msg && matchMedia('(hover: none)').matches) {
      els.messages.querySelectorAll('.msg.open').forEach((x) => x !== msg && x.classList.remove('open'));
      msg.classList.toggle('open');
    }
  });

  // @ autocompletar
  let mentionList = [];
  let mentionSel = 0;
  function mentionQuery() {
    const before = els.chatInput.value.slice(0, els.chatInput.selectionStart);
    const m = before.match(/(?:^|\s)@([^@\n]{0,24})$/);
    return m ? m[1] : null;
  }
  function renderMentionPop() {
    const q = mentionQuery();
    mentionList = q === null ? [] : users.filter((u) => (!me || u.id !== me.id) && u.name.toLowerCase().startsWith(q.toLowerCase())).slice(0, 6);
    mentionSel = Math.min(mentionSel, Math.max(0, mentionList.length - 1));
    els.mentionPop.hidden = !mentionList.length;
    els.mentionPop.innerHTML = mentionList.map((u, i) =>
      `<button type="button" class="mp${i === mentionSel ? ' on' : ''}" data-mention="${esc(u.name)}">${avatar(u)}<span>${esc(u.name)}</span></button>`).join('');
  }
  function pickMention(name) {
    const pos = els.chatInput.selectionStart;
    const v = els.chatInput.value;
    const before = v.slice(0, pos).replace(/@([^@\n]{0,24})$/, () => `@${name} `);
    els.chatInput.value = before + v.slice(pos);
    els.chatInput.setSelectionRange(before.length, before.length);
    els.mentionPop.hidden = true;
    mentionList = [];
    els.chatInput.focus();
  }
  els.chatInput.addEventListener('input', () => { mentionSel = 0; renderMentionPop(); });
  els.chatInput.addEventListener('blur', () => setTimeout(() => { els.mentionPop.hidden = true; }, 150));
  els.chatInput.addEventListener('keydown', (e) => {
    if (els.mentionPop.hidden || !mentionList.length) {
      if (e.key === 'Escape' && replyTo) cancelReply();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      mentionSel = (mentionSel + (e.key === 'ArrowDown' ? 1 : -1) + mentionList.length) % mentionList.length;
      renderMentionPop();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      pickMention(mentionList[mentionSel].name);
    } else if (e.key === 'Escape') {
      els.mentionPop.hidden = true;
    }
  });
  els.mentionPop.addEventListener('mousedown', (e) => e.preventDefault()); // não tira o foco do campo
  els.mentionPop.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mention]');
    if (b) pickMention(b.dataset.mention);
  });

  function addChat(m) {
    const mine = Boolean(me && m.name === me.name);
    const atBottom = els.messages.scrollHeight - els.messages.scrollTop - els.messages.clientHeight < 60;
    const div = document.createElement('div');
    const time = new Date(m.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (m.type === 'system') {
      div.className = /adicionou “/.test(m.text) ? 'msg system add-msg' : 'msg system'; // no jogo fica borrado (entregaria as próximas)
      div.textContent = m.text;
      if (/Pulando/.test(m.text) && Date.now() - m.ts < 5000) showAddError(m.text);
    } else {
      msgById.set(m.id, m);
      const forMe = mentionsMe(m);
      div.className = `msg${mine ? ' mine' : ''}${forMe ? ' mention-me' : ''}`;
      div.dataset.id = m.id;
      div.innerHTML =
        (m.reply ? `<div class="quote" data-jump="${esc(m.reply.id)}" title="Ver a mensagem original">↩ <b>${esc(m.reply.name)}</b> ${esc(m.reply.text)}</div>` : '') +
        `<span class="who"${m.avatarImg ? photoAttrs(m.avatarImg, m.name) : ''} style="color:${esc(m.color)}">${m.avatarImg ? `<span class="mini-av" style="background-color:${esc(m.color)};background-image:url('${esc(m.avatarImg)}')"></span>` : m.avatar ? `<span class="em">${esc(m.avatar)}</span>` : ''}${esc(m.name)}</span>` +
        `<span class="txt">${withMentions(m.text || '')}</span><span class="at">${time}</span>` +
        (m.img ? `<button type="button" class="chat-img" data-img="${esc(m.img)}" title="Ver maior"><img src="${esc(m.img)}" alt="Foto de ${esc(m.name)}"></button>` : '') +
        '<div class="mreacts" hidden></div>' +
        `<div class="mtools"><button type="button" data-reply title="Responder">↩</button>${CHAT_REACTS.map((e) => `<button type="button" data-mreact="${e}" title="Reagir com ${e}">${e}</button>`).join('')}</div>`;
      renderMsgReacts(div, m.reacts);
      const pic = div.querySelector('.chat-img img');
      if (pic) {
        pic.onload = () => { if (atBottom) els.messages.scrollTop = els.messages.scrollHeight; };
        pic.onerror = () => { const x = document.createElement('small'); x.className = 'img-gone'; x.textContent = '📷 imagem expirou'; pic.parentElement.replaceWith(x); };
      }
      // Alguém me chamou (@nome ou respondeu minha mensagem)
      if (forMe && Date.now() - m.ts < 5000) {
        const chatVisible = !document.hidden && (!isMobile() || activeTab === 'chat');
        if (!chatVisible) {
          const t = m.text || '📷 Foto';
          toast(`💬 ${m.name} te chamou: ${t.length > 60 ? t.slice(0, 60) + '…' : t}`);
          navigator.vibrate?.(120);
        }
        if (document.hidden) { mentionUnread++; refreshTitle(); }
      }
    }
    if (chatLive) div.classList.add('fresh');
    els.messages.appendChild(div);
    if (atBottom) els.messages.scrollTop = els.messages.scrollHeight;
    if (m.type === 'user' && isMobile() && activeTab !== 'chat' && Date.now() - m.ts < 5000) {
      unread++;
      els.chatBadge.textContent = unread > 9 ? '9+' : unread;
      els.chatBadge.hidden = false;
    }
  }

  // 📷 Fotos e GIFs: escolher, colar (Ctrl+V) ou soltar em cima do chat. Só vai quando aperta Enviar.
  const IMG_MAX = 2 * 1024 * 1024;
  let pic = null; // Blob pronto pra mandar
  let picBusy = false;
  function setPic(blob) {
    if (els.imgPrev.src) URL.revokeObjectURL(els.imgPrev.src);
    pic = blob;
    els.imgBar.hidden = !blob;
    if (!blob) return els.imgPrev.removeAttribute('src');
    els.imgPrev.src = URL.createObjectURL(blob);
    els.imgInfo.textContent = `${blob.type === 'image/gif' ? 'GIF' : 'Foto'} pronta (${blob.size > 1e6 ? (blob.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(blob.size / 1024)) + ' KB'}). Aperta Enviar!`;
    if (isMobile()) setTab('chat');
    els.chatInput.focus();
  }
  // Foto vira no máximo 1280px (isso também tira a localização do arquivo). GIF vai inteiro, senão perde a animação.
  async function shrinkForChat(file) {
    if (file.type === 'image/gif') {
      if (file.size > IMG_MAX) throw new Error('GIF muito grande: o máximo é 2 MB');
      return file;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Não consegui abrir essa imagem')); i.src = url; });
      const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = cv.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, cv.width, cv.height);
      for (const q of [0.82, 0.65, 0.45]) {
        let b = await new Promise((r) => cv.toBlob(r, 'image/webp', q));
        if (b?.type !== 'image/webp') b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', q)); // Safari antigo
        if (b && b.size <= 700 * 1024) return b;
        if (b && q === 0.45 && b.size <= IMG_MAX) return b;
      }
      throw new Error('Essa imagem ficou grande demais');
    } finally { URL.revokeObjectURL(url); }
  }
  async function takePic(file) {
    if (!file) return;
    if (iAmTimedOut()) return toast('Você está de timeout ⏳');
    if (!file.type.startsWith('image/')) return toast('Escolhe uma imagem 🙂');
    try { setPic(await shrinkForChat(file)); } catch (e) { toast(e.message || 'Não consegui abrir essa imagem'); }
  }
  els.imgBtn.onclick = () => els.imgInput.click();
  els.imgInput.addEventListener('change', () => { const f = els.imgInput.files[0]; els.imgInput.value = ''; takePic(f); });
  els.imgCancel.onclick = () => setPic(null);
  els.chatInput.addEventListener('paste', (e) => {
    const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); takePic(f); }
  });
  const chatBox = els.messages.closest('.chat');
  chatBox.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  chatBox.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) { e.preventDefault(); takePic(f); } });
  // Foto em tela cheia: do chat (sem nome) ou de uma pessoa (com o nome embaixo)
  let photoFrom = null; // de quem era a foto aberta pelo teclado, pra devolver o foco
  function openImg(src, who = '') {
    hidePhotoCard();
    photoFrom = null;
    els.imgModal.classList.toggle('person', Boolean(who));
    els.imgBig.style.width = '';
    els.imgBig.alt = who ? `Foto de ${who}` : 'Foto do chat';
    els.imgName.textContent = who;
    els.imgName.hidden = !who;
    els.imgBig.src = src;
    els.imgModal.hidden = false;
  }
  function openPhoto(el) {
    const byKey = document.activeElement === el;
    openImg(el.dataset.photo, el.dataset.who);
    if (byKey) photoFrom = el.dataset.who;
  }
  // foto de pessoa: amplia, mas sem passar do que a resolução aguenta (as antigas têm só 128px)
  els.imgBig.onload = () => {
    if (els.imgModal.classList.contains('person')) els.imgBig.style.width = `${Math.min(420, els.imgBig.naturalWidth * 2)}px`;
  };
  els.imgBig.onerror = () => { closeImg(); toast('Essa foto não está mais disponível'); };
  const closeImg = () => {
    els.imgModal.hidden = true;
    setTimeout(() => { if (els.imgModal.hidden) els.imgBig.removeAttribute('src'); }, 300);
    if (photoFrom && !els.usersPop.hidden) els.usersPop.querySelector(`[data-photo][data-who="${CSS.escape(photoFrom)}"]`)?.focus();
    photoFrom = null;
  };
  els.imgModal.onclick = closeImg;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.imgModal.hidden) closeImg(); });

  // Passar o mouse numa foto de perfil mostra ela maior, do lado. No toque não existe "passar": lá é tocar.
  let cardEl = null, cardTimer = 0, cardAt = [0, 0];
  function hidePhotoCard() {
    clearTimeout(cardTimer);
    cardEl = null;
    els.photoCard.hidden = true;
  }
  function showPhotoCard() {
    // a lista pode ter sido redesenhada durante a espera: pega a foto que está embaixo do mouse agora
    if (cardEl && !cardEl.isConnected) cardEl = document.elementFromPoint(...cardAt)?.closest('[data-photo]');
    const el = cardEl;
    if (!el) return hidePhotoCard();
    const card = els.photoCard;
    const u = users.find((x) => x.name === el.dataset.who);
    card.querySelector('img').src = el.dataset.photo;
    card.querySelector('b').textContent = el.dataset.who;
    card.querySelector('span').textContent = u ? stOf(u)[1] : '';
    card.hidden = false;
    const r = el.getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight, gap = 10;
    const pop = el.closest('.users-pop')?.getBoundingClientRect();
    let x = r.left + r.width / 2 - w / 2;
    let y = r.bottom + gap + h <= innerHeight ? r.bottom + gap : r.top - gap - h;
    if (pop && pop.left - gap - w >= 8) { x = pop.left - gap - w; y = r.top - 8; } // na lista: ao lado, sem tampar os nomes
    card.style.left = `${Math.max(8, Math.min(x, innerWidth - w - 8))}px`;
    card.style.top = `${Math.max(8, Math.min(y, innerHeight - h - 8))}px`;
  }
  document.addEventListener('pointerover', (e) => {
    const el = e.pointerType === 'mouse' ? e.target.closest?.('[data-photo]') : null;
    if (!el || (!els.usersPop.hidden && el.closest('#users'))) return hidePhotoCard();
    // a lista é redesenhada a toda hora: mesma pessoa e mesma foto, o cartão fica onde está
    const same = cardEl && cardEl.dataset.photo === el.dataset.photo && cardEl.dataset.who === el.dataset.who;
    cardAt = [e.clientX, e.clientY];
    if (same && (cardEl === el || !cardEl.isConnected)) { cardEl = el; return; }
    const wasOpen = !els.photoCard.hidden;
    hidePhotoCard();
    cardEl = el;
    cardTimer = setTimeout(showPhotoCard, wasOpen ? 40 : 180);
  });
  els.photoCard.querySelector('img').onerror = hidePhotoCard;
  document.documentElement.addEventListener('pointerleave', hidePhotoCard);
  document.addEventListener('pointerdown', hidePhotoCard);
  // só some se rolou o lugar onde a foto está (o chat rola sozinho a cada mensagem)
  document.addEventListener('scroll', (e) => { if (cardEl && e.target.contains(cardEl)) hidePhotoCard(); }, true);
  document.addEventListener('keydown', hidePhotoCard);
  async function sendPic(text) {
    if (picBusy) return;
    picBusy = true;
    els.imgInfo.textContent = 'Mandando…';
    try {
      const t = await emit('imgTicket', { text, replyTo: replyTo || undefined });
      if (!t || t.error) throw new Error(t?.error || 'Não deu agora');
      const r = await fetch(`/api/img?t=${t.ticket}`, { method: 'POST', body: pic, headers: { 'Content-Type': pic.type } }).then((x) => x.json());
      if (r.error) throw new Error(r.error);
      setPic(null);
      if (els.chatInput.value.trim() === text) els.chatInput.value = '';
      cancelReply();
    } catch (e) {
      els.imgInfo.textContent = 'Não foi. Aperta Enviar pra tentar de novo';
      toast(e instanceof TypeError ? 'Sem conexão pra mandar a imagem' : e.message);
    } finally { picBusy = false; }
  }

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = els.chatInput.value.trim();
    els.mentionPop.hidden = true;
    if (pic) return sendPic(text);
    if (!text) return;
    socket.emit('chat', { text, replyTo: replyTo || undefined });
    els.chatInput.value = '';
    cancelReply();
    els.mentionPop.hidden = true;
  });
})();
