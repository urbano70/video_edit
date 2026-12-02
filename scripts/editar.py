#!/usr/bin/env python3
"""Edita um vídeo bruto seguindo Estilo/estilo.json.

Etapas (cada uma grava em Trabalho/<nome>/ e pode ser repetida isoladamente):
  1. cortes    - remove silêncios e normaliza o volume (ffmpeg)
  2. legendas  - transcreve com whisper.cpp, palavra por palavra
  3. plano     - monta o plano de edição (legendas, zooms, título, CTA, estilo)
  4. render    - renderiza com Remotion em Final/<nome>_final.mp4

Exemplos:
  python3 scripts/editar.py Brutos/video.mp4
  python3 scripts/editar.py Brutos/video.mp4 --formato 1080x1350 --cta "Comenta VÍDEO"
  python3 scripts/editar.py Brutos/video.mp4 --zoom 3.2-5.0:1.2 --zoom 9-10.5
  python3 scripts/editar.py Brutos/video.mp4 --ate plano      # para antes de renderizar
  python3 scripts/editar.py Brutos/video.mp4 --desde render   # reaproveita o plano editado à mão
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get('VIDEO_EDIT_CACHE', Path.home() / '.cache' / 'video_edit'))
WHISPER_DIR = CACHE / 'whisper.cpp'
ETAPAS = ['cortes', 'legendas', 'plano', 'render']


def log(msg: str) -> None:
    print(f'[editar] {msg}', flush=True)


def rodar(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        sys.exit(f'Falhou: {" ".join(map(str, cmd[:4]))} ...\n{r.stderr[-2000:]}')
    return r


def sondar(video: Path) -> dict:
    r = rodar(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', str(video)])
    info = json.loads(r.stdout)
    v = next(s for s in info['streams'] if s['codec_type'] == 'video')
    num, den = (v.get('avg_frame_rate') or '30/1').split('/')
    return {
        'duracao': float(info['format']['duration']),
        'largura': int(v['width']),
        'altura': int(v['height']),
        'fps': float(num) / float(den or 1) if float(den or 1) else 30.0,
        'tem_audio': any(s['codec_type'] == 'audio' for s in info['streams']),
    }


def carregar_estilo() -> dict:
    arq = RAIZ / 'Estilo' / 'estilo.json'
    return json.loads(arq.read_text(encoding='utf-8'))


# ---------------------------------------------------------------- 1. cortes
def trechos_com_fala(video: Path, duracao: float, limiar: str, minimo: float, margem: float) -> list[tuple[float, float]]:
    r = subprocess.run(
        ['ffmpeg', '-hide_banner', '-nostats', '-i', str(video), '-vn', '-af',
         f'silencedetect=noise={limiar}:d={minimo}', '-f', 'null', '-'],
        capture_output=True, text=True,
    )
    inicios = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', r.stderr)]
    fins = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r.stderr)]
    silencios = list(zip(inicios, fins + [duracao] * (len(inicios) - len(fins))))
    trechos, cursor = [], 0.0
    for ini, fim in silencios:
        a, b = cursor, min(duracao, max(0.0, ini) + margem)
        if b - a > 0.05:
            trechos.append((a, b))
        cursor = max(cursor, fim - margem)
    if duracao - cursor > 0.05:
        trechos.append((cursor, duracao))
    return trechos or [(0.0, duracao)]


def etapa_cortes(entrada: Path, trab: Path, estilo: dict, args) -> Path:
    saida = trab / 'cortado.mp4'
    info = sondar(entrada)
    filtros_v, filtros_a = [], []
    if args.sem_cortes or not estilo.get('cortarSilencios', True) or not info['tem_audio']:
        trechos = [(0.0, info['duracao'])]
    else:
        trechos = trechos_com_fala(entrada, info['duracao'], estilo.get('limiarSilencio', '-35dB'),
                                   float(estilo.get('silencioMinimo', 0.45)), float(estilo.get('margem', 0.12)))
    if len(trechos) > 1 or trechos[0] != (0.0, info['duracao']):
        cond = '+'.join(f'between(t,{a:.3f},{b:.3f})' for a, b in trechos)
        filtros_v.append(f"select='{cond}',setpts=N/FRAME_RATE/TB")
        filtros_a.append(f"aselect='{cond}',asetpts=N/SR/TB")
    if estilo.get('normalizarAudio', True) and info['tem_audio']:
        filtros_a.append('loudnorm=I=-14:TP=-1.5:LRA=11')
    cmd = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(entrada)]
    if filtros_v:
        cmd += ['-vf', ','.join(filtros_v)]
    if filtros_a:
        cmd += ['-af', ','.join(filtros_a)]
    cmd += ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', str(saida)]
    rodar(cmd)
    cortado = sum(b - a for a, b in trechos)
    (trab / 'cortes.json').write_text(json.dumps({'trechos_mantidos': trechos}, indent=2), encoding='utf-8')
    log(f'cortes: {len(trechos)} trecho(s) mantido(s); {info["duracao"]:.1f}s -> {cortado:.1f}s')
    return saida


# ---------------------------------------------------------------- 2. legendas
def etapa_legendas(video: Path, trab: Path, estilo: dict, args) -> Path:
    cli = WHISPER_DIR / 'build' / 'bin' / 'whisper-cli'
    modelo = WHISPER_DIR / 'models' / f'ggml-{os.environ.get("WHISPER_MODELO", "large-v3-turbo-q5_0")}.bin'
    if not cli.exists() or not modelo.exists():
        sys.exit('whisper.cpp não encontrado. Rode: bash scripts/setup.sh')
    wav = trab / 'audio.wav'
    rodar(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(video), '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', str(wav)])
    vocab = RAIZ / 'Estilo' / 'vocabulario.txt'
    prompt = ' '.join(l.strip() for l in vocab.read_text(encoding='utf-8').splitlines()
                      if l.strip() and not l.startswith('#')) if vocab.exists() else ''
    base = trab / 'whisper'
    cmd = [str(cli), '-m', str(modelo), '-f', str(wav), '-l', estilo.get('idioma', 'pt'),
           '-t', str(os.cpu_count() or 4), '-ml', '1', '-sow', '-oj', '-of', str(base), '-np']
    if prompt:
        cmd += ['--prompt', prompt]
    log('legendas: transcrevendo com whisper.cpp...')
    rodar(cmd)
    dados = json.loads(base.with_suffix('.json').read_text(encoding='utf-8'))
    palavras = []
    for seg in dados.get('transcription', []):
        texto = seg['text'].strip()
        if not texto or texto.startswith('['):
            continue
        ini, fim = seg['offsets']['from'] / 1000, seg['offsets']['to'] / 1000
        if palavras and not re.match(r'\w', texto):  # pontuação solta: cola na palavra anterior
            palavras[-1]['texto'] += texto
            continue
        palavras.append({'inicio': round(ini, 3), 'fim': round(max(fim, ini + 0.05), 3), 'texto': texto})
    saida = trab / 'palavras.json'
    saida.write_text(json.dumps(palavras, ensure_ascii=False, indent=1), encoding='utf-8')
    escrever_srt(palavras, trab / 'legenda.srt')
    wav.unlink(missing_ok=True)
    log(f'legendas: {len(palavras)} palavras -> {saida.relative_to(RAIZ)} (revise/corrija à vontade)')
    return saida


def escrever_srt(palavras: list[dict], destino: Path, por_linha: int = 7) -> None:
    def ts(s: float) -> str:
        ms = int(round(s * 1000))
        return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'
    blocos = [palavras[i:i + por_linha] for i in range(0, len(palavras), por_linha)]
    linhas = []
    for n, b in enumerate(blocos, 1):
        linhas += [str(n), f'{ts(b[0]["inicio"])} --> {ts(b[-1]["fim"])}', ' '.join(p['texto'] for p in b), '']
    destino.write_text('\n'.join(linhas), encoding='utf-8')


# ---------------------------------------------------------------- 3. plano
def aplicar_substituicoes(palavras: list[dict], subs: dict[str, str]) -> list[dict]:
    """Corrige erros de transcrição que podem ocupar várias palavras ("Cloud Code" -> "Claude Code")."""
    def normal(s: str) -> str:
        return re.sub(r'[^\w]', '', s).lower()

    for errado, certo in subs.items():
        alvo, novo = [normal(w) for w in errado.split()], certo.split()
        n, i, saida = len(alvo), 0, []
        while i < len(palavras):
            trecho = palavras[i:i + n]
            if n and len(trecho) == n and [normal(p['texto']) for p in trecho] == alvo:
                pont = re.sub(r'^.*?([^\w]*)$', r'\1', trecho[-1]['texto'])  # mantém pontuação final
                if len(novo) == n:
                    saida += [{**p, 'texto': w} for p, w in zip(trecho, novo)]
                else:
                    saida.append({'inicio': trecho[0]['inicio'], 'fim': trecho[-1]['fim'], 'texto': certo})
                saida[-1]['texto'] += pont
                i += n
            else:
                saida.append(palavras[i])
                i += 1
        palavras = saida
    return palavras


def parse_zoom(texto: str) -> dict:
    m = re.fullmatch(r'([\d.]+)-([\d.]+)(?::([\d.]+))?', texto)
    if not m:
        sys.exit(f'--zoom inválido: {texto} (use INICIO-FIM ou INICIO-FIM:ESCALA, em segundos)')
    return {'inicio': float(m[1]), 'fim': float(m[2]), 'escala': float(m[3] or 1.15)}


def etapa_plano(video: Path, trab: Path, estilo: dict, args) -> Path:
    info = sondar(video)
    largura, altura = (int(x) for x in (args.formato or estilo.get('formato', '1080x1920')).split('x'))
    palavras_arq = trab / 'palavras.json'
    palavras = json.loads(palavras_arq.read_text(encoding='utf-8')) if palavras_arq.exists() else []
    palavras = aplicar_substituicoes(palavras, estilo.get('substituicoes') or {})
    escala = largura / 1080
    fontes = []
    for f in sorted((RAIZ / 'Estilo' / 'marca').glob('*.[ot]tf')):
        fontes.append({'familia': estilo['fonte'], 'arquivo': f'fonte_{f.name}', 'origem': str(f)})
    botao = args.cta if args.cta is not None else estilo.get('ctaPadrao', '')
    chamada = args.chamada_cta if args.chamada_cta is not None else estilo.get('chamadaCtaPadrao', '')
    marca = RAIZ / 'Estilo' / 'marca'
    logo = next((p for ext in ('png', 'webp', 'svg', 'jpg') for p in sorted(marca.glob(f'logo*.{ext}'))), None)
    musica = None
    if not args.sem_musica:
        if args.musica:
            musica = Path(args.musica).resolve()
        elif estilo.get('musicaPadrao'):
            musica = (RAIZ / estilo['musicaPadrao']).resolve()
        if musica and not musica.exists():
            sys.exit(f'Trilha não encontrada: {musica}')
    plano = {
        'video': 'entrada.mp4',
        'videoOrigem': str(video.resolve()),
        'largura': largura,
        'altura': altura,
        'fps': int(estilo.get('fps', 30)),
        'duracao': round(info['duracao'], 3),
        'legendas': [] if args.sem_legendas else palavras,
        'zooms': [parse_zoom(z) for z in args.zoom],
        'estilo': {
            'fonte': estilo['fonte'],
            'fontesArquivos': fontes,
            'pesoFonte': int(estilo.get('pesoFonte', 800)),
            'corFundo': estilo.get('corFundo', '#000000'),
            'vinheta': float(estilo.get('vinheta', 0)),
            'logo': f'logo{logo.suffix}' if logo else None,
            'logoOrigem': str(logo) if logo else None,
            'corTexto': estilo['corTexto'],
            'corDestaque': estilo['corDestaque'],
            'corContorno': estilo['corContorno'],
            'corFundoLegenda': estilo.get('corFundoLegenda') or None,
            'tamanhoLegenda': round(estilo['tamanhoLegenda'] * escala),
            'posicaoLegenda': estilo['posicaoLegenda'],
            'maiusculas': estilo.get('maiusculas', True),
            'palavrasPorTela': estilo.get('palavrasPorTela', 3),
            'corCta': estilo['corCta'],
            'corTextoCta': estilo['corTextoCta'],
        },
    }
    if args.titulo:
        plano['titulo'] = {'texto': args.titulo.replace('\\n', '\n'), 'duracao': args.duracao_titulo}
    if botao or chamada:
        plano['cta'] = {'chamada': (chamada or '').replace('\\n', '\n') or None, 'botao': botao or None, 'duracao': args.duracao_cta}
    if musica:
        plano['musica'] = {
            'arquivo': f'musica{musica.suffix}',
            'origem': str(musica),
            'volume': float(estilo.get('volumeMusica', 0.22)),
            'volumeSobreFala': float(estilo.get('volumeMusicaSobreFala', 0.07)),
        }
    saida = trab / 'plano.json'
    saida.write_text(json.dumps(plano, ensure_ascii=False, indent=1), encoding='utf-8')
    extras = [x for x, ok in [('título', args.titulo), ('CTA', 'cta' in plano), ('música', musica), ('logo', logo)] if ok]
    log(f'plano: {largura}x{altura}, {len(plano["legendas"])} palavras, {len(plano["zooms"])} zoom(s)'
        f'{", " + ", ".join(extras) if extras else ""} -> {saida.relative_to(RAIZ)}')
    return saida


# ---------------------------------------------------------------- 4. render
def etapa_render(trab: Path, nome: str) -> Path:
    remotion = RAIZ / 'remotion'
    if not (remotion / 'node_modules').exists():
        sys.exit('Dependências do Remotion ausentes. Rode: bash scripts/setup.sh')
    saida = RAIZ / 'Final' / f'{nome}_final.mp4'
    log('render: renderizando com Remotion (pode levar alguns minutos)...')
    r = subprocess.run(['node', 'render.mjs', str(trab / 'plano.json'), str(saida)], cwd=remotion)
    if r.returncode != 0:
        sys.exit('Render falhou (veja a saída acima).')
    log(f'pronto: {saida.relative_to(RAIZ)}')
    return saida


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('entrada', type=Path, help='vídeo bruto (normalmente em Brutos/)')
    ap.add_argument('--formato', help='LARGURAxALTURA, ex. 1080x1920 (Reels) ou 1080x1350 (feed)')
    ap.add_argument('--titulo', help='gancho nos primeiros segundos; *palavra* = destaque, \\n = nova linha')
    ap.add_argument('--duracao-titulo', type=float, default=2.5)
    ap.add_argument('--chamada-cta', help='frase grande do fechamento (vazio "" desliga a do estilo)')
    ap.add_argument('--cta', help='texto do botão do fechamento (vazio "" desliga o do estilo)')
    ap.add_argument('--duracao-cta', type=float, default=3.0)
    ap.add_argument('--musica', help='trilha de fundo (mp3/m4a/wav); padrão: musicaPadrao do estilo')
    ap.add_argument('--sem-musica', action='store_true')
    ap.add_argument('--zoom', action='append', default=[], help='INICIO-FIM[:ESCALA] em segundos do vídeo cortado')
    ap.add_argument('--sem-cortes', action='store_true', help='não remover silêncios')
    ap.add_argument('--sem-legendas', action='store_true')
    ap.add_argument('--desde', choices=ETAPAS, default='cortes', help='etapa inicial (reaproveita as anteriores)')
    ap.add_argument('--ate', choices=ETAPAS, default='render', help='última etapa a executar')
    args = ap.parse_args()

    entrada = args.entrada.resolve()
    if not entrada.exists():
        sys.exit(f'Arquivo não encontrado: {entrada}')
    nome = re.sub(r'[^\w-]+', '_', entrada.stem)
    trab = RAIZ / 'Trabalho' / nome
    trab.mkdir(parents=True, exist_ok=True)
    estilo = carregar_estilo()
    faixa = ETAPAS[ETAPAS.index(args.desde):ETAPAS.index(args.ate) + 1]
    cortado = trab / 'cortado.mp4'

    if 'cortes' in faixa:
        cortado = etapa_cortes(entrada, trab, estilo, args)
    elif not cortado.exists():
        shutil.copyfile(entrada, cortado)
    if 'legendas' in faixa and not args.sem_legendas:
        etapa_legendas(cortado, trab, estilo, args)
    if 'plano' in faixa:
        etapa_plano(cortado, trab, estilo, args)
    if 'render' in faixa:
        etapa_render(trab, nome)


if __name__ == '__main__':
    main()
