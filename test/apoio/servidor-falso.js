// Carregado antes do server.js nos testes (node --require). Faz duas coisas, sem mexer em nenhum arquivo:
//  1. troca as chamadas pro YouTube e pro lrclib por respostas prontas (sem internet e sem gastar cota);
//  2. encurta as esperas longas (ex.: timeout de 5 min vira 8 s) e guarda o blocked.json numa pasta temporária.
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { musica, buscar, SEM_LETRA } = require('./catalogo');

const { arquivo, pasta, consts, trocas, real } = JSON.parse(process.env.TRUEJAM_TESTE);

// ---------- server.js com as esperas encurtadas ----------
const carregar = Module._extensions['.js'];
Module._extensions['.js'] = (mod, file) => {
  if (path.resolve(file) !== path.resolve(arquivo)) return carregar(mod, file);
  let src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const trocar = (de, para) => {
    if (src.split(de).length !== 2) throw new Error(`teste desatualizado: "${de}" precisa aparecer uma vez no server.js`);
    src = src.replace(de, () => para);
  };
  const constante = (nome, valor) => {
    const linha = src.match(new RegExp(`^const ${nome} = .*$`, 'm'));
    if (!linha) throw new Error(`teste desatualizado: não achei a constante ${nome} no server.js`);
    trocar(linha[0], `const ${nome} = ${JSON.stringify(valor)};`);
  };
  constante('BLOCKED_FILE', path.join(pasta, 'blocked.json')); // nunca encosta no arquivo de verdade
  for (const [nome, valor] of Object.entries(consts)) constante(nome, valor);
  for (const [de, para] of trocas) trocar(de, para);
  mod._compile(src, file);
};

// ---------- internet de mentira ----------
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const iso = (s) => `PT${Math.floor(s / 60)}M${s % 60}S`;

const videos = (q) => ({
  items: q.get('id').split(',').map(musica).filter(Boolean).map((m) => ({
    id: m.id,
    snippet: { title: m.title, channelTitle: m.author, liveBroadcastContent: 'none' },
    contentDetails: { duration: iso(m.duration) },
    status: { embeddable: m.embeddable !== false },
  })),
});
const search = (q) => ({
  items: buscar(q.get('q')).map((m) => ({ id: { videoId: m.id }, snippet: { title: m.title, channelTitle: m.author } })),
});

function letras(q) {
  const nome = q.get('track_name') || q.get('q') || '';
  if (!nome || SEM_LETRA.test(nome)) return [];
  // uma linha a cada 3 segundos, por 4 minutos
  const linhas = Array.from({ length: 80 }, (_, i) => {
    const s = i * 3;
    return `[${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.00] Linha ${i + 1} da letra de teste`;
  });
  return [{ trackName: nome, artistName: q.get('artist_name') || '', duration: 0, syncedLyrics: linhas.join('\n'), plainLyrics: linhas.join('\n') }];
}

if (!real) {
  globalThis.fetch = async (url) => {
    const u = new URL(url);
    const q = u.searchParams;
    if (u.hostname === 'www.googleapis.com') {
      const rota = u.pathname.split('/').pop();
      if (rota === 'videos') return json(videos(q));
      if (rota === 'search') { await new Promise((r) => setTimeout(r, 400)); return json(search(q)); } // a de verdade também demora
      if (rota === 'playlists') return json({ items: [{ snippet: { title: 'Playlist de teste' } }] });
      if (rota === 'playlistItems') return json({ items: buscar('Playlist').slice(0, 8).map((m) => ({ contentDetails: { videoId: m.id } })) });
    }
    if (u.hostname === 'www.youtube.com' && u.pathname === '/oembed') {
      const m = musica(new URL(q.get('url')).searchParams.get('v'));
      return m ? json({ title: m.title, author_name: m.author }) : json({}, 404);
    }
    if (u.hostname === 'lrclib.net') return json(letras(q));
    throw new Error(`o servidor tentou acessar ${u.hostname}, que não existe nos testes`);
  };
}
