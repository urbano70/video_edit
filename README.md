# Edição de vídeos com Claude Code

Fluxo para editar Reels/Shorts com o Claude: corte de silêncios, áudio normalizado, legendas animadas palavra por palavra, zooms, gancho e CTA — tudo seguindo o **seu** estilo.

## Como usar (conversando com o Claude)
1. Abra uma sessão do Claude Code com este repositório.
2. Mande o vídeo (link do Drive, Instagram, YouTube…) e diga o que quer, por exemplo:
   > Edita esse vídeo no meu estilo, com o gancho "3 erros que travam seu caixa" e CTA "Comenta CAIXA".
3. O Claude baixa, assiste, edita, confere e te entrega o arquivo final.

## Personalize seu estilo
- `Estilo/ESTILO.md` — o guia em texto (tom, cores, legendas, ritmo, CTA).
- `Estilo/estilo.json` — os valores técnicos (cores em hex, tamanho e posição da legenda, formato…).
- `Estilo/vocabulario.txt` — nomes e termos que a transcrição deve acertar.
- `Estilo/marca/` — fonte (`.ttf`/`.otf`) e logo da marca.
- `Estilo/referencias/` — vídeos de referência (não vão para o git).

## Pastas
| Pasta | Conteúdo |
|---|---|
| `Brutos/` | vídeos originais |
| `Trabalho/` | arquivos intermediários (cortes, transcrição, plano de edição) |
| `Final/` | vídeos prontos |
| `Estilo/` | identidade visual e regras de edição |

## Ferramentas
`bash scripts/setup.sh` instala tudo (idempotente): **FFmpeg** (já vem no ambiente), **yt-dlp**, **whisper.cpp** (transcrição local, sem chave), **Remotion** (legendas e composição). Skills em `.claude/skills/`: `editar-video` e `watch`.

## Linha de comando
```bash
python3 scripts/editar.py Brutos/video.mp4 --titulo "GANCHO" --cta "Comenta VÍDEO" --zoom 3-5:1.2
python3 scripts/editar.py --help
```

Na sessão na nuvem, a rede precisa permitir `huggingface.co` e `us.aws.cdn.hf.co` (modelo do Whisper, só na primeira instalação) e `drive.usercontent.google.com` (vídeos do Google Drive).
