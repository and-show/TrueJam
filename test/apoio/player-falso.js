// Player do YouTube de mentira. Roda dentro da página, antes do app.js, e imita a parte da API que o TrueJam usa:
// carrega com um atraso, avisa as mudanças de estado, anda no tempo certo e acelera ou desacelera.
// Nos testes, window.__player deixa fingir que o celular bloqueou o som (__player.bloquear(true)).
module.exports = function playerFalso(duracoes) {
  if (window !== window.top) return;
  const S = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  const CARREGAR_MS = 250;

  class Player {
    constructor(id, { events = {} } = {}) {
      this.eventos = events;
      this.estado = S.UNSTARTED;
      this.pos = 0; // segundos no instante "desde"
      this.desde = 0;
      this.vel = 1;
      this.bloqueado = false;
      window.__player = this;
      const el = document.getElementById(id);
      const tela = document.createElement('div');
      tela.id = id;
      tela.style.background = 'linear-gradient(135deg, #444, #111)';
      el.replaceWith(tela);
      setTimeout(() => events.onReady?.({ target: this }), 50);
      setInterval(() => {
        if (this.estado === S.PLAYING && this.getCurrentTime() >= this.getDuration()) this.mudar(S.ENDED);
      }, 100);
    }

    mudar(estado) {
      this.pos = this.getCurrentTime();
      this.desde = performance.now();
      if (this.estado === estado) return;
      this.estado = estado;
      setTimeout(() => this.eventos.onStateChange?.({ target: this, data: estado }), 0);
    }

    bloquear(sim) {
      this.bloqueado = sim;
      if (sim && this.estado !== S.UNSTARTED) { clearTimeout(this.carga); this.mudar(S.PAUSED); }
    }

    carregar(depois) {
      clearTimeout(this.carga);
      this.mudar(S.BUFFERING);
      this.carga = setTimeout(() => this.mudar(depois), CARREGAR_MS);
    }

    loadVideoById({ videoId, startSeconds = 0 }) {
      this.estado = S.UNSTARTED;
      this.video = videoId;
      this.pos = startSeconds;
      if (!this.bloqueado) this.carregar(S.PLAYING);
    }
    cueVideoById({ videoId, startSeconds = 0 }) {
      clearTimeout(this.carga);
      this.estado = S.UNSTARTED;
      this.video = videoId;
      this.pos = startSeconds;
      this.mudar(S.CUED);
    }
    playVideo() {
      if (this.bloqueado || !this.video || this.estado === S.PLAYING || this.estado === S.BUFFERING) return;
      if (this.estado === S.PAUSED) this.mudar(S.PLAYING);
      else this.carregar(S.PLAYING);
    }
    pauseVideo() { clearTimeout(this.carga); this.mudar(S.PAUSED); }
    stopVideo() { clearTimeout(this.carga); this.video = null; this.pos = 0; this.mudar(S.UNSTARTED); }
    seekTo(s) {
      const tocava = this.estado === S.PLAYING || this.estado === S.BUFFERING || this.estado === S.ENDED;
      this.pos = s;
      this.desde = performance.now();
      if (tocava && !this.bloqueado) this.carregar(S.PLAYING);
    }
    getCurrentTime() {
      const andou = this.estado === S.PLAYING ? ((performance.now() - this.desde) / 1000) * this.vel : 0;
      return Math.min(this.pos + andou, this.getDuration() || Infinity);
    }
    getDuration() { return this.video ? duracoes[this.video] || 200 : 0; }
    getPlayerState() { return this.estado; }
    setPlaybackRate(v) { this.pos = this.getCurrentTime(); this.desde = performance.now(); this.vel = v; }
    setVolume() {}
    mute() {}
    unMute() {}
  }

  window.YT = { Player, PlayerState: S };
  // o app põe a função aqui e espera o script do YouTube chamar
  Object.defineProperty(window, 'onYouTubeIframeAPIReady', { set: (pronto) => setTimeout(pronto, 30) });
};
