// Base dos testes: cada arquivo .test.js sobe o próprio servidor (numa porta livre) e o próprio navegador.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const socket = require('socket.io-client');
const { FIXAS } = require('./catalogo');
const playerFalso = require('./player-falso');

const ROOT = path.join(__dirname, '..', '..');
const REAL = process.env.YOUTUBE_REAL === '1'; // npm run test:youtube
const OUT = path.join(ROOT, 'test', 'imagens');
fs.mkdirSync(OUT, { recursive: true });

// ---------- endereço do servidor ----------
const PORT = Number(execFileSync(process.execPath, ['-e', 'const s=require("net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})']));
const BASE = `http://localhost:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const call = (s, ev, d) => new Promise((r) => s.emit(ev, d, r));
async function waitFor(fn, ms = 15000) {
  for (const fim = Date.now() + ms; Date.now() < fim; await sleep(100)) if (await fn()) return true;
  return false;
}

// Uma pessoa de mentira na sala, só com o socket (fecha sozinha no fim)
const sockets = [];
const io = (url = BASE, opts = {}) => {
  const s = socket.io(url, { forceNew: true, ...opts });
  sockets.push(s);
  return s;
};

// Desiste depois de um tempo, pra um navegador travado não segurar os testes pra sempre
const limite = (promessa, ms, msg) => {
  let t;
  return Promise.race([promessa, new Promise((_, nao) => { t = setTimeout(() => nao(new Error(msg())), ms); })]).finally(() => clearTimeout(t));
};
// Espera as animações com fim terminarem (as que giram pra sempre não contam)
const parado = (p) => p.evaluate(() => Promise.all(document.getAnimations()
  .filter((a) => a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {}))));

// ---------- navegador ----------
function acharNavegador() {
  const { CHROME_PATH, ProgramFiles, LOCALAPPDATA } = process.env;
  const win = ['Google/Chrome/Application/chrome.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe', 'Microsoft/Edge/Application/msedge.exe'];
  const lista = [
    CHROME_PATH,
    ...[ProgramFiles, process.env['ProgramFiles(x86)'], LOCALAPPDATA].filter(Boolean).flatMap((d) => win.map((w) => path.join(d, w))),
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/brave-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  ];
  const achou = lista.find((f) => f && fs.existsSync(f));
  if (!achou) throw new Error('Não achei Chrome, Brave nem Edge. Diga onde está em CHROME_PATH.');
  return achou;
}

// Um conjunto de testes. Dentro dele, ok(condição, mensagem) confere uma coisa e segue em frente.
// opcoes.consts troca constantes do server.js; opcoes.trocas troca trechos; opcoes.falso = só roda com o player falso.
function suite(nome, opcoes, fn) {
  const { consts = {}, trocas = [], falso = false } = opcoes;
  test(nome, { timeout: 180000, skip: falso && REAL && 'precisa do player falso' }, async (t) => {
    const checagens = [];
    const abertos = { navegadores: [], paginas: [] };
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'truejam-teste-'));
    const ok = (certo, msg) => checagens.push([Boolean(certo), msg]);

    // ---------- servidor ----------
    let srv = null;
    let saida = '';
    const servidor = {
      async start() {
        const env = {
          ...process.env,
          PORT: String(PORT),
          TRUEJAM_TESTE: JSON.stringify({ arquivo: path.join(ROOT, 'server.js'), pasta, consts, trocas, real: REAL }),
          YOUTUBE_API_KEY: REAL ? chaveReal() : 'chave-de-teste',
        };
        // roda de outra pasta, então o .env do projeto não é lido
        srv = spawn(process.execPath, ['--require', path.join(__dirname, 'servidor-falso.js'), path.join(ROOT, 'server.js')], { cwd: pasta, env });
        srv.stdout.on('data', (d) => { saida += d; });
        srv.stderr.on('data', (d) => { saida += d; });
        const subiu = await waitFor(() => srv.exitCode !== null || fetch(BASE).then((r) => r.ok, () => false), 20000);
        if (!subiu || srv.exitCode !== null) throw new Error(`o servidor não subiu:\n${saida}`);
      },
      async stop() {
        if (!srv || srv.exitCode !== null || srv.signalCode) return;
        const saiu = new Promise((r) => srv.once('exit', r));
        srv.kill();
        await saiu;
      },
    };

    // ---------- navegador e páginas ----------
    const preparar = (dono) => {
      const nova = dono.newPage.bind(dono);
      dono.newPage = async () => {
        const p = await nova();
        abertos.paginas.push(p);
        // clica só depois que a tela para de se mexer (janela abrindo, botão deslizando)
        const clicar = p.click.bind(p);
        p.click = async (...a) => { await limite(parado(p), 1500, () => 'ainda se mexendo').catch(() => {}); return clicar(...a); };
        p.on('pageerror', (e) => ok(false, `erro na página: ${e.message}`));
        if (!REAL) await p.evaluateOnNewDocument(playerFalso, Object.fromEntries(FIXAS.map((m) => [m.id, m.duration])));
        return p;
      };
      return dono;
    };
    const launch = async () => {
      const args = ['--mute-audio', '--autoplay-policy=no-user-gesture-required'];
      if (!REAL) args.push('--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'); // nada sai pra internet
      if (process.env.CI) args.push('--no-sandbox');
      const b = preparar(await puppeteer.launch({ executablePath: acharNavegador(), headless: true, args }));
      const contexto = b.createBrowserContext.bind(b);
      b.createBrowserContext = async () => preparar(await contexto());
      abertos.navegadores.push(b);
      return b;
    };
    let erro = null;
    try {
      await servidor.start();
      const b = opcoes.navegador === false ? null : await launch();
      await limite(fn({ ok, launch, servidor, b }), 120000, () => `travou em 2 minutos, depois de: ${checagens.at(-1)?.[1] || 'nada'}`);
    } catch (e) {
      erro = e;
    }
    if (erro || checagens.some(([certo]) => !certo)) {
      for (const [i, p] of abertos.paginas.entries()) {
        if (!p.isClosed()) await limite(p.screenshot({ path: path.join(OUT, `falha-${path.basename(require.main.filename, '.test.js')}-${i + 1}.png`) }), 5000, () => 'demorou').catch(() => {});
      }
    }
    sockets.forEach((s) => s.close());
    await Promise.all(abertos.navegadores.map((b) => limite(b.close(), 5000, () => 'demorou').catch(() => b.process()?.kill())));
    await servidor.stop();
    fs.rmSync(pasta, { recursive: true, force: true });

    for (const [certo, msg] of checagens) await t.test(msg, () => assert.ok(certo, msg));
    if (erro) throw erro;
    assert.ok(checagens.length, 'nenhuma checagem rodou');
  });
}

function chaveReal() {
  try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {}
  if (!process.env.YOUTUBE_API_KEY) throw new Error('test:youtube precisa da YOUTUBE_API_KEY no .env');
  return process.env.YOUTUBE_API_KEY;
}

module.exports = { suite, sleep, call, io, waitFor, parado, BASE, ROOT, OUT, REAL, devices: puppeteer.KnownDevices };
