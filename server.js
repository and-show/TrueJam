const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');

// Lê variáveis do arquivo .env (ex.: YOUTUBE_API_KEY), se existir.
try {
  process.loadEnvFile();
} catch {}

const PORT = process.env.PORT || 3000;
const YT_KEY = process.env.YOUTUBE_API_KEY || '';
const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(PUBLIC_DIR));
app.get('/room/:id', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.get('/api/config', (_req, res) => res.json({ search: Boolean(YT_KEY) }));

// ---------------------------------------------------------------------------
// YouTube helpers
// ---------------------------------------------------------------------------

function parseVideoId(input) {
  const s = String(input || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') {
    id = u.pathname.slice(1).split('/')[0];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v');
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
      if (m) id = m[1];
    }
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

const metaCache = new Map();

// Vídeos que já deram erro de "não pode tocar fora do YouTube": somem da busca e são recusados.
const fs = require('fs');
const BLOCKED_FILE = path.join(__dirname, 'blocked.json');
const blocked = new Map(); // videoId -> título
try {
  for (const [id, title] of Object.entries(JSON.parse(fs.readFileSync(BLOCKED_FILE, 'utf8')))) blocked.set(id, title);
} catch {}
function blockVideo(id, title) {
  if (blocked.has(id)) return;
  blocked.set(id, title);
  fs.writeFile(BLOCKED_FILE, JSON.stringify(Object.fromEntries(blocked), null, 2), () => {});
}

async function fetchMeta(id) {
  if (metaCache.has(id)) return metaCache.get(id);
  try {
    const target = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${target}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (r.status === 401 || r.status === 403) {
      return { error: 'Esse vídeo não permite ser tocado fora do YouTube 😕' };
    }
    if (r.status === 400 || r.status === 404) {
      return { error: 'Vídeo não encontrado (privado ou removido?)' };
    }
    if (!r.ok) throw new Error(`oembed ${r.status}`);
    const d = await r.json();
    const meta = { title: d.title || `Vídeo ${id}`, author: d.author_name || '' };
    metaCache.set(id, meta);
    return meta;
  } catch {
    // Sem internet no servidor ou YouTube instável: adiciona assim mesmo.
    return { title: `Vídeo ${id}`, author: '' };
  }
}

const decodeEntities = (s) =>
  String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

app.get('/api/search', async (req, res) => {
  if (!YT_KEY) return res.status(501).json({ error: 'Busca desativada (sem YOUTUBE_API_KEY)' });
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (!q) return res.json({ items: [] });
  try {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoEmbeddable: 'true',
      maxResults: '20',
      q,
      key: YT_KEY,
    });
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, {
      signal: AbortSignal.timeout(8000),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Falha na busca' });
    res.json({
      items: (data.items || [])
        .filter((it) => it.id && it.id.videoId && !blocked.has(it.id.videoId))
        .slice(0, 10)
        .map((it) => ({
          videoId: it.id.videoId,
          title: decodeEntities(it.snippet.title),
          author: decodeEntities(it.snippet.channelTitle),
          thumb: `https://i.ytimg.com/vi/${it.id.videoId}/mqdefault.jpg`,
        })),
    });
  } catch {
    res.status(502).json({ error: 'Falha na busca' });
  }
});

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

const COLORS = ['#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#f87171', '#2dd4bf', '#fb923c', '#c084fc', '#a3e635'];
const rooms = new Map();
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
const uid = () => crypto.randomBytes(6).toString('hex');
const clean = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function createRoom(id) {
  const room = {
    id,
    users: new Map(),
    queue: [],
    current: null,
    playing: false,
    position: 0, // segundos, no instante updatedAt
    updatedAt: Date.now(),
    chat: [],
    emptySince: null,
  };
  rooms.set(id, room);
  return room;
}

// Se updatedAt está no futuro, a música está "agendada": todos seguram em position e
// começam juntos naquele instante (dá tempo de todo mundo carregar/bufferizar).
function currentPos(room) {
  if (!room.current) return 0;
  return room.playing ? room.position + Math.max(0, Date.now() - room.updatedAt) / 1000 : room.position;
}

// ms. A primeira música da sala ganha mais tempo: o player do YouTube ainda está "esquentando".
const START_DELAY = { firstSong: 2500, newSong: 1500, resume: 400, seek: 700 };

function setPlayback(room, playing, position, delayMs = 0) {
  room.playing = playing;
  room.position = Math.max(0, position);
  room.updatedAt = Date.now() + (playing ? delayMs : 0);
}

function publicState(room) {
  const current = room.current && { ...room.current, errorReports: undefined };
  return {
    current,
    queue: room.queue,
    playing: room.playing,
    position: room.position,
    updatedAt: room.updatedAt,
  };
}

const broadcastState = (room) => io.to(room.id).emit('state', publicState(room));
const broadcastUsers = (room) => io.to(room.id).emit('users', [...room.users.values()]);

function pushChat(room, msg) {
  const m = { id: uid(), ts: Date.now(), ...msg };
  room.chat.push(m);
  if (room.chat.length > 100) room.chat.shift();
  io.to(room.id).emit('chat', m);
}

function startNext(room) {
  const wasIdle = !room.current;
  room.current = room.queue.shift() || null;
  log(`[sala ${room.id}] tocando agora: ${room.current ? room.current.title : '(nada)'}`);
  setPlayback(room, Boolean(room.current), 0, wasIdle ? START_DELAY.firstSong : START_DELAY.newSong);
  broadcastState(room);
}

// Limite simples por conexão: no máximo "max" ações a cada "windowMs".
function rateLimiter(max, windowMs) {
  const hits = [];
  return () => {
    const now = Date.now();
    while (hits.length && now - hits[0] > windowMs) hits.shift();
    if (hits.length >= max) return false;
    hits.push(now);
    return true;
  };
}

const MAX_ROOMS = 500;
const MAX_USERS_PER_ROOM = 50;
const MAX_QUEUE = 300;

// Item de fila vindo de um cliente (restauração depois de reiniciar): só aceita campos conhecidos.
function sanitizeItem(it) {
  if (!it || typeof it !== 'object') return null;
  const videoId = String(it.videoId || '');
  if (!/^[\w-]{11}$/.test(videoId) || blocked.has(videoId)) return null;
  return {
    uid: /^[a-f0-9]{12}$/.test(it.uid) ? it.uid : uid(),
    videoId,
    title: clean(it.title, 200) || `Vídeo ${videoId}`,
    author: clean(it.author, 100),
    thumb: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    addedBy: clean(it.addedBy, 24) || 'Alguém',
    duration: Number.isFinite(it.duration) && it.duration > 0 ? it.duration : 0,
  };
}

// Quando o servidor reinicia (ex.: nova versão no Render), a memória zera. O primeiro
// cliente que reconecta manda o que tinha na tela e a sala volta de onde estava.
function restoreRoom(room, data) {
  if (!data || typeof data !== 'object') return false;
  const current = sanitizeItem(data.current);
  const queue = (Array.isArray(data.queue) ? data.queue : []).slice(0, MAX_QUEUE).map(sanitizeItem).filter(Boolean);
  if (!current && !queue.length) return false;
  room.current = current;
  room.queue = queue;
  const pos = Number.isFinite(data.position) ? data.position : 0;
  if (current) setPlayback(room, Boolean(data.playing), pos, START_DELAY.firstSong);
  else startNext(room);
  return true;
}

function pickColor(room) {
  const used = new Set([...room.users.values()].map((u) => u.color));
  return COLORS.find((c) => !used.has(c)) || COLORS[room.users.size % COLORS.length];
}

// ---------------------------------------------------------------------------
// Socket.IO
// ---------------------------------------------------------------------------

io.on('connection', (socket) => {
  let room = null;
  let user = null;

  const reply = (cb, data) => typeof cb === 'function' && cb(data);
  const chatLimit = rateLimiter(5, 5000);
  const addLimit = rateLimiter(8, 10000);
  const inRoom = (fn) => (data = {}, cb) => {
    if (!room || !user) {
      log('[aviso] comando de quem não está em sala', socket.id);
      return reply(cb, { error: 'Você não está em uma sala. Recarregue a página.' });
    }
    return fn(data || {}, cb);
  };

  socket.on('ping-time', (cb) => reply(cb, Date.now()));

  socket.on('join', (data = {}, cb) => {
    const roomId = String(data.roomId || '').toLowerCase();
    if (!/^[a-z0-9-]{3,32}$/.test(roomId)) return reply(cb, { error: 'Código de sala inválido' });
    if (room) leave();

    const existing = rooms.get(roomId);
    if (!existing && rooms.size >= MAX_ROOMS) return reply(cb, { error: 'O servidor está cheio agora. Tente de novo mais tarde.' });
    if (existing && existing.users.size >= MAX_USERS_PER_ROOM) return reply(cb, { error: 'Essa sala está lotada.' });

    room = existing || createRoom(roomId);
    room.emptySince = null;
    if (!room.current && !room.queue.length && data.restore && restoreRoom(room, data.restore)) {
      log(`[sala ${roomId}] restaurada depois de reinício (${room.queue.length + (room.current ? 1 : 0)} músicas)`);
    }
    user = { id: socket.id, name: clean(data.name, 24) || 'Anônimo', color: pickColor(room) };
    room.users.set(socket.id, user);
    socket.join(roomId);

    log(`[sala ${roomId}] ${user.name} entrou (${room.users.size} na sala)`);
    reply(cb, { ok: true, me: user, chat: room.chat, state: publicState(room) });
    broadcastUsers(room);
    pushChat(room, { type: 'system', text: `${user.name} entrou na jam` });
  });

  socket.on('add', inRoom(async ({ input, next }, cb) => {
    const videoId = parseVideoId(input);
    log(`[sala ${room.id}] ${user.name} adicionou: ${String(input).slice(0, 120)} -> ${videoId || 'link inválido'}`);
    if (!videoId) return reply(cb, { error: 'Cole um link válido do YouTube' });
    if (!addLimit()) return reply(cb, { error: 'Calma! Muitas músicas de uma vez, espera uns segundos.' });
    if (room.queue.length >= MAX_QUEUE) return reply(cb, { error: 'A fila está cheia' });
    if (blocked.has(videoId)) {
      return reply(cb, { error: 'Esse vídeo já foi bloqueado antes (o dono não deixa tocar fora do YouTube). Procure outro upload da mesma música.' });
    }

    const r = room;
    const meta = await fetchMeta(videoId);
    if (meta.error) {
      log(`[sala ${r.id}] recusado: ${meta.error}`);
      return reply(cb, { error: meta.error });
    }

    const item = {
      uid: uid(),
      videoId,
      title: meta.title,
      author: meta.author,
      thumb: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
      addedBy: user.name,
      duration: 0,
    };
    if (next) r.queue.unshift(item);
    else r.queue.push(item);
    pushChat(r, { type: 'system', text: `${user.name} adicionou “${item.title}”${next ? ' para tocar a seguir' : ''}` });

    if (!r.current) startNext(r);
    else broadcastState(r);
    reply(cb, { ok: true });
  }));

  socket.on('play', inRoom(() => {
    if (!room.current || room.playing) return;
    setPlayback(room, true, currentPos(room), START_DELAY.resume);
    broadcastState(room);
  }));

  socket.on('pause', inRoom(() => {
    if (!room.current || !room.playing) return;
    setPlayback(room, false, currentPos(room));
    broadcastState(room);
  }));

  socket.on('seek', inRoom(({ time }) => {
    if (!room.current || !Number.isFinite(time)) return;
    let t = Math.max(0, time);
    if (room.current.duration) t = Math.min(t, room.current.duration);
    setPlayback(room, room.playing, t, START_DELAY.seek);
    broadcastState(room);
  }));

  socket.on('skip', inRoom(() => {
    if (!room.current) return;
    pushChat(room, { type: 'system', text: `${user.name} pulou “${room.current.title}”` });
    startNext(room);
  }));

  socket.on('playNow', inRoom(({ uid: itemUid }) => {
    const i = room.queue.findIndex((q) => q.uid === itemUid);
    if (i < 0) return;
    const [item] = room.queue.splice(i, 1);
    room.queue.unshift(item);
    pushChat(room, { type: 'system', text: `${user.name} colocou “${item.title}” para tocar agora` });
    startNext(room);
  }));

  socket.on('moveNext', inRoom(({ uid: itemUid }) => {
    const i = room.queue.findIndex((q) => q.uid === itemUid);
    if (i <= 0) return;
    const [item] = room.queue.splice(i, 1);
    room.queue.unshift(item);
    broadcastState(room);
  }));

  socket.on('remove', inRoom(({ uid: itemUid }) => {
    const before = room.queue.length;
    room.queue = room.queue.filter((q) => q.uid !== itemUid);
    if (room.queue.length !== before) broadcastState(room);
  }));

  socket.on('duration', inRoom(({ uid: itemUid, duration }) => {
    if (room.current && room.current.uid === itemUid && !room.current.duration && Number.isFinite(duration) && duration > 0) {
      room.current.duration = duration;
    }
  }));

  // Vários clientes mandam "ended" para a mesma música: só o primeiro conta,
  // porque depois disso o uid atual já é outro.
  socket.on('ended', inRoom(({ uid: itemUid }) => {
    if (!room.current || room.current.uid !== itemUid) return;
    const d = room.current.duration;
    if (d && currentPos(room) < d - 5) return; // cliente dessincronizado, ignora
    startNext(room);
  }));

  // Um navegador com problema (ex.: Brave com Shields) não deve pular a música para todos:
  // só pula — e bloqueia para sempre — quando todo mundo na sala relatar erro.
  socket.on('playerError', inRoom(({ uid: itemUid, code }) => {
    if (!room.current || room.current.uid !== itemUid) return;
    const cur = room.current;
    cur.errorReports = cur.errorReports || new Set();
    cur.errorReports.add(socket.id);
    const reports = [...cur.errorReports].filter((id) => room.users.has(id)).length;
    log(`[sala ${room.id}] ${user.name}: player deu erro ${code} em "${cur.title}" (${reports}/${room.users.size})`);
    if (reports < room.users.size) return;
    if (code === 100 || code === 101 || code === 150) blockVideo(cur.videoId, cur.title);
    const reason = code === 101 || code === 150
      ? 'foi bloqueado pelo dono para tocar fora do YouTube. Tente outro upload da mesma música (ex.: versão “lyrics” ou de outro canal)'
      : 'não pôde ser reproduzido';
    pushChat(room, { type: 'system', text: `“${room.current.title}” ${reason}. Pulando…` });
    startNext(room);
  }));

  socket.on('chat', inRoom(({ text }) => {
    const t = clean(text, 500);
    if (!t || !chatLimit()) return;
    pushChat(room, { type: 'user', name: user.name, color: user.color, text: t });
  }));

  function leave() {
    if (!room || !user) return;
    const r = room;
    r.users.delete(socket.id);
    socket.leave(r.id);
    broadcastUsers(r);
    pushChat(r, { type: 'system', text: `${user.name} saiu` });
    if (r.users.size === 0) {
      // Sala vazia: congela a música para quem voltar continuar de onde parou.
      if (r.playing) setPlayback(r, false, currentPos(r));
      r.emptySince = Date.now();
    }
    room = null;
    user = null;
  }

  socket.on('disconnect', leave);
});

// Apaga salas que ficaram vazias por mais de 30 minutos.
setInterval(() => {
  const now = Date.now();
  for (const [id, r] of rooms) {
    if (r.emptySince && now - r.emptySince > 30 * 60 * 1000) rooms.delete(id);
  }
}, 60 * 1000);

server.listen(PORT, () => {
  console.log(`🎧 TrueJam rodando em http://localhost:${PORT}`);
  if (!YT_KEY) console.log('   (busca desativada — defina YOUTUBE_API_KEY para pesquisar músicas pelo nome)');
});
