const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');
const QRCode = require('qrcode');

// Lê variáveis do arquivo .env (ex.: YOUTUBE_API_KEY), se existir.
try {
  process.loadEnvFile();
} catch {}

const PORT = process.env.PORT || 3000;
const YT_KEY = process.env.YOUTUBE_API_KEY || '';
const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();
app.set('trust proxy', true); // no Render o app fica atrás de um proxy: assim pegamos https e o domínio certos
const server = http.createServer(app);
const io = new Server(server);
const fs = require('fs');

// ---------------------------------------------------------------------------
// YouTube helpers
// ---------------------------------------------------------------------------

const parseUrl = (s) => {
  try {
    return new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
};
const ytHost = (u) => u.hostname.replace(/^(www|m|music)\./, '');
const YT_HOSTS = new Set(['youtube.com', 'youtube-nocookie.com', 'youtu.be']);

function parseVideoId(input) {
  const s = String(input || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const u = parseUrl(s);
  if (!u) return null;
  const host = ytHost(u);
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

// Link de playlist (youtube.com/playlist?list=...). Um link de vídeo que só "passa" por uma
// playlist (watch?v=...&list=...) continua adicionando só aquele vídeo.
function parsePlaylistId(input) {
  const s = String(input || '').trim();
  const u = parseUrl(s);
  if (!u || !YT_HOSTS.has(ytHost(u))) return null;
  const list = u.searchParams.get('list');
  if (!list || !/^[\w-]{10,64}$/.test(list)) return null;
  if (u.pathname !== '/playlist' && parseVideoId(s)) return null;
  return list;
}

// "PT4M13S" -> 253
function parseIsoDuration(s) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || '');
  if (!m) return 0;
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
}

const metaCache = new Map();

// Vídeos que já deram erro de "não pode tocar fora do YouTube": somem da busca e são recusados.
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

async function ytApi(endpoint, params) {
  const qs = new URLSearchParams({ ...params, key: YT_KEY });
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${endpoint}?${qs}`, { signal: AbortSignal.timeout(8000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error?.message || `YouTube API ${r.status}`);
  return data;
}

// Detalhes de até 50 vídeos por chamada (custa 1 unidade da cota):
// título, canal, duração e se o dono deixa tocar fora do YouTube.
async function fetchVideoDetails(ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const data = await ytApi('videos', { part: 'snippet,contentDetails,status', id: ids.slice(i, i + 50).join(','), maxResults: '50' });
    for (const v of data.items || []) {
      const meta = {
        title: v.snippet?.title || `Vídeo ${v.id}`,
        author: v.snippet?.channelTitle || '',
        duration: parseIsoDuration(v.contentDetails?.duration),
        embeddable: v.status?.embeddable !== false,
        live: v.snippet?.liveBroadcastContent === 'live',
      };
      metaCache.set(v.id, meta);
      out.set(v.id, meta);
    }
  }
  return out;
}

async function fetchMeta(id) {
  if (metaCache.has(id)) return metaCache.get(id);
  if (YT_KEY) {
    try {
      const m = (await fetchVideoDetails([id])).get(id);
      return m || { error: 'Vídeo não encontrado (privado ou removido?)' };
    } catch (e) {
      log('[api] falhou, usando oEmbed:', e.message);
    }
  }
  // Sem chave da API: oEmbed (sem duração).
  try {
    const target = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${target}`, { signal: AbortSignal.timeout(5000) });
    if (r.status === 401 || r.status === 403) return { error: 'Esse vídeo não permite ser tocado fora do YouTube 😕' };
    if (r.status === 400 || r.status === 404) return { error: 'Vídeo não encontrado (privado ou removido?)' };
    if (!r.ok) throw new Error(`oembed ${r.status}`);
    const d = await r.json();
    const meta = { title: d.title || `Vídeo ${id}`, author: d.author_name || '', duration: 0 };
    metaCache.set(id, meta);
    return meta;
  } catch {
    // Sem internet no servidor ou YouTube instável: adiciona assim mesmo.
    return { title: `Vídeo ${id}`, author: '', duration: 0 };
  }
}

// Lê até "limit" vídeos de uma playlist pública (50 por chamada).
async function fetchPlaylist(listId, limit) {
  const p = await ytApi('playlists', { part: 'snippet', id: listId });
  if (!p.items?.length) {
    return { error: 'Playlist não encontrada. Ela precisa ser pública ou não listada.' };
  }
  const ids = [];
  let pageToken;
  do {
    const data = await ytApi('playlistItems', { part: 'contentDetails', playlistId: listId, maxResults: '50', ...(pageToken && { pageToken }) });
    for (const it of data.items || []) if (it.contentDetails?.videoId) ids.push(it.contentDetails.videoId);
    pageToken = data.nextPageToken;
  } while (pageToken && ids.length < limit);
  return { title: p.items[0].snippet?.title || 'sem nome', ids: ids.slice(0, limit) };
}

const decodeEntities = (s) =>
  String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

// ---------------------------------------------------------------------------
// Páginas (com prévia do link para WhatsApp/Discord) e API
// ---------------------------------------------------------------------------

const INDEX_HTML = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
const escAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Monta as meta tags Open Graph. No link de uma sala, a prévia mostra o que está tocando.
function renderIndex(req, roomId) {
  const origin = `${req.protocol}://${req.get('host')}`;
  const room = roomId ? rooms.get(roomId) : null;
  const cur = room?.current;
  let title = 'TrueJam: ouça YouTube junto com seus amigos';
  let desc = 'Crie uma sala, mande o link e ouçam a mesma música no mesmo segundo. Fila compartilhada, chat e reações.';
  let image = `${origin}/og.png`;
  if (roomId) {
    title = `🎧 Bora ouvir junto? Jam ${roomId} no TrueJam`;
    const n = room ? room.users.size : 0;
    desc = cur
      ? `Tocando agora: ${cur.title}${n ? ` · ${n} ${n === 1 ? 'pessoa ouvindo' : 'pessoas ouvindo'}` : ''}`
      : 'Entre na jam e ouça YouTube sincronizado com a galera.';
    if (cur) image = `https://i.ytimg.com/vi/${cur.videoId}/hqdefault.jpg`;
  }
  const url = origin + (roomId ? `/room/${roomId}` : '/');
  const tags = [
    `<meta name="description" content="${escAttr(desc)}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="TrueJam">',
    `<meta property="og:title" content="${escAttr(title)}">`,
    `<meta property="og:description" content="${escAttr(desc)}">`,
    `<meta property="og:url" content="${escAttr(url)}">`,
    `<meta property="og:image" content="${escAttr(image)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="theme-color" content="#0f0808">',
  ].join('\n  ');
  return INDEX_HTML.replace('<!--OG-->', tags);
}

app.get('/', (req, res) => res.type('html').send(renderIndex(req)));
app.get('/room/:id', (req, res) => res.type('html').send(renderIndex(req, String(req.params.id).toLowerCase())));
app.use('/ouricos', express.static(path.join(PUBLIC_DIR, 'ouricos'), { maxAge: '7d', index: false }));
app.use(express.static(PUBLIC_DIR, { index: false }));
app.get('/api/config', (_req, res) => res.json({ search: Boolean(YT_KEY) }));

// 🌐 Salas abertas: só as que quem tem a coroa marcou como públicas e que têm gente agora.
// Não mostra nomes de ninguém: só o que está tocando e quantas pessoas tem.
app.get('/api/rooms', (_req, res) => {
  const list = [...rooms.values()]
    .filter((r) => r.public && r.users.size > 0)
    .map((r) => ({
      id: r.id,
      people: r.users.size,
      locked: Boolean(r.password),
      playing: Boolean(r.current && r.playing),
      now: r.current ? (r.game ? '🎮 Rolando um Adivinha a Música' : r.current.title) : '',
      thumb: r.current && !r.game ? r.current.thumb : '',
    }))
    .sort((a, b) => b.people - a.people || Number(b.playing) - Number(a.playing))
    .slice(0, 30);
  res.set('Cache-Control', 'no-store').json({ rooms: list });
});

app.get('/api/avatar/:file', (req, res) => {
  const img = avatarImgs.get(String(req.params.file).split('.')[0]);
  if (!img) return res.status(404).end();
  res.set({ 'Content-Type': img.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }).send(img.buf);
});

// QR code com o link da sala (modo telão). Gerado aqui mesmo: o link não vai pra nenhum site de fora.
app.get('/api/qr', async (req, res) => {
  const id = String(req.query.room || '').toLowerCase();
  if (!/^[a-z0-9-]{3,32}$/.test(id)) return res.status(400).end();
  const svg = await QRCode.toString(`${req.protocol}://${req.get('host')}/room/${id}`, {
    type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0f0808', light: '#f7f0f0' },
  });
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(svg);
});

app.get('/api/search', async (req, res) => {
  if (!YT_KEY) return res.status(501).json({ error: 'Busca desativada (sem YOUTUBE_API_KEY)' });
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (!q) return res.json({ items: [] });
  try {
    const data = await ytApi('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '20', q });
    const found = (data.items || []).filter((it) => it.id?.videoId && !blocked.has(it.id.videoId));
    // Mais 1 unidade de cota para saber a duração e confirmar que dá para tocar aqui.
    const details = await fetchVideoDetails(found.map((it) => it.id.videoId)).catch(() => new Map());
    res.json({
      items: found
        .filter((it) => details.get(it.id.videoId)?.embeddable !== false)
        .slice(0, 10)
        .map((it) => ({
          videoId: it.id.videoId,
          title: decodeEntities(it.snippet.title),
          author: decodeEntities(it.snippet.channelTitle),
          thumb: `https://i.ytimg.com/vi/${it.id.videoId}/mqdefault.jpg`,
          duration: details.get(it.id.videoId)?.duration || 0,
        })),
    });
  } catch (e) {
    log('[busca] erro:', e.message);
    res.status(502).json({ error: 'Falha na busca' });
  }
});

// ---------------------------------------------------------------------------
// Letras (lrclib.net: grátis, sem chave). O título do YouTube vem bagunçado
// ("Artista - Música (Official Video) [4K]"), então limpamos e tentamos algumas buscas.
// ---------------------------------------------------------------------------
const lyricsCache = new Map(); // videoId -> resultado

function cleanSongTitle(title, author) {
  const noise = /\b(official|oficial|music|musical|video|vídeo|videoclipe|clipe|clip|lyrics?|letra|legendad[oa]|audio|áudio|visualizer|hq|hd|4k|remaster(ed)?|mv|m\/v)\b/gi;
  let t = String(title || '')
    .replace(/[([{【][^)\]}】]*[)\]}】]/g, ' ') // (Official Video) [4K] ...
    .replace(/\s(ft|feat)\.?\s.*$/i, ' ')
    .replace(/\s+(\||\/\/?)\s*.*$/, ' '); // "Música | Ao vivo", "Música // Legendado" (sem quebrar "AC/DC")
  const artistFromChannel = String(author || '').replace(/vevo$/i, '').replace(/\s*-\s*topic$/i, '').replace(/\bofficial\b/gi, '').trim();
  const parts = t.split(/\s+[-–—]\s+/).map((p) => p.replace(noise, ' ').replace(/["“”]/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (parts.length >= 2) return { artist: parts[0], track: parts[1], swapped: { artist: parts[1], track: parts[0] } };
  return { artist: artistFromChannel, track: (parts[0] || '').trim() };
}

async function lrclib(params) {
  const r = await fetch(`https://lrclib.net/api/search?${new URLSearchParams(params)}`, {
    headers: { 'User-Agent': 'TrueJam/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`lrclib ${r.status}`);
  return r.json();
}

// Prefere letra sincronizada e com duração parecida com a do vídeo.
function pickLyrics(list, duration) {
  let best = null;
  let bestScore = -Infinity;
  for (const x of list || []) {
    if (x.instrumental || (!x.syncedLyrics && !x.plainLyrics)) continue;
    let score = x.syncedLyrics ? 3 : 0;
    if (duration && x.duration) {
      const diff = Math.abs(x.duration - duration);
      score += diff <= 4 ? 4 : diff <= 12 ? 2 : diff <= 30 ? 0 : -4;
    }
    if (score > bestScore) { best = x; bestScore = score; }
  }
  return best;
}

async function findLyrics(videoId, title, author, duration) {
  const { artist, track, swapped } = cleanSongTitle(title, author);
  if (!track) return null;
  const tries = [
    artist && { track_name: track, artist_name: artist },
    swapped && { track_name: swapped.track, artist_name: swapped.artist },
    { q: `${artist} ${track}`.trim() },
    // Último recurso: só o nome da música, mas aí a duração tem que bater (senão pega a de outro artista).
    duration && { q: track, strict: true },
  ].filter(Boolean);
  for (const { strict, ...p } of tries) {
    const hit = pickLyrics(await lrclib(p), duration);
    if (hit && strict && Math.abs((hit.duration || 0) - duration) > 4) continue;
    if (hit) {
      return {
        track: hit.trackName,
        artist: hit.artistName,
        synced: hit.syncedLyrics || null,
        plain: hit.syncedLyrics ? null : hit.plainLyrics,
      };
    }
  }
  return null;
}

const lyricsLimit = new Map(); // ip -> rate limiter
app.get('/api/lyrics', async (req, res) => {
  const videoId = String(req.query.videoId || '');
  if (!/^[\w-]{11}$/.test(videoId)) return res.status(400).json({ error: 'videoId inválido' });
  if (lyricsCache.has(videoId)) return res.json(lyricsCache.get(videoId));
  if (!lyricsLimit.has(req.ip)) lyricsLimit.set(req.ip, rateLimiter(20, 60 * 1000));
  if (!lyricsLimit.get(req.ip)()) return res.status(429).json({ error: 'Muitas buscas de letra, espera um pouco' });
  // Usa o que o servidor já sabe do vídeo (o cliente só manda o id).
  const meta = metaCache.get(videoId) || findItem(videoId);
  if (!meta) return res.json({ found: false });
  try {
    const found = await findLyrics(videoId, meta.title, meta.author, meta.duration);
    const out = found ? { found: true, ...found } : { found: false };
    if (lyricsCache.size > 2000) lyricsCache.delete(lyricsCache.keys().next().value);
    lyricsCache.set(videoId, out);
    res.json(out);
  } catch (e) {
    log('[letra] erro:', e.message);
    res.status(502).json({ error: 'Não consegui buscar a letra agora' });
  }
});

// Procura o vídeo nas salas (para quando o servidor reiniciou e o metaCache está vazio).
function findItem(videoId) {
  for (const r of rooms.values()) {
    for (const it of [r.current, ...r.queue, ...r.history]) if (it && it.videoId === videoId) return it;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

const COLORS = ['#cef375', '#ffa805', '#fed1bf', '#2f9f83', '#a59200', '#da71c4', '#75c8ec', '#8c97fe', '#a2faf8', '#a1c386'];
const OLD_COLORS = ['#b9cb63', '#ff8f45', '#e9d8a6', '#7fb8a4', '#f2c94c', '#e0785a', '#a3b8e0', '#d6a2c9', '#9fd3c7', '#f4a261']; // paleta antiga (aba aberta desde antes)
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
    history: [], // últimas músicas tocadas (mais recente primeiro)
    skipVotes: new Set(), // ids de quem votou para pular a música atual
    removed: new Map(), // uid -> { item, index, at }: para o "Desfazer"
    fair: false, // fila justa: intercala as músicas de cada pessoa
    radio: false, // rádio: quando a fila acaba, adiciona músicas parecidas
    radioBusy: false,
    radioFailAt: 0,
    timeouts: new Map(), // chave do aparelho -> até quando está de timeout (ms)
    kick: null, // votação de timeout em andamento (uma por vez)
    kickCooldown: new Map(),
    game: null, // jogo "adivinha a música" (ver startGame)
    reactBy: new Map(), // id da mensagem -> emoji -> (chave do aparelho -> nome) // chave -> até quando não dá pra abrir outra votação contra a pessoa
    emptySince: null,
    // 👑 coroa (dono da sala): chave do aparelho de quem manda. null = ninguém (logo depois de reiniciar)
    owner: null,
    ownerName: '',
    ownerAwaySince: 0,
    password: null, // { salt, hash }
    locks: { player: false, skip: false, queue: false },
    public: false,
    stats: { since: Date.now(), songs: new Map(), people: new Map(), emojis: new Map(), songSec: 0, songReacts: 0, at: Date.now() },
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
  countTime(room);
  room.playing = playing;
  room.position = Math.max(0, position);
  room.updatedAt = Date.now() + (playing ? delayMs : 0);
}

// ---------------------------------------------------------------------------
// Timeout por votação: quem leva timeout continua ouvindo, mas não mexe em nada
// (fila, controles, chat, reações). Vale pelo aparelho, então sair e entrar não adianta.
// ---------------------------------------------------------------------------
const TIMEOUT_MS = 5 * 60 * 1000;
const KICK_VOTE_MS = 60 * 1000;
const KICK_COOLDOWN_MS = 2 * 60 * 1000;
const timeoutUntil = (room, u) => {
  const t = room.timeouts.get(u.key) || 0;
  return t > Date.now() ? t : 0;
};
const isTimedOut = (room, u) => timeoutUntil(room, u) > 0;
const activeUsers = (room) => [...room.users.values()].filter((u) => !isTimedOut(room, u));
const publicUser = (room, u) => ({ ...u, key: undefined, joinedAt: undefined, timeoutUntil: timeoutUntil(room, u), owner: Boolean(room.owner) && u.key === room.owner });

// ---------------------------------------------------------------------------
// 👑 Coroa: quem criou a sala pode pôr senha, travar o player/os pulos/a fila e passar a coroa.
// Se quem tem a coroa some por CROWN_AWAY_MS, ela passa pra quem está há mais tempo na sala.
// Enquanto quem tem a coroa está fora (ou de timeout), as travas não valem.
// ---------------------------------------------------------------------------
const CROWN_AWAY_MS = 10 * 60 * 1000;
const LOCK_WHAT = { player: 'dar play, pausar ou avançar a música', skip: 'pular música', queue: 'mexer na fila e nos modos' };
const ownerHere = (room) => (room.owner ? [...room.users.values()].find((u) => u.key === room.owner) || null : null);
const ownerActive = (room) => {
  const o = ownerHere(room);
  return Boolean(o && !isTimedOut(room, o));
};
const cleanPw = (p) => (typeof p === 'string' ? p.trim().slice(0, 64) : '');
// "Passe" de quem já está na sala: assinado pelo servidor, preso ao aparelho e à senha atual.
// Sobrevive a reinícios (o segredo vem do ambiente), então ninguém fica trancado fora depois de um deploy;
// trocar a senha invalida todos os passes.
const TOKEN_SECRET = crypto.createHash('sha256')
  .update('truejam-passe|' + (process.env.TOKEN_SECRET || YT_KEY || crypto.randomBytes(16).toString('hex'))).digest();
const pwTag = (pw) => crypto.createHmac('sha256', TOKEN_SECRET).update('senha|' + pw).digest('hex');
const hashPw = (pw, salt = crypto.randomBytes(16)) => ({ salt, hash: crypto.scryptSync(pw, salt, 32), tag: pwTag(pw) });
const roomToken = (room, key) => (room.password
  ? crypto.createHmac('sha256', TOKEN_SECRET).update(`${room.id}|${key}|${room.password.tag}`).digest('hex').slice(0, 40)
  : '');
function checkToken(room, key, token) {
  const want = roomToken(room, key);
  return Boolean(want) && typeof token === 'string' && token.length === want.length &&
    crypto.timingSafeEqual(Buffer.from(token), Buffer.from(want));
}
function checkPw(room, pw) {
  if (!room.password) return true;
  const p = cleanPw(pw);
  return Boolean(p) && crypto.timingSafeEqual(crypto.scryptSync(p, room.password.salt, 32), room.password.hash);
}
function setOwner(room, u) {
  room.owner = u ? u.key : null;
  room.ownerName = u ? u.name : '';
  room.ownerAwaySince = u ? 0 : Date.now();
}
const settingsInfo = (room) => ({
  owner: room.ownerName,
  ownerHere: Boolean(ownerHere(room)),
  locks: room.locks,
  public: room.public,
  hasPassword: Boolean(room.password),
});
// Maioria de quem pode votar (todo mundo menos o alvo e quem já está de timeout).
const kickVoters = (room, k) => activeUsers(room).filter((u) => u.key !== k.targetKey);
const kickNeeded = (room, k) => Math.floor(kickVoters(room, k).length / 2) + 1;
function kickInfo(room) {
  const k = room.kick;
  if (!k) return null;
  const voters = [...k.votes].filter((id) => room.users.has(id));
  return { target: k.target, targetName: k.targetName, targetAvatar: k.targetAvatar, votes: voters.length, needed: kickNeeded(room, k), voters, endsAt: k.endsAt };
}

function endKick(room) {
  if (room.kick) clearTimeout(room.kick.timer);
  room.kick = null;
}

// Conta os votos (chamado a cada voto e quando alguém sai da sala).
function checkKick(room) {
  const info = kickInfo(room);
  if (!info || info.votes < info.needed) return false;
  const k = room.kick;
  endKick(room);
  const until = Date.now() + TIMEOUT_MS;
  room.timeouts.set(k.targetKey, until);
  for (const u of room.users.values()) if (u.key === k.targetKey) room.skipVotes.delete(u.id);
  pushChat(room, { type: 'system', text: `⏳ ${k.targetName} levou timeout de 5 min por votação (${info.votes}/${info.needed}). Dá pra ouvir, mas não dá pra mexer em nada.` });
  log(`[sala ${room.id}] timeout em ${k.targetName} (${info.votes}/${info.needed})`);
  setTimeout(() => {
    if (room.timeouts.get(k.targetKey) !== until) return;
    room.timeouts.delete(k.targetKey);
    if (rooms.get(room.id) !== room) return;
    pushChat(room, { type: 'system', text: `${k.targetName} saiu do timeout` });
    broadcastUsers(room);
    broadcastState(room);
  }, TIMEOUT_MS + 50);
  broadcastUsers(room);
  return true;
}

// ---------------------------------------------------------------------------
// Jogo "Adivinha a música": cada rodada é a próxima música da fila, tocando a partir
// de ~30% (pula a introdução) com o vídeo e o nome escondidos. Quem escrever o nome
// certo no chat primeiro ganha 3/2/1 pontos (quanto mais rápido, mais pontos).
// ---------------------------------------------------------------------------
const GAME_ROUND_MS = 30 * 1000;
const GAME_REVEAL_MS = 6 * 1000;
const GAME_MAX_ROUNDS = 10;

const normGuess = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/&/g, ' e ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
// Resposta aceita: o nome da música. Título "X - Y" quase sempre é "Artista - Música";
// só inverte se o canal for claramente o do lado direito (ex.: "Música - Artista" no canal do artista).
function gameAnswers(item) {
  const c = cleanSongTitle(item.title, item.author);
  let track = c.track;
  if (c.swapped) {
    const flat = (x) => normGuess(x).replace(/ /g, '');
    const ch = flat(String(item.author || '').replace(/vevo$/i, '').replace(/\s*-\s*topic$/i, ''));
    const right = flat(c.track);
    const left = flat(c.artist);
    const matches = (x) => ch && x && (ch.includes(x) || x.includes(ch));
    if (matches(right) && !matches(left)) track = c.swapped.track;
  }
  return [normGuess(track)].filter((x) => x.length >= 2);
}
function checkGuess(text, answers) {
  const g = normGuess(text);
  if (!g) return 'miss';
  let close = false;
  for (const t of answers) {
    if (g === t || ` ${g} `.includes(` ${t} `)) return 'hit';
    const d = lev(g, t);
    if (d <= Math.max(1, Math.floor(t.length * 0.2))) return 'hit';
    if (d <= Math.ceil(t.length * 0.4) || (g.length >= 4 && t.includes(g) && g.length >= t.length * 0.4)) close = true;
  }
  return close ? 'close' : 'miss';
}

function gameInfo(room) {
  const g = room.game;
  if (!g) return null;
  return {
    round: g.round, total: g.total, phase: g.phase, endsAt: g.endsAt,
    scores: [...g.scores.values()].sort((a, b) => b.pts - a.pts),
    reveal: g.phase === 'reveal' ? { title: g.title, winner: g.winner, pts: g.winnerPts } : null,
  };
}

function startGame(room, by) {
  const total = room.radio ? GAME_MAX_ROUNDS : Math.min(GAME_MAX_ROUNDS, room.queue.length);
  room.game = { round: 0, total, phase: 'play', endsAt: 0, scores: new Map(), answers: [], title: '', winner: null, winnerPts: 0, timer: null };
  pushChat(room, { type: 'system', text: `🎮 ${by} começou o Adivinha a Música! ${total} rodadas de 30s. Escreve o nome da música no chat: quem acertar primeiro ganha ponto (mais rápido = mais pontos).` });
  log(`[sala ${room.id}] ${by} começou o jogo (${total} rodadas)`);
  gameNextRound(room);
}

function gameNextRound(room) {
  const g = room.game;
  if (!g) return;
  clearTimeout(g.timer);
  if (g.round >= g.total || !room.queue.length) return endGame(room);
  g.round++;
  startNext(room);
  const cur = room.current;
  if (!cur) return endGame(room);
  const off = cur.duration > 90 ? Math.floor(cur.duration * 0.3) : 0;
  setPlayback(room, true, off, START_DELAY.newSong);
  g.phase = 'play';
  g.answers = gameAnswers(cur);
  g.title = cur.title;
  g.winner = null;
  g.winnerPts = 0;
  g.roundStart = Date.now() + START_DELAY.newSong;
  g.endsAt = g.roundStart + GAME_ROUND_MS;
  g.timer = setTimeout(() => gameReveal(room, null), g.endsAt - Date.now());
  broadcastState(room);
}

function gameReveal(room, winner) {
  const g = room.game;
  if (!g || g.phase !== 'play') return;
  clearTimeout(g.timer);
  g.phase = 'reveal';
  if (winner) {
    const elapsed = Date.now() - g.roundStart;
    const pts = elapsed < 10000 ? 3 : elapsed < 20000 ? 2 : 1;
    const sc = g.scores.get(winner.key) || { name: winner.name, avatar: winner.avatar, pts: 0 };
    Object.assign(sc, { name: winner.name, avatar: winner.avatar, pts: sc.pts + pts });
    g.scores.set(winner.key, sc);
    g.winner = winner.name;
    g.winnerPts = pts;
    pushChat(room, { type: 'system', text: `🎉 ${winner.name} acertou em ${Math.max(1, Math.round(elapsed / 1000))}s (+${pts})! Era “${g.title}”` });
  } else {
    pushChat(room, { type: 'system', text: `⏰ Ninguém acertou! Era “${g.title}”` });
  }
  g.endsAt = Date.now() + GAME_REVEAL_MS;
  g.timer = setTimeout(() => gameNextRound(room), GAME_REVEAL_MS);
  broadcastState(room);
}

function endGame(room, why) {
  const g = room.game;
  if (!g) return;
  clearTimeout(g.timer);
  room.game = null;
  const top = [...g.scores.values()].sort((a, b) => b.pts - a.pts);
  const medals = ['🥇', '🥈', '🥉'];
  const board = top.length
    ? top.map((x) => { const rank = top.findIndex((y) => y.pts === x.pts); return `${medals[rank] || `${rank + 1}º`} ${x.name} ${x.pts}`; }).join(' · ')
    : 'ninguém pontuou 😅';
  pushChat(room, { type: 'system', text: `🏆 Fim de jogo${why ? ` (${why})` : ''}! ${board}` });
  log(`[sala ${room.id}] fim de jogo: ${board}`);
  broadcastState(room);
}

// Para pular é preciso metade da sala (com 1 ou 2 pessoas, 1 voto basta). Quem está de timeout não conta.
const neededVotes = (room) => Math.max(1, Math.ceil(activeUsers(room).length / 2));
function skipInfo(room) {
  const voters = [...room.skipVotes].filter((id) => room.users.has(id));
  return { votes: voters.length, needed: neededVotes(room), voters };
}

function publicState(room) {
  const current = room.current && { ...room.current, errorReports: undefined };
  return {
    current,
    queue: room.queue,
    history: room.history,
    skip: skipInfo(room),
    fair: room.fair,
    radio: room.radio,
    kick: kickInfo(room),
    game: gameInfo(room),
    settings: settingsInfo(room),
    playing: room.playing,
    position: room.position,
    updatedAt: room.updatedAt,
  };
}

const broadcastState = (room) => io.to(room.id).emit('state', publicState(room));
const broadcastUsers = (room) => io.to(room.id).emit('users', [...room.users.values()].map((u) => publicUser(room, u)));

function pushChat(room, msg) {
  const m = { id: uid(), ts: Date.now(), ...msg };
  room.chat.push(m);
  if (room.chat.length > 100) {
    const old = room.chat.shift();
    room.reactBy.delete(old.id);
    if (old.img) dropChatImg(old.img.split('/').pop().split('.')[0]);
  }
  io.to(room.id).emit('chat', m);
}

// ---------------------------------------------------------------------------
// 📊 Retrospectiva: soma o tempo que cada música tocou de verdade (pausas e pulos descontados)
// ---------------------------------------------------------------------------
const RECAP_MIN_SEC = 20; // menos que isso conta como pulada
function countTime(room) {
  const st = room.stats;
  const now = Date.now();
  if (room.playing && room.current) st.songSec += Math.max(0, now - Math.max(room.updatedAt, st.at)) / 1000;
  st.at = now;
}
function closeSong(room) {
  const st = room.stats;
  countTime(room);
  const it = room.current;
  if (it && st.songSec >= RECAP_MIN_SEC && (st.songs.has(it.videoId) || st.songs.size < 1000)) {
    const e = st.songs.get(it.videoId) || { title: it.title, author: it.author, thumb: it.thumb, by: it.addedBy, plays: 0, sec: 0, reacts: 0 };
    e.plays++;
    e.sec += st.songSec;
    e.reacts += st.songReacts;
    st.songs.set(it.videoId, e);
  }
  st.songSec = 0;
  st.songReacts = 0;
}
function person(room, u) {
  const ps = room.stats.people;
  let p = ps.get(u.key);
  if (!p) {
    p = { added: 0, reacts: 0, msgs: 0 };
    if (ps.size < 200) ps.set(u.key, p);
  }
  return Object.assign(p, { name: u.name, color: u.color, avatar: u.avatar, avatarImg: u.avatarImg });
}
function recap(room) {
  countTime(room);
  const st = room.stats;
  const songs = [...st.songs.values()];
  const artists = new Map();
  for (const e of songs) {
    const a = radioQuery(e);
    if (a) artists.set(a, (artists.get(a) || 0) + e.sec);
  }
  const loved = songs.filter((e) => e.reacts > 0).sort((a, b) => b.reacts - a.reacts)[0];
  return {
    since: st.since,
    sec: Math.round(songs.reduce((a, e) => a + e.sec, 0)),
    songs: songs.reduce((a, e) => a + e.plays, 0),
    reacts: [...st.emojis.values()].reduce((a, n) => a + n, 0),
    emojis: [...st.emojis].sort((a, b) => b[1] - a[1]).slice(0, 3),
    artists: [...artists].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, sec]) => ({ name, sec: Math.round(sec) })),
    loved: loved ? { title: loved.title, thumb: loved.thumb, by: loved.by, reacts: loved.reacts } : null,
    people: [...st.people.values()].filter((p) => p.added || p.reacts || p.msgs)
      .sort((a, b) => b.added - a.added || b.reacts - a.reacts || b.msgs - a.msgs).slice(0, 5),
  };
}

function startNext(room) {
  closeSong(room);
  const wasIdle = !room.current;
  if (room.current) {
    const { errorReports, ...played } = room.current;
    room.history.unshift({ ...played, playedAt: Date.now() });
    if (room.history.length > 30) room.history.length = 30;
  }
  room.skipVotes.clear();
  room.current = room.queue.shift() || null;
  log(`[sala ${room.id}] tocando agora: ${room.current ? room.current.title : '(nada)'}`);
  if (room.current?.dedicatedTo && !room.game) {
    pushChat(room, { type: 'system', text: `🎁 Tocando agora “${room.current.title}”, de ${room.current.addedBy} para ${room.current.dedicatedTo}` });
  }
  setPlayback(room, Boolean(room.current), 0, wasIdle ? START_DELAY.firstSong : START_DELAY.newSong);
  broadcastState(room);
  if (!room.queue.length) radioFill(room); // já busca as próximas enquanto a última toca
}

// ---------------------------------------------------------------------------
// Fila justa: cada pessoa tem "rodadas" (1ª música da Ana, 1ª do Beto, 2ª da Ana…).
// Quem está com a música tocando agora já gastou a rodada 0.
// ---------------------------------------------------------------------------
function fairRounds(room) {
  const curBy = room.current?.addedBy;
  const seen = new Map();
  return (by) => {
    const n = seen.has(by) ? seen.get(by) : by === curBy ? 1 : 0;
    seen.set(by, n + 1);
    return n;
  };
}

function fairInsert(room, item) {
  const myRound = room.queue.filter((q) => q.addedBy === item.addedBy).length + (room.current?.addedBy === item.addedBy ? 1 : 0);
  const roundOf = fairRounds(room);
  let pos = room.queue.length;
  for (let i = 0; i < room.queue.length; i++) {
    if (roundOf(room.queue[i].addedBy) > myRound) { pos = i; break; }
  }
  room.queue.splice(pos, 0, item);
}

function fairSort(room) {
  const roundOf = fairRounds(room);
  room.queue = room.queue
    .map((it, i) => ({ it, i, r: roundOf(it.addedBy) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.it);
}

// Adiciona respeitando o modo da sala ("next" = tocar a seguir sempre fura a fila).
// As do rádio são "tapa-buraco": o que a galera adiciona entra na frente delas.
function enqueue(room, items, next) {
  if (next) return room.queue.unshift(...items);
  const isRadio = (q) => q.addedBy === RADIO_NAME;
  const radioItems = items.some(isRadio) ? [] : room.queue.filter(isRadio);
  if (radioItems.length) room.queue = room.queue.filter((q) => !isRadio(q));
  if (room.fair) for (const it of items) fairInsert(room, it);
  else room.queue.push(...items);
  room.queue.push(...radioItems);
}

// ---------------------------------------------------------------------------
// Rádio: quando a fila acaba, busca músicas do mesmo artista de algo que a galera
// colocou (não de músicas que o próprio rádio escolheu, para não ficar preso num artista).
// Cada busca custa ~101 unidades da cota, então o resultado fica guardado por 6h.
// ---------------------------------------------------------------------------
const RADIO_NAME = '📻 Rádio';
const RADIO_BATCH = 5;
const radioCache = new Map(); // termo -> { at, ids }

function radioQuery(it) {
  const title = String(it.title || '');
  const m = title.match(/^(.+?)\s+[-–—|]\s+/);
  let q = m ? m[1] : String(it.author || '');
  q = q.replace(/vevo$/i, '').replace(/\s*-\s*topic$/i, '').replace(/[([].*$/, '').replace(/\b(official|oficial)\b.*$/i, '').trim();
  return q || title.replace(/[([].*$/, '').trim();
}

async function radioCandidates(q) {
  const hit = radioCache.get(q);
  if (hit && Date.now() - hit.at < 6 * 3600 * 1000) return hit.ids;
  const data = await ytApi('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', videoCategoryId: '10', maxResults: '25', q });
  const ids = (data.items || []).map((it) => it.id?.videoId).filter(Boolean);
  const details = await fetchVideoDetails(ids);
  // Só músicas "normais": nada de ao vivo, vinheta curta ou compilação de 1h.
  const ok = ids.filter((id) => {
    const d = details.get(id);
    return d && d.embeddable && !d.live && d.duration >= 60 && d.duration <= 600;
  });
  radioCache.set(q, { at: Date.now(), ids: ok });
  return ok;
}

// "Rick Astley - Never Gonna Give You Up (Official Video) [4K]" e "Never Gonna Give You Up | Glastonbury"
// viram a mesma chave: o rádio não repete a mesma música em outro upload.
function songKey(title, artist) {
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let t = norm(title).replace(/[([{][^)\]}]*[)\]}]/g, ' ');
  const a = norm(artist).replace(/[^a-z0-9]+/g, ' ').trim();
  t = t.split(/\s+[-–—|]\s+|\s*\/\/+\s*/).map((p) => p.replace(/[^a-z0-9]+/g, ' ').trim()).filter((p) => p && p !== a)[0] || t;
  t = t.replace(/\b(official|oficial|music|video|clipe|lyrics?|letra|audio|hq|hd|4k|remaster(ed)?|live|ao vivo)\b/g, ' ');
  return t.replace(/[^a-z0-9]+/g, ' ').trim();
}

const plainTitle = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const NOT_A_SONG = /\b(traducao|legendad[oa]|karaoke|reac(t|ao|tion)|tutorial|aula)\b/;
// Já tem essa música? Mesma chave, ou o título traz o nome de uma música já vista
// ("Never Gonna Give You Up (Live) Tradução", "Foo Fighters With Rick Astley - Never Gonna Give You Up").
function isRepeat(title, key, seen) {
  if (!key || seen.has(key)) return true;
  const t = ` ${plainTitle(title)} `;
  if (NOT_A_SONG.test(t)) return true;
  for (const k of seen) if (k.length >= 8 && t.includes(` ${k} `)) return true;
  return false;
}

const shuffled = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

async function radioFill(room) {
  if (!room.radio || !YT_KEY || room.radioBusy || room.queue.length || !room.users.size) return;
  if (Date.now() - room.radioFailAt < 60 * 1000) return;
  const pool = [room.current, ...room.history].filter(Boolean).slice(0, 15);
  const human = pool.filter((it) => it.addedBy !== RADIO_NAME);
  const seeds = shuffled((human.length ? human : pool).slice(0, 5));
  if (!seeds.length) return;
  room.radioBusy = true;
  try {
    const known = [room.current, ...room.history, ...room.queue].filter(Boolean);
    const recent = new Set(known.map((it) => it.videoId));
    for (const seed of seeds.slice(0, 2)) {
      const q = radioQuery(seed);
      const seenSongs = new Set(known.map((it) => songKey(it.title, q)));
      const pick = [];
      for (const id of shuffled(await radioCandidates(q))) {
        if (recent.has(id) || blocked.has(id) || !metaCache.has(id)) continue;
        const key = songKey(metaCache.get(id).title, q);
        if (isRepeat(metaCache.get(id).title, key, seenSongs)) continue; // mesma música, outro upload
        seenSongs.add(key);
        pick.push(id);
        if (pick.length >= RADIO_BATCH) break;
      }
      if (!pick.length) continue;
      if (!room.radio || room.queue.length) return; // desligaram o rádio ou alguém adicionou nesse meio tempo
      room.queue.push(...pick.map((id) => makeItem(id, metaCache.get(id), RADIO_NAME)));
      log(`[sala ${room.id}] rádio: +${pick.length} (busca "${q}")`);
      pushChat(room, { type: 'system', text: room.game ? `📻 Rádio: mais ${pick.length} músicas pro jogo` : `📻 Rádio: ${pick.length} músicas parecidas com “${seed.title}”` });
      if (!room.current) startNext(room);
      else broadcastState(room);
      return;
    }
    room.radioFailAt = Date.now();
  } catch (e) {
    log('[rádio] erro:', e.message);
    room.radioFailAt = Date.now();
  } finally {
    room.radioBusy = false;
  }
}

// ✨ "Tocar parecidas": mesma busca do rádio, mas sob demanda, a partir de uma música escolhida.
const SIMILAR_BATCH = 5;
async function pickSimilar(room, seed) {
  const q = radioQuery(seed);
  const known = [room.current, ...room.history, ...room.queue].filter(Boolean);
  const recent = new Set([...known.map((it) => it.videoId), seed.videoId]);
  const seenSongs = new Set([...known.map((it) => songKey(it.title, q)), songKey(seed.title, q)]);
  const max = Math.min(SIMILAR_BATCH, MAX_QUEUE - room.queue.length);
  const pick = [];
  for (const id of shuffled(await radioCandidates(q))) {
    if (pick.length >= max) break;
    if (recent.has(id) || blocked.has(id) || !metaCache.has(id)) continue;
    const key = songKey(metaCache.get(id).title, q);
    if (isRepeat(metaCache.get(id).title, key, seenSongs)) continue;
    seenSongs.add(key);
    pick.push(id);
  }
  return pick;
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
const UNDO_MS = 60 * 1000; // por quanto tempo dá para desfazer uma remoção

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
    addedAvatar: cleanAvatar(it.addedAvatar),
    ...(clean(it.dedicatedTo, 24) && { dedicatedTo: clean(it.dedicatedTo, 24) }),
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
  room.history = (Array.isArray(data.history) ? data.history : []).slice(0, 30).map((h) => {
    const it = sanitizeItem(h);
    return it && { ...it, playedAt: Number.isFinite(h.playedAt) ? h.playedAt : Date.now() };
  }).filter(Boolean);
  room.fair = Boolean(data.fair);
  room.radio = Boolean(data.radio && YT_KEY);
  const pos = Number.isFinite(data.position) ? data.position : 0;
  if (current) setPlayback(room, Boolean(data.playing), pos, START_DELAY.firstSong);
  else startNext(room);
  return true;
}

function makeItem(videoId, meta, addedBy, addedAvatar = '') {
  return {
    uid: uid(),
    videoId,
    title: meta.title,
    author: meta.author,
    thumb: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    addedBy,
    addedAvatar,
    duration: meta.duration || 0,
  };
}

async function importPlaylist(room, user, listId, next) {
  if (!YT_KEY) return { error: 'Importar playlist precisa da chave da API do YouTube (YOUTUBE_API_KEY).' };
  const space = MAX_QUEUE - room.queue.length;
  if (space <= 0) return { error: 'A fila está cheia' };
  try {
    const pl = await fetchPlaylist(listId, Math.min(space, 200));
    if (pl.error) return pl;
    const ids = [...new Set(pl.ids)].filter((id) => !blocked.has(id));
    const details = await fetchVideoDetails(ids);
    const items = ids
      .filter((id) => details.get(id)?.embeddable && !details.get(id).live)
      .map((id) => makeItem(id, details.get(id), user.name, user.avatar));
    if (!items.length) return { error: 'Nenhuma música dessa playlist pode tocar fora do YouTube 😕' };
    enqueue(room, items, next);
    person(room, user).added += items.length;
    const skipped = ids.length - items.length; // repetidas não contam como puladas
    log(`[sala ${room.id}] ${user.name} importou playlist "${pl.title}" (${items.length} ok, ${skipped} puladas)`);
    pushChat(room, {
      type: 'system',
      text: `${user.name} importou a playlist “${pl.title}” (${items.length} músicas${skipped ? `, ${skipped} não podem tocar aqui` : ''})`,
    });
    if (!room.current) startNext(room);
    else broadcastState(room);
    return { ok: true, playlist: pl.title, added: items.length, skipped };
  } catch (e) {
    log('[playlist] erro:', e.message);
    return { error: 'Não consegui ler essa playlist. Ela é pública?' };
  }
}

const REACTIONS = ['🔥', '😂', '❤️', '👏', '😮', '🎉'];

// Foto de avatar: o navegador já manda recortada e pequena (até 384x384). Aqui só confere que é
// mesmo uma imagem (pelos primeiros bytes, não pelo que o cliente diz), guarda na memória e
// devolve um endereço. Assim a foto não vai junto em cada atualização da sala, e o navegador
// guarda em cache. Se o servidor reiniciar, cada um manda a sua de novo ao reconectar.
const AVATAR_MAX_BYTES = 60 * 1024;
const AVATAR_MAX_COUNT = 1000;
const avatarImgs = new Map(); // id -> { type, buf }
function imageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ['image/png', 'png'];
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return ['image/webp', 'webp'];
  return null;
}
// Recebe "data:image/...;base64,..." e devolve "/api/avatar/<id>.<ext>" ('' se não for imagem válida)
function storeAvatar(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length > AVATAR_MAX_BYTES * 1.4) return '';
  const m = dataUrl.match(/^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return '';
  const buf = Buffer.from(m[1], 'base64');
  const t = buf.length <= AVATAR_MAX_BYTES && imageType(buf);
  if (!t) return '';
  const id = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 20);
  if (!avatarImgs.has(id)) {
    avatarImgs.set(id, { type: t[0], buf });
    if (avatarImgs.size > AVATAR_MAX_COUNT) avatarImgs.delete(avatarImgs.keys().next().value); // tira a mais antiga
  }
  return `/api/avatar/${id}.${t[1]}`;
}

// 🦔 Ouriços: o avatar de quem não escolheu foto nem emoji (igual no app.js). O arquivo "-g" é o desenho inteiro.
const PETS = ['sonic', 'tails', 'knuckles', 'amy', 'shadow', 'silver', 'blaze', 'rouge', 'cream', 'jet', 'metal', 'super-sonic', 'super-shadow'].map((n) => `/ouricos/${n}.webp`);
const cleanImg = (img) => (PETS.includes(img) ? img : storeAvatar(img));
const petTaken = (room, key, img) => [...room.users.values()].some((u) => u.key !== key && u.avatarImg === img);
// Um que ninguém na sala esteja usando; sai sempre o mesmo pra mesma pessoa, se estiver livre
function pickPet(room, key) {
  const start = crypto.createHash('sha256').update(key).digest()[0] % PETS.length;
  const order = PETS.map((_, i) => PETS[(start + i) % PETS.length]);
  return order.find((p) => !petTaken(room, key, p)) || order[0];
}

// 📷 Fotos e GIFs do chat: só na memória, com teto total (as mais antigas saem primeiro).
// Quem está na sala pede um "ticket" de uso único pelo socket e manda o arquivo por HTTP,
// pra um upload grande não atrasar as mensagens de sincronia.
const CHAT_IMG_MAX = 2 * 1024 * 1024;
const CHAT_IMG_TOTAL = 60 * 1024 * 1024;
const chatImgs = new Map(); // id -> { type, buf, room }
let chatImgBytes = 0;
const imgTickets = new Map(); // ticket -> { until, post }
function dropChatImg(id) {
  const x = chatImgs.get(id);
  if (!x) return;
  chatImgBytes -= x.buf.length;
  chatImgs.delete(id);
}
function storeChatImg(buf, roomId) {
  const isGif = buf.length > 6 && /^GIF8[79]a$/.test(buf.toString('latin1', 0, 6));
  const t = isGif ? ['image/gif', 'gif'] : imageType(buf);
  if (!t) return '';
  const id = crypto.randomBytes(12).toString('hex'); // impossível de adivinhar: só quem está na sala recebe
  chatImgs.set(id, { type: t[0], buf, room: roomId });
  chatImgBytes += buf.length;
  while (chatImgBytes > CHAT_IMG_TOTAL) dropChatImg(chatImgs.keys().next().value);
  return `/api/img/${id}.${t[1]}`;
}
app.get('/api/img/:file', (req, res) => {
  const img = chatImgs.get(String(req.params.file).split('.')[0]);
  if (!img) return res.status(404).end();
  res.set({ 'Content-Type': img.type, 'Cache-Control': 'private, max-age=86400, immutable', 'X-Content-Type-Options': 'nosniff' }).send(img.buf);
});
app.post('/api/img', (req, res, next) => {
  const t = imgTickets.get(String(req.query.t || ''));
  imgTickets.delete(String(req.query.t || ''));
  if (!t || t.until < Date.now()) return res.status(403).json({ error: 'Não deu pra mandar. Tenta de novo.' });
  req.post = t.post;
  next();
}, express.raw({ type: () => true, limit: CHAT_IMG_MAX }), (req, res) => {
  const error = Buffer.isBuffer(req.body) && req.body.length ? req.post(req.body) : 'Imagem vazia';
  res.status(error ? 400 : 200).json(error ? { error } : { ok: true });
}, (err, _req, res, _next) => {
  res.status(err.status || 400).json({ error: err.status === 413 ? 'Essa imagem é grande demais (máximo 2 MB).' : 'Não deu pra mandar essa imagem.' });
});

// Perfil: um emoji (só desenhos de emoji, nada de texto) e uma das cores da paleta.
const EMOJI_RE = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D){1,8}$/u;
const cleanAvatar = (a) => (typeof a === 'string' && a.length <= 16 && EMOJI_RE.test(a) ? a : '');
const cleanColor = (c) => (COLORS.includes(c) ? c : COLORS[OLD_COLORS.indexOf(c)] || null);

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
  const reactLimit = rateLimiter(8, 3000);
  const similarLimit = rateLimiter(3, 60 * 1000);
  const pwLimit = rateLimiter(6, 60 * 1000);
  const manyLimit = rateLimiter(4, 60 * 1000);
  const settingsLimit = rateLimiter(12, 10 * 1000);
  const isOwner = () => Boolean(room?.owner) && user?.key === room.owner;
  // Trava ligada e quem tem a coroa está na sala: só ela pode.
  const locked = (kind, cb) => {
    if (!room.locks[kind] || isOwner() || !ownerActive(room)) return false;
    const msg = `Só quem tem a coroa 👑 (${room.ownerName}) pode ${LOCK_WHAT[kind]} agora`;
    if (typeof cb === 'function') reply(cb, { error: msg });
    else socket.emit('notice', msg);
    return true;
  };
  const inRoom = (fn) => (data = {}, cb) => {
    if (!room || !user) {
      log('[aviso] comando de quem não está em sala', socket.id);
      return reply(cb, { error: 'Você não está em uma sala. Recarregue a página.' });
    }
    return fn(data || {}, cb);
  };
  // Igual ao inRoom, mas barra quem está de timeout.
  const act = (fn) => inRoom((data, cb) => {
    const until = timeoutUntil(room, user);
    if (until) {
      const min = Math.ceil((until - Date.now()) / 60000);
      const msg = `Você está de timeout por mais ${min} min ⏳ Dá pra ouvir, mas não dá pra mexer em nada.`;
      return typeof cb === 'function' ? reply(cb, { error: msg }) : socket.emit('notice', msg);
    }
    return fn(data, cb);
  });

  socket.on('ping-time', (cb) => reply(cb, Date.now()));

  socket.on('join', (data = {}, cb) => {
    const roomId = String(data.roomId || '').toLowerCase();
    if (!/^[a-z0-9-]{3,32}$/.test(roomId)) return reply(cb, { error: 'Código de sala inválido' });
    const key = /^[a-z0-9]{16,40}$/.test(data.cid) ? data.cid : socket.id;
    const existing = rooms.get(roomId);
    // 🔒 Sala com senha (quem tem a coroa entra direto)
    if (existing?.password && existing.owner !== key && !checkToken(existing, key, data.token) && !checkPw(existing, data.password)) {
      if (!pwLimit()) return reply(cb, { error: 'Muitas tentativas. Espera um minutinho.', needPassword: true });
      return reply(cb, { error: data.password ? 'Senha errada 🔒' : 'Essa sala tem senha 🔒', needPassword: true });
    }
    if (room) leave();

    if (!existing && rooms.size >= MAX_ROOMS) return reply(cb, { error: 'O servidor está cheio agora. Tente de novo mais tarde.' });
    if (existing && existing.users.size >= MAX_USERS_PER_ROOM) return reply(cb, { error: 'Essa sala está lotada.' });

    room = existing || createRoom(roomId);
    room.emptySince = null;
    // Servidor reiniciou: quem volta traz as configurações da sala (a coroa fica com quem tinha).
    const rs = data.restore?.room && typeof data.restore.room === 'object' ? data.restore.room : null;
    if (!existing && rs) {
      room.locks = { player: rs.locks?.player === true, skip: rs.locks?.skip === true, queue: rs.locks?.queue === true };
      room.public = rs.public === true;
      if (cleanPw(rs.password)) room.password = hashPw(cleanPw(rs.password));
      room.ownerAwaySince = Date.now();
    }
    if (!room.current && !room.queue.length && data.restore && restoreRoom(room, data.restore)) {
      log(`[sala ${roomId}] restaurada depois de reinício (${room.queue.length + (room.current ? 1 : 0)} músicas)`);
    }
    const emoji = cleanAvatar(data.avatar);
    let photo = cleanImg(data.img);
    // sem foto nem emoji, ou com um ouriço sorteado que outra pessoa já está usando: ganha um livre
    if ((!photo && !emoji) || (data.autoImg === true && PETS.includes(photo) && petTaken(room, key, photo))) photo = pickPet(room, key);
    user = {
      id: socket.id,
      name: [RADIO_NAME, ''].includes(clean(data.name, 24)) ? 'Anônimo' : clean(data.name, 24),
      key,
      joinedAt: Date.now(),
      avatar: emoji,
      avatarImg: photo,
      color: cleanColor(data.color) || pickColor(room),
      status: 'sync',
    };
    room.users.set(socket.id, user);
    socket.join(roomId);
    if (!existing && !rs) setOwner(room, user); // criou a sala: fica com a coroa
    else if (!room.owner && (rs?.wasOwner === true || data.claim === true)) setOwner(room, user);
    if (user.key === room.owner) {
      room.ownerName = user.name;
      room.ownerAwaySince = 0;
    }

    log(`[sala ${roomId}] ${user.name} entrou (${room.users.size} na sala)`);
    reply(cb, { ok: true, me: publicUser(room, user), chat: room.chat, state: publicState(room), token: roomToken(room, user.key) });
    broadcastUsers(room);
    pushChat(room, { type: 'system', text: `${user.name} entrou na jam` });
    broadcastState(room); // atualiza quantos votos são precisos para pular
  });

  socket.on('add', act(async ({ input, next, dedicate }, cb) => {
    if (!addLimit()) return reply(cb, { error: 'Calma! Muitas músicas de uma vez, espera uns segundos.' });
    const r = room;
    const u = user;

    const listId = parsePlaylistId(input);
    if (listId) return reply(cb, await importPlaylist(r, u, listId, Boolean(next)));

    const videoId = parseVideoId(input);
    log(`[sala ${r.id}] ${u.name} adicionou: ${String(input).slice(0, 120)} -> ${videoId || 'link inválido'}`);
    if (!videoId) return reply(cb, { error: 'Cole um link válido do YouTube (de um vídeo ou de uma playlist)' });
    if (r.queue.length >= MAX_QUEUE) return reply(cb, { error: 'A fila está cheia' });
    if (blocked.has(videoId)) {
      return reply(cb, { error: 'Esse vídeo já foi bloqueado antes (o dono não deixa tocar fora do YouTube). Procure outro upload da mesma música.' });
    }

    const meta = await fetchMeta(videoId);
    if (meta.error) {
      log(`[sala ${r.id}] recusado: ${meta.error}`);
      return reply(cb, { error: meta.error });
    }
    if (meta.embeddable === false) {
      blockVideo(videoId, meta.title);
      return reply(cb, { error: 'Esse vídeo não permite ser tocado fora do YouTube 😕 Procure outro upload da mesma música.' });
    }

    const item = makeItem(videoId, meta, u.name, u.avatar);
    // 🎁 Dedicar pra alguém da sala
    const to = clean(dedicate, 24);
    if (to && to !== u.name && [...r.users.values()].some((x) => x.name === to)) item.dedicatedTo = to;
    enqueue(r, [item], Boolean(next));
    person(r, u).added++;
    pushChat(r, {
      type: 'system',
      text: r.game // no jogo, o nome da música é segredo
        ? `${u.name} adicionou uma música 🤫`
        : `${u.name} adicionou “${item.title}”${item.dedicatedTo ? ` 🎁 para ${item.dedicatedTo}` : ''}${next ? ' para tocar a seguir' : ''}`,
    });

    if (!r.current) startNext(r);
    else broadcastState(r);
    reply(cb, { ok: true });
  }));

  const recapLimit = rateLimiter(10, 10 * 1000);
  socket.on('recap', inRoom((_data, cb) => reply(cb, recapLimit() ? recap(room) : { error: 'Calma, espera uns segundos' })));

  // 💾 Playlist salva no aparelho de alguém: entra inteira no fim da fila.
  socket.on('addMany', act(async ({ name, items }, cb) => {
    if (!manyLimit()) return reply(cb, { error: 'Calma! Espera um minutinho pra carregar outra playlist.' });
    const r = room;
    const u = user;
    const space = MAX_QUEUE - r.queue.length;
    if (space <= 0) return reply(cb, { error: 'A fila está cheia' });
    const asked = new Map();
    for (const it of (Array.isArray(items) ? items : []).slice(0, 200)) {
      if (it && /^[\w-]{11}$/.test(it.videoId) && !asked.has(it.videoId)) asked.set(it.videoId, it);
    }
    if (!asked.size) return reply(cb, { error: 'Essa playlist está vazia' });
    // Confere no YouTube só o que ainda não conhecemos (vídeos somem ou são bloqueados com o tempo).
    const unknown = [...asked.keys()].filter((id) => !blocked.has(id) && !metaCache.has(id));
    let checked = false;
    if (YT_KEY && unknown.length) {
      try { await fetchVideoDetails(unknown); checked = true; } catch (e) { log('[playlist salva] sem conferir:', e.message); }
    }
    const list = [];
    for (const [id, raw] of asked) {
      if (list.length >= space) break;
      const known = metaCache.get(id);
      if (blocked.has(id) || known?.embeddable === false || known?.live || (!known && checked)) continue;
      const it = known || sanitizeItem(raw);
      if (it) list.push(makeItem(id, it, u.name, u.avatar));
    }
    if (rooms.get(r.id) !== r || !r.users.has(u.id)) return reply(cb, { error: 'Você saiu da sala.' });
    if (!list.length) return reply(cb, { error: 'Nenhuma música dessa playlist pode tocar aqui 😕' });
    enqueue(r, list, false);
    person(r, u).added += list.length;
    const plName = clean(name, 40);
    pushChat(r, { type: 'system', text: `💾 ${u.name} carregou a playlist ${plName ? `“${plName}” ` : ''}(${list.length} ${list.length === 1 ? 'música' : 'músicas'})` });
    if (!r.current) startNext(r);
    else broadcastState(r);
    reply(cb, { ok: true, added: list.length, skipped: asked.size - list.length });
  }));

  socket.on('similar', act(async ({ videoId }, cb) => {
    if (!YT_KEY) return reply(cb, { error: 'A busca do YouTube não está ligada neste servidor.' });
    const id = String(videoId || '');
    if (!/^[\w-]{11}$/.test(id)) return reply(cb, { error: 'Música inválida' });
    const r = room;
    const u = user;
    if (r.queue.length >= MAX_QUEUE) return reply(cb, { error: 'A fila está cheia' });
    if (!similarLimit()) return reply(cb, { error: 'Calma! Espera um minutinho pra pedir mais parecidas.' });
    let seed = [r.current, ...r.history, ...r.queue].find((it) => it?.videoId === id);
    if (!seed) {
      const meta = await fetchMeta(id);
      if (meta.error) return reply(cb, { error: meta.error });
      seed = { videoId: id, title: meta.title, author: meta.author };
    }
    let pick;
    try {
      pick = await pickSimilar(r, seed);
    } catch (e) {
      log('[parecidas] erro:', e.message);
      return reply(cb, { error: 'Não consegui buscar agora. Tenta de novo daqui a pouco.' });
    }
    if (!pick.length) return reply(cb, { error: 'Não achei mais músicas parecidas com essa 😕' });
    if (rooms.get(r.id) !== r || !r.users.has(u.id)) return reply(cb, { error: 'Você saiu da sala.' });
    enqueue(r, pick.map((vid) => makeItem(vid, metaCache.get(vid), u.name, u.avatar)), false);
    person(r, u).added += pick.length;
    log(`[sala ${r.id}] ${u.name} pediu parecidas com "${seed.title}": +${pick.length}`);
    pushChat(r, {
      type: 'system',
      text: r.game
        ? `${u.name} adicionou ${pick.length} músicas 🤫`
        : `✨ ${u.name} adicionou ${pick.length} músicas parecidas com “${seed.title}”`,
    });
    if (!r.current) startNext(r);
    else broadcastState(r);
    reply(cb, { ok: true, count: pick.length });
  }));

  socket.on('play', act(() => {
    if (locked('player')) return;
    if (!room.current || room.playing) return;
    setPlayback(room, true, currentPos(room), START_DELAY.resume);
    broadcastState(room);
  }));

  socket.on('pause', act(() => {
    if (locked('player')) return;
    if (!room.current || !room.playing) return;
    setPlayback(room, false, currentPos(room));
    broadcastState(room);
  }));

  // Durante o jogo, pular/avançar/tocar outra estragaria a rodada.
  const gameBusy = (cb) => {
    if (!room.game) return false;
    const msg = 'Durante o jogo a rodada passa sozinha 🎮 (dá pra parar o jogo no botão 🎮)';
    if (typeof cb === 'function') reply(cb, { error: msg });
    else socket.emit('notice', msg);
    return true;
  };

  socket.on('game', act(({ action }, cb) => {
    if (locked('queue', cb)) return;
    if (action === 'stop') {
      if (!room.game) return reply(cb, { error: 'Não tem jogo rolando' });
      endGame(room, `${user.name} parou`);
      return reply(cb, { ok: true });
    }
    if (room.game) return reply(cb, { error: 'Já tem um jogo rolando' });
    if (!room.queue.length) return reply(cb, { error: 'Coloca umas músicas na fila primeiro: cada rodada é a próxima da fila 🎵' });
    startGame(room, user.name);
    reply(cb, { ok: true });
  }));

  socket.on('seek', act(({ time }) => {
    if (gameBusy() || locked('player')) return;
    if (!room.current || !Number.isFinite(time)) return;
    let t = Math.max(0, time);
    if (room.current.duration) t = Math.min(t, room.current.duration);
    setPlayback(room, room.playing, t, START_DELAY.seek);
    broadcastState(room);
  }));

  // Clicar de novo cancela o voto.
  socket.on('skip', act((_data, cb) => {
    if (gameBusy(cb) || locked('skip', cb)) return;
    if (!room.current) return reply(cb, { error: 'Nada tocando' });
    if (room.locks.skip && isOwner()) { // pulo travado: quem tem a coroa pula direto
      pushChat(room, { type: 'system', text: `👑 ${user.name} pulou “${room.current.title}”` });
      startNext(room);
      return reply(cb, { ok: true, skipped: true });
    }
    if (room.skipVotes.has(socket.id)) {
      room.skipVotes.delete(socket.id);
      broadcastState(room);
      return reply(cb, { ok: true, cancelled: true });
    }
    room.skipVotes.add(socket.id);
    const { votes, needed } = skipInfo(room);
    if (votes >= needed) {
      pushChat(room, {
        type: 'system',
        text: needed > 1
          ? `“${room.current.title}” foi pulada por votação (${votes}/${needed}) ⏭`
          : `${user.name} pulou “${room.current.title}”`,
      });
      startNext(room);
      return reply(cb, { ok: true, skipped: true });
    }
    pushChat(room, { type: 'system', text: `${user.name} votou para pular (${votes}/${needed})` });
    broadcastState(room);
    reply(cb, { ok: true, votes, needed });
  }));

  socket.on('playNow', act(({ uid: itemUid }, cb) => {
    if (gameBusy(cb) || locked('queue', cb) || locked('skip', cb)) return;
    const i = room.queue.findIndex((q) => q.uid === itemUid);
    if (i < 0) return reply(cb, { error: 'Essa música não está mais na fila' });
    const [item] = room.queue.splice(i, 1);
    room.queue.unshift(item);
    if (!room.current || neededVotes(room) <= 1 || (room.locks.skip && isOwner())) {
      pushChat(room, { type: 'system', text: `${user.name} colocou “${item.title}” para tocar agora` });
      startNext(room);
      return reply(cb, { ok: true });
    }
    // Com mais gente, vira "próxima da fila" + voto para pular a atual.
    room.skipVotes.add(socket.id);
    const { votes, needed } = skipInfo(room);
    if (votes >= needed) {
      pushChat(room, { type: 'system', text: `“${item.title}” vai tocar agora (votação ${votes}/${needed}) ⏭` });
      startNext(room);
      return reply(cb, { ok: true });
    }
    pushChat(room, { type: 'system', text: `${user.name} colocou “${item.title}” como próxima e votou para pular (${votes}/${needed})` });
    broadcastState(room);
    reply(cb, { ok: true, voted: true, votes, needed });
  }));

  // Arrastar para reordenar: move a música para a posição "to" da fila.
  socket.on('move', act(({ uid: itemUid, to }) => {
    if (locked('queue')) return socket.emit('state', publicState(room)); // desfaz o arrasto na tela
    const i = room.queue.findIndex((q) => q.uid === itemUid);
    if (i < 0 || !Number.isInteger(to)) return;
    const [item] = room.queue.splice(i, 1);
    room.queue.splice(Math.max(0, Math.min(to, room.queue.length)), 0, item);
    broadcastState(room);
  }));

  socket.on('moveNext', act(({ uid: itemUid }) => {
    if (locked('queue')) return;
    const i = room.queue.findIndex((q) => q.uid === itemUid);
    if (i <= 0) return;
    const [item] = room.queue.splice(i, 1);
    room.queue.unshift(item);
    broadcastState(room);
  }));

  socket.on('shuffle', act(() => {
    if (locked('queue')) return;
    const q = room.queue;
    if (q.length < 2) return;
    for (let i = q.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [q[i], q[j]] = [q[j], q[i]];
    }
    pushChat(room, { type: 'system', text: `${user.name} embaralhou a fila 🔀` });
    broadcastState(room);
  }));

  // Liga/desliga fila justa e rádio (vale para a sala toda).
  socket.on('setMode', act(({ fair, radio }, cb) => {
    if (locked('queue', cb)) return;
    if (typeof fair === 'boolean' && fair !== room.fair) {
      room.fair = fair;
      if (fair) fairSort(room);
      pushChat(room, { type: 'system', text: `${user.name} ${fair ? 'ligou' : 'desligou'} a fila justa ⚖️${fair ? ' (as músicas de cada pessoa agora se intercalam)' : ''}` });
    }
    if (typeof radio === 'boolean' && radio !== room.radio) {
      if (radio && !YT_KEY) return reply(cb, { error: 'O rádio precisa da chave da API do YouTube (YOUTUBE_API_KEY).' });
      room.radio = radio;
      room.radioFailAt = 0;
      pushChat(room, { type: 'system', text: `${user.name} ${radio ? 'ligou' : 'desligou'} o rádio 📻${radio ? ' (quando a fila acabar, entram músicas parecidas)' : ''}` });
    }
    broadcastState(room);
    // Sem nenhuma música tocada ainda, o rádio não tem no que se basear.
    reply(cb, { ok: true, noSeed: room.radio && !room.current && !room.history.length });
    if (room.radio && !room.queue.length) radioFill(room);
  }));

  // 👑 Configurações da sala (só quem tem a coroa)
  socket.on('roomSettings', act(({ password, locks, public: pub }, cb) => {
    if (!isOwner()) return reply(cb, { error: 'Só quem tem a coroa 👑 muda as configurações da sala' });
    if (!settingsLimit()) return reply(cb, { error: 'Calma! Muitas mudanças seguidas.' });
    const msgs = [];
    if (password !== undefined) {
      const pw = password === null ? '' : cleanPw(password);
      if (password !== null && !pw) return reply(cb, { error: 'Escreve uma senha' });
      const had = Boolean(room.password);
      room.password = pw ? hashPw(pw) : null;
      for (const u of room.users.values()) io.to(u.id).emit('roomToken', { room: room.id, token: roomToken(room, u.key) });
      if (pw || had) msgs.push(pw ? `🔒 ${user.name} ${had ? 'trocou a' : 'colocou'} senha na sala` : `🔓 ${user.name} tirou a senha da sala`);
    }
    if (locks && typeof locks === 'object') {
      for (const k of Object.keys(LOCK_WHAT)) {
        if (typeof locks[k] !== 'boolean' || locks[k] === room.locks[k]) continue;
        room.locks[k] = locks[k];
        msgs.push(locks[k]
          ? `👑 ${user.name} travou: só quem tem a coroa pode ${LOCK_WHAT[k]}`
          : `👑 ${user.name} liberou: todo mundo pode ${LOCK_WHAT[k]}`);
      }
    }
    if (typeof pub === 'boolean' && pub !== room.public) {
      room.public = pub;
      msgs.push(pub
        ? `🌐 ${user.name} abriu a sala: ela aparece em "Salas abertas" na tela inicial`
        : `🙈 ${user.name} tirou a sala de "Salas abertas"`);
    }
    msgs.forEach((text) => pushChat(room, { type: 'system', text }));
    broadcastState(room);
    reply(cb, { ok: true });
  }));

  socket.on('giveCrown', act(({ target }, cb) => {
    if (!isOwner()) return reply(cb, { error: 'Só quem tem a coroa 👑 pode passar ela' });
    const t = room.users.get(target);
    if (!t || t.key === user.key) return reply(cb, { error: 'Essa pessoa não está na sala' });
    setOwner(room, t);
    pushChat(room, { type: 'system', text: `👑 ${user.name} passou a coroa da sala pra ${t.name}` });
    broadcastUsers(room);
    broadcastState(room);
    reply(cb, { ok: true });
  }));

  // Como cada pessoa está ouvindo: ok | sync | mute | blocked | error | idle
  const STATUSES = new Set(['ok', 'sync', 'mute', 'blocked', 'error', 'idle']);
  const statusLimit = rateLimiter(10, 10000);
  socket.on('status', inRoom(({ s }) => {
    if (!STATUSES.has(s) || s === user.status || !statusLimit()) return;
    user.status = s;
    broadcastUsers(room);
  }));

  socket.on('react', act(({ emoji }) => {
    if (!REACTIONS.includes(emoji) || !reactLimit()) return;
    person(room, user).reacts++;
    room.stats.emojis.set(emoji, (room.stats.emojis.get(emoji) || 0) + 1);
    if (room.current) room.stats.songReacts++;
    io.to(room.id).emit('react', { emoji, name: user.name, color: user.color, avatar: user.avatar, avatarImg: user.avatarImg });
  }));

  const profileLimit = rateLimiter(6, 10000);
  const renameLimit = rateLimiter(3, 60000);
  socket.on('profile', act(({ avatar, color, name, img }, cb) => {
    if (!profileLimit()) return reply(cb, { error: 'Calma, espera uns segundos para trocar de novo' });
    // img: imagem nova (data URL), '' tira a foto, ausente = não mexe
    let newImg = user.avatarImg;
    if (img === '' || img === null) newImg = '';
    else if (img !== undefined) {
      newImg = cleanImg(img);
      if (!newImg) return reply(cb, { error: 'Essa imagem não deu. Tenta uma foto JPG ou PNG.' });
    }
    user.avatarImg = newImg || (cleanAvatar(avatar) ? '' : pickPet(room, user.key));
    // Trocar o nick sem sair da sala (o nome some de "undefined" = não mexe)
    if (name !== undefined) {
      const nn = clean(name, 24);
      if (!nn) return reply(cb, { error: 'O nome não pode ficar vazio' });
      if (nn === RADIO_NAME) return reply(cb, { error: 'Esse nome é do rádio 📻 Escolhe outro' });
      const old = user.name;
      if (nn !== old) {
        if (!renameLimit()) return reply(cb, { error: 'Calma! Dá pra trocar de nome 3 vezes por minuto' });
        // as músicas dela na fila passam pro nome novo (a fila justa agrupa por nome),
        // a não ser que outra pessoa na sala use o mesmo nome antigo
        const shared = [...room.users.values()].some((u) => u !== user && u.name === old);
        if (!shared) for (const it of [room.current, ...room.queue]) if (it && it.addedBy === old) it.addedBy = nn;
        if (!shared) for (const it of [room.current, ...room.queue]) if (it && it.dedicatedTo === old) it.dedicatedTo = nn;
        if (room.kick && room.kick.targetKey === user.key) room.kick.targetName = nn;
        user.name = nn;
        log(`[sala ${room.id}] ${old} agora é ${nn}`);
        pushChat(room, { type: 'system', text: `${old} agora é ${nn}` });
        if (isOwner()) room.ownerName = nn;
      }
    }
    user.avatar = cleanAvatar(avatar);
    user.color = cleanColor(color) || user.color;
    // as músicas que a pessoa já pôs na fila passam a mostrar o avatar novo
    for (const it of [room.current, ...room.queue]) if (it && it.addedBy === user.name) it.addedAvatar = user.avatar;
    if (room.stats.people.has(user.key)) person(room, user);
    broadcastUsers(room);
    broadcastState(room);
    reply(cb, { ok: true, me: publicUser(room, user) });
  }));

  socket.on('remove', act(({ uid: itemUid }, cb) => {
    const i = room.queue.findIndex((q) => q.uid === itemUid);
    if (i < 0) return reply(cb, { error: 'Essa música já saiu da fila' });
    if (room.queue[i].addedBy !== user.name && locked('queue', cb)) return; // as próprias sempre pode tirar
    const [item] = room.queue.splice(i, 1);
    const now = Date.now();
    for (const [k, v] of room.removed) if (now - v.at > UNDO_MS) room.removed.delete(k);
    room.removed.set(item.uid, { item, index: i, at: now });
    pushChat(room, { type: 'system', text: `${user.name} removeu “${item.title}”` });
    broadcastState(room);
    if (!room.queue.length) radioFill(room);
    reply(cb, { ok: true, uid: item.uid, title: item.title });
  }));

  socket.on('undoRemove', act(({ uid: itemUid }, cb) => {
    const r = room.removed.get(itemUid);
    if (!r || Date.now() - r.at > UNDO_MS) return reply(cb, { error: 'Não dá mais para desfazer' });
    if (r.item.addedBy !== user.name && locked('queue', cb)) return;
    if (room.queue.length >= MAX_QUEUE) return reply(cb, { error: 'A fila está cheia' });
    room.removed.delete(itemUid);
    room.queue.splice(Math.min(r.index, room.queue.length), 0, r.item);
    pushChat(room, { type: 'system', text: `${user.name} devolveu “${r.item.title}” para a fila` });
    if (!room.current) startNext(room);
    else broadcastState(room);
    reply(cb, { ok: true });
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
    if (room.game) return gameReveal(room, null); // música curta acabou antes do tempo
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
    if (room.game) {
      pushChat(room, { type: 'system', text: 'Essa música não abriu aqui. Pulando a rodada…' });
      return gameReveal(room, null);
    }
    pushChat(room, { type: 'system', text: `“${room.current.title}” ${reason}. Pulando…` });
    startNext(room);
  }));

  // Votar timeout: o primeiro voto abre a votação; clicar de novo tira o voto.
  const kickLimit = rateLimiter(6, 30000);
  socket.on('kickVote', act(({ target }, cb) => {
    if (!kickLimit()) return reply(cb, { error: 'Calma, espera uns segundos' });
    const now = Date.now();
    const k = room.kick;
    if (k && k.target !== target) return reply(cb, { error: `Já tem uma votação rolando (timeout para ${k.targetName}). Espera ela acabar.` });
    if (k) {
      if (k.votes.has(socket.id)) {
        k.votes.delete(socket.id);
        if (![...k.votes].some((id) => room.users.has(id))) {
          endKick(room);
          pushChat(room, { type: 'system', text: `Votação de timeout para ${k.targetName} cancelada` });
        }
        broadcastState(room);
        return reply(cb, { ok: true, cancelled: true });
      }
      k.votes.add(socket.id);
      if (!checkKick(room)) {
        const info = kickInfo(room);
        pushChat(room, { type: 'system', text: `${user.name} votou timeout para ${k.targetName} (${info.votes}/${info.needed})` });
      }
      broadcastState(room);
      return reply(cb, { ok: true });
    }

    const t = room.users.get(target);
    if (!t) return reply(cb, { error: 'Essa pessoa não está mais na sala' });
    if (t.key === user.key) return reply(cb, { error: 'Não dá pra votar timeout em você mesmo 😅' });
    if (isTimedOut(room, t)) return reply(cb, { error: `${t.name} já está de timeout` });
    const draft = { targetKey: t.key };
    if (kickVoters(room, draft).length < 2) return reply(cb, { error: 'Precisa de pelo menos 3 pessoas na sala pra votar timeout' });
    if ((room.kickCooldown.get(t.key) || 0) > now) return reply(cb, { error: `Acabou de ter votação para ${t.name}. Espera um pouquinho.` });

    room.kick = {
      target: t.id, targetKey: t.key, targetName: t.name, targetAvatar: t.avatar,
      votes: new Set([socket.id]), endsAt: now + KICK_VOTE_MS,
    };
    room.kick.timer = setTimeout(() => {
      const info = kickInfo(room);
      if (!info || room.kick?.targetKey !== t.key) return;
      endKick(room);
      room.kickCooldown.set(t.key, Date.now() + KICK_COOLDOWN_MS);
      pushChat(room, { type: 'system', text: `Votação de timeout para ${t.name} não passou (${info.votes}/${info.needed})` });
      broadcastState(room);
    }, KICK_VOTE_MS);
    const info = kickInfo(room);
    pushChat(room, { type: 'system', text: `${user.name} abriu votação pra dar timeout de 5 min em ${t.name} (${info.votes}/${info.needed})` });
    log(`[sala ${room.id}] ${user.name} abriu votação de timeout contra ${t.name}`);
    checkKick(room);
    broadcastState(room);
    reply(cb, { ok: true });
  }));

  socket.on('chat', act(({ text, replyTo }) => {
    const t = clean(text, 500);
    if (!t || !chatLimit()) return;
    person(room, user).msgs++;
    // 🎮 palpite: acerto não aparece pra ninguém (só o aviso), "quase" só pra quem chutou
    if (room.game?.phase === 'play' && !replyTo) {
      const res = checkGuess(t, room.game.answers);
      if (res === 'hit') return gameReveal(room, user);
      if (res === 'close') return socket.emit('notice', `Quase! 🔥 "${t}" tá bem perto`);
    }
    // ↩ resposta: guarda um pedacinho da mensagem original pra mostrar em cima
    pushChat(room, {
      type: 'user', name: user.name, color: user.color, avatar: user.avatar, avatarImg: user.avatarImg, text: t,
      ...quoteOf(replyTo),
    });
  }));

  const quoteOf = (id) => {
    const q = id && room.chat.find((m) => m.id === id && m.type === 'user');
    return q ? { reply: { id: q.id, name: q.name, text: (q.text || '📷 Foto').slice(0, 90) } } : {};
  };
  const imgLimit = rateLimiter(5, 60 * 1000);
  socket.on('imgTicket', act(({ text, replyTo }, cb) => {
    if (!imgLimit()) return reply(cb, { error: 'Calma! São até 5 imagens por minuto.' });
    const r = room;
    const u = user;
    for (const [k, t] of imgTickets) if (t.until < Date.now()) imgTickets.delete(k);
    const ticket = crypto.randomBytes(16).toString('hex');
    imgTickets.set(ticket, {
      until: Date.now() + 60 * 1000,
      post(buf) { // devolve o erro, ou '' se deu certo
        if (room !== r || !r.users.has(u.id)) return 'Você saiu da sala.';
        if (isTimedOut(r, u)) return 'Você está de timeout ⏳';
        const img = storeChatImg(buf, r.id);
        if (!img) return 'Esse arquivo não é uma imagem que eu conheço (JPG, PNG, WebP ou GIF).';
        person(r, u).msgs++;
        pushChat(r, {
          type: 'user', name: u.name, color: u.color, avatar: u.avatar, avatarImg: u.avatarImg,
          text: r.game?.phase === 'play' ? '' : clean(text, 500), img, ...quoteOf(replyTo), // no jogo a legenda poderia ser a resposta
        });
        return '';
      },
    });
    reply(cb, { ticket });
  }));

  // Reagir a uma mensagem do chat (clicar de novo tira a reação)
  const CHAT_REACTS = ['👍', '😂', '❤️', '🔥', '😮', '😢'];
  const chatReactLimit = rateLimiter(15, 10000);
  socket.on('chatReact', act(({ id, emoji }) => {
    if (!CHAT_REACTS.includes(emoji) || !chatReactLimit()) return;
    const m = room.chat.find((x) => x.id === id && x.type === 'user');
    if (!m) return;
    let by = room.reactBy.get(id);
    if (!by) room.reactBy.set(id, (by = new Map()));
    let who = by.get(emoji);
    if (!who) by.set(emoji, (who = new Map()));
    if (who.has(user.key)) who.delete(user.key);
    else who.set(user.key, user.name);
    if (!who.size) by.delete(emoji);
    m.reacts = Object.fromEntries([...by].map(([e, w]) => [e, [...w.values()]]));
    io.to(room.id).emit('chatReact', { id, reacts: m.reacts });
  }));

  function leave() {
    if (!room || !user) return;
    const r = room;
    r.users.delete(socket.id);
    r.skipVotes.delete(socket.id);
    if (user.key === r.owner && !ownerHere(r)) {
      r.ownerAwaySince = Date.now();
      if (r.users.size) broadcastState(r); // as travas param de valer enquanto está fora
    }
    socket.leave(r.id);
    if (r.kick) {
      r.kick.votes.delete(socket.id);
      if (!checkKick(r) && r.users.size && ![...r.kick.votes].some((id) => r.users.has(id))) endKick(r);
      if (r.users.size) broadcastState(r);
    }
    broadcastUsers(r);
    pushChat(r, { type: 'system', text: `${user.name} saiu` });
    if (r.current && r.users.size > 0) {
      const { votes, needed } = skipInfo(r);
      if (votes > 0 && votes >= needed) {
        pushChat(r, { type: 'system', text: `“${r.current.title}” foi pulada por votação (${votes}/${needed}) ⏭` });
        startNext(r);
      } else {
        broadcastState(r);
      }
    }
    if (r.users.size === 0) {
      endGame(r, 'todo mundo saiu');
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
  if (lyricsLimit.size > 1000) lyricsLimit.clear();
  for (const [id, r] of rooms) {
    for (const [k, t] of r.timeouts) if (t < now) r.timeouts.delete(k);
    for (const [k, t] of r.kickCooldown) if (t < now) r.kickCooldown.delete(k);
    if (r.emptySince && now - r.emptySince > 30 * 60 * 1000) {
      endKick(r);
      endGame(r);
      rooms.delete(id);
      for (const [k, x] of chatImgs) if (x.room === id) dropChatImg(k);
    }
  }
}, 60 * 1000);

// 👑 Quem tem a coroa sumiu há muito tempo: passa pra quem está há mais tempo na sala.
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    if (!r.users.size || ownerHere(r) || !r.ownerAwaySince || now - r.ownerAwaySince < CROWN_AWAY_MS) continue;
    const next = [...r.users.values()].filter((u) => !isTimedOut(r, u)).sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (!next) continue;
    const old = r.ownerName;
    setOwner(r, next);
    pushChat(r, { type: 'system', text: `👑 ${next.name} ficou com a coroa da sala${old ? ` (${old} saiu faz um tempo)` : ''}` });
    broadcastUsers(r);
    broadcastState(r);
  }
}, 15 * 1000);

server.listen(PORT, () => {
  console.log(`🎧 TrueJam rodando em http://localhost:${PORT}`);
  if (!YT_KEY) console.log('   (busca desativada — defina YOUTUBE_API_KEY para pesquisar músicas pelo nome)');
});
