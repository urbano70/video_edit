// Renderiza um plano de edição: node render.mjs <plano.json> <saida.mp4>
// O vídeo de entrada indicado no plano (caminho absoluto em "videoOrigem") é ligado em public/.
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const [planoArq, saida] = process.argv.slice(2);
if (!planoArq || !saida) {
  console.error('uso: node render.mjs <plano.json> <saida.mp4>');
  process.exit(2);
}

const plano = JSON.parse(fs.readFileSync(planoArq, 'utf8'));
const publico = path.join(aqui, 'public');
fs.mkdirSync(publico, { recursive: true });

// Arquivos usados pela composição precisam estar em public/: o vídeo e as fontes da marca.
const raiz = path.resolve(aqui, '..');
const ligar = (origem, nome) => {
  origem = path.isAbsolute(origem) ? origem : path.join(raiz, origem);
  const destino = path.join(publico, nome);
  fs.rmSync(destino, { force: true });
  // O bundler não segue links simbólicos: usa hardlink (instantâneo) ou, se não der, copia.
  try {
    fs.linkSync(path.resolve(origem), destino);
  } catch {
    fs.copyFileSync(path.resolve(origem), destino);
  }
};
if (plano.videoOrigem) ligar(plano.videoOrigem, plano.video);
for (const f of plano.estilo?.fontesArquivos ?? []) {
  if (f.origem) ligar(f.origem, f.arquivo);
}
if (plano.musica?.origem) ligar(plano.musica.origem, plano.musica.arquivo);
if (plano.logo && plano.logoOrigem) ligar(plano.logoOrigem, plano.logo);
if (plano.estilo?.logo && plano.estilo?.logoOrigem) ligar(plano.estilo.logoOrigem, plano.estilo.logo);

// Navegador: variável REMOTION_BROWSER, o Chromium pré-instalado da sessão na nuvem, ou o padrão do Remotion.
const candidatos = [
  process.env.REMOTION_BROWSER,
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
].filter(Boolean);
const browserExecutable = candidatos.find((c) => fs.existsSync(c)) ?? null;

const serveUrl = await bundle({ entryPoint: path.join(aqui, 'src/index.ts'), publicDir: publico });
const composition = await selectComposition({ serveUrl, id: plano.composicao ?? 'VideoEditado', inputProps: plano, browserExecutable, logLevel: 'error' });

let ultimo = -1;
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  crf: 18,
  outputLocation: saida,
  inputProps: plano,
  browserExecutable,
  logLevel: 'error',
  concurrency: Math.max(1, Math.min(4, os.cpus().length)),
  onProgress: ({ progress }) => {
    const p = Math.floor(progress * 10);
    if (p !== ultimo) {
      ultimo = p;
      process.stdout.write(`[remotion] ${p * 10}%\n`);
    }
  },
});
console.log(`[remotion] pronto: ${saida}`);
