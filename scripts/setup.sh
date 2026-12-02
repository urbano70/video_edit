#!/usr/bin/env bash
# Instala as ferramentas do fluxo de edição. Idempotente: pode rodar quantas vezes quiser.
#   - yt-dlp (baixar vídeos de links)
#   - whisper.cpp + modelo (transcrição local, sem chave de API)
#   - dependências do Remotion (legendas animadas e composição final)
# FFmpeg/ffprobe e Python 3.10+ precisam já estar instalados.
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
CACHE="${VIDEO_EDIT_CACHE:-$HOME/.cache/video_edit}"
WHISPER_DIR="$CACHE/whisper.cpp"
MODELO="${WHISPER_MODELO:-large-v3-turbo-q5_0}"

passo() { printf '\n==> %s\n' "$*"; }

passo "Verificando ffmpeg, ffprobe e python3"
for bin in ffmpeg ffprobe python3; do
  command -v "$bin" >/dev/null || { echo "Faltando: $bin. Instale antes de continuar."; exit 1; }
done

passo "yt-dlp"
if ! command -v yt-dlp >/dev/null; then
  python3 -m pip install -q -U "yt-dlp[default,curl-cffi]"
fi
yt-dlp --version

passo "whisper.cpp"
mkdir -p "$CACHE"
if [ ! -x "$WHISPER_DIR/build/bin/whisper-cli" ]; then
  if [ ! -d "$WHISPER_DIR/.git" ]; then
    git clone --depth 1 https://github.com/ggml-org/whisper.cpp "$WHISPER_DIR"
  fi
  cmake -S "$WHISPER_DIR" -B "$WHISPER_DIR/build" -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_SHARED_LIBS=OFF -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF >/dev/null
  cmake --build "$WHISPER_DIR/build" -j"$(nproc 2>/dev/null || echo 4)" --config Release --target whisper-cli
fi
"$WHISPER_DIR/build/bin/whisper-cli" --help >/dev/null 2>&1 && echo "whisper-cli ok"

passo "Modelo do Whisper ($MODELO)"
if [ ! -s "$WHISPER_DIR/models/ggml-$MODELO.bin" ]; then
  bash "$WHISPER_DIR/models/download-ggml-model.sh" "$MODELO"
fi
ls -lh "$WHISPER_DIR/models/ggml-$MODELO.bin"

passo "Remotion (npm)"
cd "$RAIZ/remotion"
if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

passo "Pronto. Teste com: python3 scripts/editar.py Brutos/SEU_VIDEO.mp4"
