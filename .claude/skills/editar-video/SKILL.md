---
name: editar-video
description: Edita vídeos curtos (Reels, Shorts, TikTok) no estilo do usuário — corta silêncios, normaliza o áudio, gera legendas animadas palavra por palavra, aplica zooms, título de gancho e CTA, e exporta em 1080x1920 ou 1080x1350. Use quando o usuário pedir para editar, cortar, legendar, reformatar ou finalizar um vídeo, ou para criar novos formatos de edição.
allowed-tools: Bash, Read, Edit, Write, Skill
---

# Editar vídeo

Fluxo deste repositório: `Brutos/` (entrada) → `Trabalho/<nome>/` (intermediários) → `Final/` (entrega).
O estilo do usuário está em `Estilo/ESTILO.md` (intenção, em texto) e `Estilo/estilo.json` (valores usados pelo código).

## 1. Preparar
1. Leia `Estilo/ESTILO.md` antes de qualquer edição e siga-o. Se ainda estiver com marcações _(…)_, avise o usuário que o estilo é provisório.
2. Verifique as ferramentas: `bash scripts/setup.sh` (idempotente; instala yt-dlp, whisper.cpp + modelo e Remotion). Na primeira vez numa sessão nova pode levar alguns minutos.
3. Coloque o vídeo em `Brutos/`. Link de rede social: `yt-dlp -o "Brutos/%(title).50s.%(ext)s" URL`. Google Drive: `curl -L -o Brutos/nome.mp4 "https://drive.usercontent.google.com/download?id=ID&export=download&confirm=t"`.

## 2. Entender o bruto
Use a skill **watch** no arquivo de `Brutos/` para ver os quadros (e, com Gemini disponível, ouvir). Identifique: gancho, frases-chave que merecem zoom, trechos a remover (erros, repetições), onde cabe o CTA.

## 3. Editar
```bash
python3 scripts/editar.py Brutos/VIDEO.mp4 --ate plano [--titulo "GANCHO"] [--cta "CTA"] [--zoom INI-FIM[:ESCALA] ...] [--formato 1080x1350]
```
- Tempos de `--zoom` são do vídeo **já cortado** (veja `Trabalho/<nome>/palavras.json`).
- Revise `Trabalho/<nome>/palavras.json`: corrija erros de transcrição direto no JSON e, se o erro for recorrente, adicione em `estilo.json → substituicoes` e/ou `Estilo/vocabulario.txt`. Depois rode `--desde plano` para regenerar o plano.
- Ajustes finos (posições, cores, zooms extras) podem ser feitos editando `Trabalho/<nome>/plano.json`; então renderize com `--desde render`.
- Renderizar: `python3 scripts/editar.py Brutos/VIDEO.mp4 --desde render` → `Final/<nome>_final.mp4`.

Opções úteis:
- `--titulo "CHEGA DE\n*COMANDAS CONFUSAS*"` — gancho; `*palavra*` sai na cor de destaque, `\n` quebra a linha. Escolha o gancho a partir das "chamadas de impacto" do ESTILO.md ou do assunto do vídeo.
- `--chamada-cta "..."` e `--cta "..."` — frase grande e texto do botão do fechamento (padrões em `estilo.json`; `""` desliga). Use só CTAs aprovados no ESTILO.md.
- `--musica Estilo/trilhas/X.mp3` / `--sem-musica` — trilha com ducking automático durante a fala. **Só trilhas licenciadas para uso comercial**; nunca baixe música de sites aleatórios.
- `--sem-cortes` (mantém pausas), `--sem-legendas`, `--formato 1080x1350`.
- Logo: qualquer `Estilo/marca/logo*.png|webp|svg|jpg` aparece no cartão final.

## 4. Conferir antes de entregar
Use a skill **watch** com `--engine local --detail transcript --timestamps ...` em `Final/<nome>_final.mp4` para ver quadros nos pontos críticos (início, cada zoom, CTA). Verifique: legenda legível e sem cobrir rosto/texto importante, palavras corretas, CTA visível, duração. Se o bruto já tiver texto queimado na mesma altura da legenda, mude `posicaoLegenda` no plano.

## 5. Entregar e evoluir
- Informe o caminho do arquivo final e o que foi feito (cortes, duração antes/depois, zooms, CTA).
- Vídeos não são versionados (`.gitignore`); só código e estilo vão para o git.
- Quando o usuário aprovar um ajuste de gosto ("legenda menor", "laranja mais escuro"), atualize `Estilo/estilo.json` e `Estilo/ESTILO.md` para que valha nas próximas edições.
- Novos formatos (ex.: tela dividida, b-roll, vinheta) entram como novas composições em `remotion/src/` registradas em `Root.tsx`.

## Vídeos promocionais 100% animados (sem filmagem)
Composição `Promo` (`remotion/src/promo/`, gancho e fechamento em `Abertura.tsx`): blocos `dores` (problemas do dia a dia, 4 s cada) e `solucao` (fluxo MESA → COZINHA → PAGAMENTO + benefícios), com crossfade entre blocos.
- Projeto editável: `Projetos/promo-comandas.json` (textos, cores, ordem dos blocos em `cenas`, `musica`). Para outro promo, copie o arquivo e troque os textos — `*palavra*` = verde neon.
- Renderizar: `cd remotion && node render.mjs ../Projetos/ARQUIVO.json ../Final/ARQUIVO.mp4`.
- Confira os quadros-chave com a skill watch (`--timestamps`) antes de entregar; textos longos podem quebrar linha nos cards.
- Blocos disponíveis em `cenas`: `gancho` (3 s, comandas caindo + título riscado em neon), `dores`, `solucao`, `fechamento` (5 s, logo animado + slogan + botão + site). Total padrão: 29 s.

## Limites conhecidos
- O Whisper roda na CPU: ~30 s de processamento para 23 s de vídeo.
- Remover trechos específicos (não-silêncio) ainda é manual: use ffmpeg para cortar em `Brutos/` antes do fluxo.
- Rede da sessão na nuvem: hosts novos (sites de vídeo, CDNs) podem precisar ser liberados no ambiente.
