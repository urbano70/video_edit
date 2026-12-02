# video_edit — edição de vídeos com Claude Code

Repositório de trabalho para editar vídeos curtos no estilo do usuário. Responda em português.

- Para editar vídeos, siga a skill `editar-video` (`.claude/skills/editar-video/SKILL.md`).
- Para assistir/analisar vídeos, use a skill `watch` (`.claude/skills/watch/`, MIT, de bradautomates/claude-video).
- Estilo do usuário: `Estilo/ESTILO.md` + `Estilo/estilo.json`. Leia antes de editar; atualize quando o usuário aprovar mudanças de gosto.
- Pastas: `Brutos/` entrada · `Trabalho/` intermediários · `Final/` entregas · `Estilo/` marca, referências e regras. Arquivos de mídia não vão para o git.
- Ferramentas: `bash scripts/setup.sh` (yt-dlp, whisper.cpp em `~/.cache/video_edit`, Remotion em `remotion/`). FFmpeg já vem no ambiente.
- Pipeline: `python3 scripts/editar.py Brutos/VIDEO.mp4 [opções]` — ver `--help`.
- Ao iniciar uma sessão, leia `PENDENCIAS.md` e ofereça retomar os itens em aberto.
