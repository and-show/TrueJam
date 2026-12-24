# 🎧 TrueJam

[![Testes](https://github.com/and-show/TrueJam/actions/workflows/testes.yml/badge.svg)](https://github.com/and-show/TrueJam/actions/workflows/testes.yml)

Ouça músicas do YouTube com seus amigos, todo mundo no mesmo segundo, tipo uma Jam do Spotify.

Visual em preto e vermelho, com brilho da capa da música atrás do vídeo (no PC), equalizador animado na música que está tocando, fila que desliza quando muda, explosão de emojis nas reações e confete. As animações ficam em `public/fx.js` e no fim do `style.css`; quem liga "menos movimento" no aparelho vê tudo parado.

- Salas com link de convite
- Fila compartilhada: qualquer um adiciona, remove (com **Desfazer**), toca agora, põe para tocar a seguir ou **arrasta pela alça ⋮⋮** para mudar a ordem (funciona com o dedo no celular)
- Aba **Tocadas** com o histórico da sala, para adicionar de novo com um toque
- Play, pause e avançar valem para todo mundo. **Pular é por votação**: precisa de metade da sala (com 1–2 pessoas pula na hora)
- Indicador de sincronia ao lado do título e aviso quando a conexão cai (reconecta sozinho)
- Chat, reações com emoji (🔥 😂 ❤️ 👏 😮 🎉) e lista de quem está na sala. Uma bolinha em cada pessoa mostra se ela está **sincronizada**, **no mudo**, **sem som** (o navegador bloqueou e ela precisa tocar na tela) ou com **erro** no vídeo
- **Perfil com avatar 🦔**: todo mundo já entra com um **ouriço** sorteado (sem repetir na sala enquanto tiver livre; são 13, em `public/ouricos/`) e pode trocar por outro, por uma **foto** (JPG, PNG ou WebP, recortada em quadrado e reduzida pra até 384px no próprio aparelho), ou um emoji, e uma cor (na tela inicial, tocando no círculo ao lado do nome, ou na sala, em "Mudar nome, avatar e cor" na lista de pessoas). Na sala também dá pra **trocar o nick sem sair** (até 3 vezes por minuto): as músicas que você já pôs na fila passam pro nome novo e o chat avisa. Aparece na lista, no chat, nas reações e em "por 🦊 Ana" na fila. Pra **ver a foto de alguém maior**, passe o mouse em cima ou clique/toque nela na lista de pessoas ou no nome no chat. Fica salvo no aparelho
- **Coroa 👑, senha 🔒 e travas**: quem cria a sala fica com a coroa. No ⚙️ ao lado do código da sala dá pra pôr senha e travar o player (play/pausa/avançar), os pulos (quem tem a coroa pula na hora, sem votação) e a fila/jogo/modos (cada um ainda adiciona e tira as próprias músicas). A coroa passa pra outra pessoa pelo 👑 na lista de pessoas; se quem tem a coroa ficar mais de 10 min fora, ela vai pra quem está há mais tempo na sala, e enquanto está fora as travas não valem. Quem já está na sala quando a senha entra ganha um passe (preso ao aparelho), então ninguém fica trancado pra fora quando o servidor reinicia; trocar a senha cancela os passes. A senha nunca vai pros outros, e chutar senha trava depois de 6 tentativas por minuto
- **🌐 Salas abertas**: quem tem a coroa pode marcar a sala como aberta (no ⚙️). Aí ela aparece na tela inicial do TrueJam pra qualquer um entrar, mostrando só o que está tocando e quantas pessoas tem (nenhum nome; no jogo, nem a música). Se tiver senha, aparece com 🔒 e quem chegar ainda precisa dela
- **💾 Playlists salvas**: na aba Playlists dá pra salvar a fila, as tocadas ou as favoritas com um nome e, outro dia, pôr tudo na fila com um toque (até 40 playlists de 200 músicas, salvas no aparelho; músicas que saíram do ar são puladas)
- **🎨 Cores**: vermelho é sempre ação, creme é sempre ligado/selecionado, âmbar é aviso e roxo é erro. A paleta fica no topo do style.css, com contraste conferido (WCAG) e estados que não se confundem no daltonismo e ainda têm formas diferentes (cheio, anel, gota, losango, traço)
- **📷 Fotos e GIFs no chat**: pelo 📷, colando (Ctrl+V) ou arrastando pro chat. A foto é reduzida no aparelho (até 1280px, o que também tira a localização do arquivo); GIF vai inteiro, até 2 MB. Até 5 por minuto por pessoa. Ficam só na memória do servidor e somem com a mensagem, a sala ou um reinício
- **📊 Retrospectiva da jam**: na aba Tocadas, um resumo com o tempo de música, a mais curtida, quem mais adicionou e os artistas da noite. Dá pra compartilhar como imagem (feita no próprio aparelho). Zera quando a sala fica vazia por 30 min ou o servidor reinicia
- **👤 Meu perfil**: tempo ouvindo, jams, músicas adicionadas, reações, artistas mais ouvidos e salas recentes. Fica só no aparelho, nada vai pro servidor
- **Timeout por votação ⏳**: na lista de pessoas, o ⏳ ao lado de alguém abre uma votação de 1 minuto pra dar 5 min de timeout. Passa com a maioria de quem pode votar (precisa de pelo menos 3 pessoas na sala; uma votação por vez). Quem leva timeout continua ouvindo, mas não mexe na fila, nos controles, no chat nem nas reações. Vale pelo aparelho, então sair e entrar de novo não adianta (só uma aba anônima escaparia)
- **Jogo "Adivinha a Música" 🎮**: no botão 🎮 da fila. Cada rodada (até 10) é a próxima música da fila, tocando a partir de ~30% com o vídeo e o nome escondidos. Quem escrever o nome certo no chat primeiro ganha 3, 2 ou 1 ponto (quanto mais rápido, mais pontos), com tolerância a erro de digitação. Chute quase certo avisa "Quase!" só pra quem chutou. Placar ao vivo e final no chat. Durante o jogo não dá pra pular nem avançar
- **Modo telão 📺**: tela cheia pra TV ou notebook na festa, com o vídeo grande, o que está tocando, as próximas 5 e um **QR code** pra galera entrar apontando a câmera (o QR é gerado no próprio servidor). Botão 📺 no topo ou tecla T; Esc sai
- **Chat turbinado 💬**: passe o mouse (ou toque, no celular) numa mensagem pra **responder** (↩, aparece a citação) ou **reagir** com 👍 😂 ❤️ 🔥 😮 😢. **@nome** chama alguém: destaca a mensagem pra pessoa, avisa se ela estiver em outra aba e mostra o contador no título da aba. Digitando @ aparecem as sugestões (Tab ou Enter completa)
- **Dedicar música 🎁**: o botão 🎁 ao lado de Adicionar escolhe pra quem vai a próxima música. Aparece "🎁 para Beto" na fila e, quando tocar, o chat avisa e a pessoa recebe um aviso
- **Abrir/copiar lista**: nas abas Tocadas e Favoritas, "▶ Abrir no YouTube" abre todas numa playlist do YouTube (até 50; de lá dá pra salvar na sua conta) e "📋 Copiar lista" copia nomes e links pra mandar no WhatsApp/Discord
- **Atalhos de teclado ⌨️** (PC): Espaço toca/pausa, N pula, M mudo, L letra, F favorita, T telão, ? mostra a lista
- **Fila justa ⚖️**: intercala as músicas de cada pessoa (Ana, Beto, Ana, Beto…) para ninguém dominar a fila
- **Rádio 📻**: quando a fila acaba, entram sozinhas músicas do mesmo artista de algo que a galera colocou. As músicas que alguém adiciona passam na frente das do rádio. Precisa da chave da API (cada busca gasta ~100 unidades e fica guardada por 6h)
- **Letra sincronizada 🎤**: a letra rola junto com a música, tipo karaokê, por cima do vídeo. Vem do [lrclib.net](https://lrclib.net) (grátis, sem chave). Se a letra estiver adiantada ou atrasada, os botões −0,5s/+0,5s ajustam só para você. Nem toda música tem letra lá
- **Mini player no celular**: quando você rola a fila ou o chat e o vídeo sai da tela, aparece uma barrinha embaixo com play/pause, pular e o progresso
- **Favoritas ❤️**: toque no coração ao lado da música para guardar. Ficam salvas no aparelho e servem em qualquer jam
- Nome da música na aba do navegador e capa e controles (play/pause/pular) na central de mídia do PC e do celular, quando o navegador suporta
- Botão de embaralhar e duração de cada música e da fila toda
- Prévia bonita do link no WhatsApp/Discord, mostrando o que está tocando na sala
- Busca por nome e **importar playlist** (colando o link `youtube.com/playlist?list=...`, até 200 músicas). Os dois precisam de uma chave da API do YouTube

## No celular (vira app)

O site se ajusta ao celular. Embaixo do player ficam as abas **Fila | Chat**, com um contador de mensagens novas.

Também dá para **instalar como app**, com ícone na tela inicial e abrindo em tela cheia:

- **Android (Chrome, Edge, Brave):** toque em **📲 Instalar**, na tela inicial ou no topo da sala.
- **iPhone (Safari):** a Apple não deixa o site abrir a instalação. O botão **📲** mostra o passo a passo: Compartilhar → **Adicionar à Tela de Início**.

Arquivos envolvidos: `public/manifest.webmanifest`, `public/sw.js` (service worker que busca a rede primeiro, então nunca fica preso numa versão velha) e `public/icons/`.

No celular, o som do YouTube costuma parar quando a tela bloqueia ou quando você troca de app. Isso é uma limitação do próprio YouTube.

## Rodando

```bash
npm install
npm start
```

Abra http://localhost:3000, digite seu nome e clique em **Criar uma jam**. Depois é só clicar em **Copiar convite** e mandar o link.

## Como seus amigos acessam

`localhost` só funciona no seu computador. Para os amigos entrarem:

| Situação | O que fazer |
|---|---|
| **Mesma rede Wi-Fi** | Descubra seu IP (`ipconfig` → "Endereço IPv4", ex. `192.168.0.15`) e mande `http://192.168.0.15:3000/room/CODIGO`. Talvez o Firewall do Windows peça para liberar o Node. |
| **Pela internet, rápido** | Use um túnel. Com o [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/): `cloudflared tunnel --url http://localhost:3000`. Ele gera um link `https://….trycloudflare.com` para compartilhar. O [ngrok](https://ngrok.com) também serve. |
| **Sempre no ar** | Publique em um serviço como Render, Railway ou Fly.io. Comando de start: `npm start`. A porta vem da variável `PORT`. |

## Busca por nome (opcional)

Sem configurar nada, você adiciona músicas colando o link do YouTube. Para pesquisar pelo nome:

1. Crie uma chave da **YouTube Data API v3** no [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com).
2. Inicie o servidor com ela:
   ```powershell
   $env:YOUTUBE_API_KEY="sua-chave"; npm start
   ```

A cota grátis (10.000 unidades por dia) dá cerca de 100 buscas. Adicionar um vídeo custa 1 unidade, e importar uma playlist custa umas 2 unidades a cada 50 músicas.

## Como a sincronia funciona

- O **servidor** é quem manda. Para cada sala ele guarda a música atual, se está tocando e a posição num instante do relógio dele.
- Cada navegador mede a diferença entre o próprio relógio e o do servidor, no estilo NTP. Com isso calcula onde a música *deveria* estar agora.
- Cada música nova (e cada play ou avanço) é **agendada** para começar alguns instantes depois. Assim todo mundo carrega antes e começa no mesmo momento.
- 4 vezes por segundo o navegador compara o player com essa posição. Diferenças pequenas (acima de 40ms; 80ms no celular) são corrigidas acelerando ou desacelerando 5–10%, o que não dá para ouvir. Só quando passa de 1 segundo (1,5s no celular) ele pula direto para o ponto certo. Se acabou de pular e atrasou de novo (internet ruim), ele alcança acelerando em vez de pular outra vez.
- Os controles do YouTube ficam escondidos e todo comando (play, pause, avançar) passa pelo servidor. Por isso ninguém sai de sincronia sem querer.
- Quando a música acaba, o próximo item da fila começa para todos.

## Publicado no Render

O `render.yaml` já descreve o serviço (plano grátis, região Virginia). Para criar: **New + → Blueprint**, escolha este repositório e preencha `YOUTUBE_API_KEY`. Pra publicar uma versão nova: **Manual Deploy → Deploy latest commit** (reinicia o servidor, então avise quem estiver ouvindo).

No plano grátis, depois de 15 minutos sem ninguém o servidor dorme, e o primeiro acesso demora cerca de 1 minuto.

## Limitações

- Alguns vídeos (vários clipes oficiais de gravadoras) não permitem tocar fora do YouTube. Quem tiver o erro recebe um aviso. A música só é pulada se **todo mundo** da sala tiver o erro, e aí ela entra em `blocked.json` e some da busca. Assim, um navegador com problema (ex.: Brave com Shields) não pula a música para os outros.
- O navegador pode bloquear som automático. Se aparecer **"🔊 Clique para entrar no som"**, é só clicar.
- As salas ficam na memória. Se o servidor reiniciar com gente conectada (ex.: nova versão), o primeiro que reconectar devolve a fila e a música para a sala. Salas vazias são apagadas depois de 30 minutos.
- No Render grátis o disco é temporário, então `blocked.json` zera quando o servidor reinicia.
- Limites contra abuso: 5 mensagens a cada 5s, 8 músicas a cada 10s, 50 pessoas por sala e 500 salas.
- **✨ Tocar parecidas**: o ✨ ao lado da música que está tocando (e nas abas Tocadas e Favoritas) põe no fim da fila 5 músicas do mesmo artista/estilo, sem repetir o que já tocou nem outra versão da mesma música (ao vivo, tradução, karaokê…). Até 3 pedidos por minuto por pessoa. Precisa da busca ligada (chave da API).
- **☀️ Tela ligada**: o botão ☀️ nos controles impede a tela de apagar enquanto a jam está aberta (fica lembrado no aparelho). O modo telão já segura a tela sozinho.
- No celular, o YouTube/navegador costuma pausar o vídeo quando a tela bloqueia ou você sai da aba. **No Brave dá pra continuar tocando**: Configurações → Mídia → ligar "Áudio em segundo plano" (o TrueJam mostra essa dica uma vez quando percebe que o som parou). Se mesmo assim parar, o ▶ da tela de bloqueio volta o som só no seu aparelho, já no ponto da sala, e o ⏸ de lá não pausa a sala de ninguém quando o seu som já estava parado. Ao voltar pra aba, sincroniza na hora.
- Sem travas ligadas, todo mundo na sala controla tudo (menos pular, que é por votação). Quem tem a coroa 👑 pode travar no ⚙️.

## Testes

```bash
npm test                  # tudo, uns 3 minutos
node --test test/chat.test.js   # só um
npm run test:youtube      # com o YouTube de verdade (precisa da chave no .env)
```

Cada arquivo em `test/` sobe o próprio servidor e abre um navegador de verdade (Chrome, Brave ou Edge; se não achar, diga onde está em `CHROME_PATH`). Várias pessoas entram na mesma sala e o teste confere o que cada uma vê: sincronia, fila, votações, senha, chat, jogo, celular, contraste das cores e queda do servidor.

No `npm test` o YouTube é de mentira: um player falso no navegador e respostas prontas no servidor (`test/apoio/`). Por isso ele roda sem internet, sem chave e sem gastar cota, e também no GitHub a cada push. As imagens das telas ficam em `test/imagens/`.

## Estrutura

```
server.js          servidor Express + Socket.IO (salas, fila, sincronia, busca)
public/index.html  páginas (inicial e sala)
public/app.js      cliente: player do YouTube, sincronia, fila, chat
public/style.css   visual
public/fx.js       animações e efeitos
test/              testes (test/apoio é a base deles)
```
