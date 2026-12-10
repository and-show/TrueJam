# 🎧 TrueJam

Ouça músicas do YouTube com seus amigos, todo mundo no mesmo segundo, tipo uma Jam do Spotify.

- Salas com link de convite
- Fila compartilhada: qualquer um adiciona, remove ou toca agora
- Play, pause, pular e avançar valem para todo mundo
- Chat e lista de quem está na sala
- Busca por nome (opcional, precisa de uma chave da API do YouTube)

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

A cota grátis dá cerca de 100 buscas por dia.

## Como a sincronia funciona

- O **servidor** é quem manda. Para cada sala ele guarda a música atual, se está tocando e a posição num instante do relógio dele.
- Cada navegador mede a diferença entre o próprio relógio e o do servidor, no estilo NTP. Com isso calcula onde a música *deveria* estar agora.
- Uma vez por segundo o navegador compara o player com essa posição. Se a diferença passar de 1 segundo, ele corrige.
- Os controles do YouTube ficam escondidos e todo comando (play, pause, avançar) passa pelo servidor. Por isso ninguém sai de sincronia sem querer.
- Quando a música acaba, o próximo item da fila começa para todos.

## Limitações

- Alguns vídeos (vários clipes oficiais de gravadoras) não permitem tocar fora do YouTube. Esses são pulados automaticamente.
- O navegador pode bloquear som automático. Se aparecer **"🔊 Clique para entrar no som"**, é só clicar.
- As salas ficam na memória: se o servidor reiniciar, elas somem. Salas vazias são apagadas depois de 30 minutos.
- Todo mundo na sala controla tudo. Não existe "dono" da sala.

## Estrutura

```
server.js          servidor Express + Socket.IO (salas, fila, sincronia, busca)
public/index.html  páginas (inicial e sala)
public/app.js      cliente: player do YouTube, sincronia, fila, chat
public/style.css   visual
```
