# Pendências e próximos passos

Lista para retomar o trabalho em uma nova sessão. Atualize ao concluir cada item.

## Adiado pelo usuário
- [ ] **Conector Runway (vídeos realistas com IA).** O usuário vai adicionar em claude.ai → Configurações → Conectores → *Adicionar conector personalizado*, nome **Runway**, URL `https://mcp.runwayml.com/mcp` (confirmar o link na página oficial da Runway), e fazer login com a conta Runway (gera custo em créditos).
  Depois, numa sessão nova: verificar se as ferramentas da Runway aparecem e gerar cenas realistas para o promo do FECHACONTA (garçom com comandas de papel, fila no caixa, garçom com tablet, cozinha recebendo pedido na tela), no estilo escuro/cinematográfico com toques de verde. Baixar para `Brutos/` e compor com as animações em `remotion/src/promo/`.
  Referência: `Estilo/referencias/ref_recurso.mp4` (fora do git; vídeo do Instagram que mostra o recurso).

## Aguardando material do usuário
- [ ] **Trilha licenciada** para uso comercial (deep house / eletrônico corporativo) → `Estilo/trilhas/` e `estilo.json → musicaPadrao`; no promo, `Projetos/promo-comandas.json → musica`.
- [ ] **Vídeo bruto real** (gravação de tela do sistema ou alguém explicando um recurso) para testar o fluxo `scripts/editar.py`.

## Ideias já combinadas
- [ ] Versão do promo para feed (1080×1350) e versão curta de 15 s.
- [ ] Série de promos com a mesma estrutura (delivery, estoque, relatórios).

## Notas do ambiente (sessões na nuvem)
- Rede liberada: Google Drive (`drive.usercontent.google.com`) e Hugging Face (modelo do Whisper). **Instagram não foi liberado** (o usuário recusou); vídeos do Instagram chegam via link do Drive.
- Chave do Gemini salva como network secret (`x-goog-api-key`); a skill watch usa um placeholder em `~/.config/watch/.env` e o proxy injeta a chave real. O plano gratuito tem dado erro 503 (alta demanda) com frequência; nesse caso usar `--engine local`.
- Em sessão nova: `bash scripts/setup.sh` (recompila o whisper.cpp e baixa o modelo de ~550 MB).
