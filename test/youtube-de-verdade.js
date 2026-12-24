// npm run test:youtube → roda os mesmos testes com o YouTube, a busca e as letras de verdade.
// Precisa de internet e da YOUTUBE_API_KEY no .env, e gasta algumas das 100 buscas do dia.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const arquivos = process.argv.slice(2).length ? process.argv.slice(2)
  : fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).map((f) => path.join(__dirname, f));
const r = spawnSync(process.execPath, ['--test', '--test-concurrency=3', ...arquivos], { stdio: 'inherit', env: { ...process.env, YOUTUBE_REAL: '1' } });
process.exit(r.status ?? 1);
