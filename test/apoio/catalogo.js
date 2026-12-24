// Músicas que "existem" nos testes. Os nomes são os de verdade pra poder rodar também com o YouTube real.
const FIXAS = [
  ['dQw4w9WgXcQ', 'Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)', 'Rick Astley', 213],
  ['fJ9rUzIMcZQ', 'Queen – Bohemian Rhapsody (Official Video Remastered)', 'Queen Official', 360],
  ['kJQP7kiw5Fk', 'Luis Fonsi - Despacito ft. Daddy Yankee', 'LuisFonsiVEVO', 282],
  ['OPf0YbXqDm0', 'Mark Ronson - Uptown Funk (Official Video) ft. Bruno Mars', 'MarkRonsonVEVO', 271],
  ['RgKAFK5djSk', 'Wiz Khalifa - See You Again ft. Charlie Puth [Official Video] Furious 7 Soundtrack', 'Wiz Khalifa Music', 238],
  ['9bZkp7q5f0k', 'PSY - GANGNAM STYLE(강남스타일) M/V', 'officialpsy', 253],
  ['JGwWNGJdvx8', 'Ed Sheeran - Shape of You (Official Music Video)', 'Ed Sheeran', 264],
  ['lp-EO5I60KA', 'Ed Sheeran - Thinking Out Loud (Official Music Video)', 'Ed Sheeran', 297],
  ['jNQXAC9IVRw', 'Me at the zoo', 'jawed', 19],
  ['CnL3BTrff7s', 'Banda Um - Música Um (Official Video)', 'Banda Um', 200],
  ['uYSPeXwsuns', 'Banda Dois - Música Dois (Official Video)', 'Banda Dois', 210],
  ['gX9WX_NP5Ug', 'Banda Três - Música Três (Official Video)', 'Banda Três', 220],
].map(([id, title, author, duration]) => ({ id, title, author, duration }));

const porId = new Map(FIXAS.map((m) => [m.id, m]));
const SEM_LETRA = /me at the zoo/i;

// Id de 11 letras sempre igual pro mesmo texto
function idDe(texto) {
  let h = 2166136261;
  let id = '';
  for (let i = 0; i < 11; i++) {
    for (const c of `${i}${texto}`) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    id += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[h % 62];
  }
  return id;
}

// Resultado de busca: músicas boas misturadas com o que o rádio e o "tocar parecidas" têm que recusar.
function buscar(q) {
  const boas = Array.from({ length: 14 }, (_, i) => ({ title: `${q} - Faixa ${String.fromCharCode(65 + i)} (Official Video)`, author: q, duration: 180 + i * 5 }));
  const ruins = [
    { title: `${q} - Faixa A (Live)`, author: q, duration: 200 }, // a mesma música, outro vídeo
    { title: `${q} - Never Gonna Give You Up (Ao Vivo)`, author: q, duration: 215 },
    { title: `${q} - Vinheta`, author: q, duration: 20 },
    { title: `${q} - As melhores, 1 hora sem parar`, author: q, duration: 3600 },
    { title: `${q} - Faixa Z (Karaoke)`, author: q, duration: 190 },
    { title: `${q} - Só no YouTube`, author: q, duration: 190, embeddable: false },
  ];
  return [...ruins, ...boas].map((m) => {
    const id = idDe(m.title);
    porId.set(id, { id, ...m });
    return porId.get(id);
  });
}

module.exports = { FIXAS, SEM_LETRA, buscar, musica: (id) => porId.get(id) };
