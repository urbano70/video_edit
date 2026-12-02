# ESTILO.md — FECHACONTA.app

Guia de edição dos vídeos do FECHACONTA. O Claude lê este arquivo antes de cada edição; os valores técnicos ficam em `estilo.json`.

## A marca
Sistema completo de gestão e PDV para restaurantes, pizzarias, bares, hamburguerias, pastelarias e lanchonetes.
**Não vendemos só um PDV: vendemos uma gestão mais inteligente, organizada, eficiente e lucrativa.**

**Objetivo dos vídeos:** posicionar o FECHACONTA como solução premium, moderna, confiável e indispensável; gerar autoridade e converter donos de estabelecimentos gastronômicos.

**Slogan:** SUA OPERAÇÃO INTEIRA SOB CONTROLE.

## Tom de comunicação
Profissional, confiante, moderno, persuasivo, direto e acessível. Autoridade tecnológica **sem jargão técnico**.
Fale dos problemas reais do setor e de como o FECHACONTA resolve. Conceitos a reforçar:
mais controle · mais agilidade · mais produtividade · menos erros · menos retrabalho · melhor experiência para o cliente · mais resultados.

**Chamadas de impacto** (bons ganchos e títulos):
- Seu restaurante merece uma gestão inteligente.
- Menos complicação. Mais resultados.
- Da mesa à cozinha, tudo conectado.
- Transforme a maneira de gerenciar seu negócio.
- Enquanto você atende, o FECHACONTA organiza.
- Controle seu negócio de onde estiver.
- Mais tecnologia para quem vive da gastronomia.
- Chega de pedidos perdidos e comandas confusas.

## Identidade visual
- **Estética:** dark mode premium, moderna, tecnológica e corporativa (referência: SaaS de grande porte / Awwwards). Alto contraste, minimalista, profundidade e iluminação estratégica.
- **Evitar:** poluição visual, excesso de efeitos, cara de template genérico, transições infantis, muita informação ao mesmo tempo.

| Cor | Hex | Uso |
|---|---|---|
| Preto profundo | `#030505` | fundo principal, vinheta, contorno das legendas |
| **Verde-limão neon** | `#8FF607` | cor da marca: palavras importantes, números, benefícios, CTA |
| Branco | `#FFFFFF` | títulos e legendas |
| Grafite | `#121614` | cards e elementos secundários |
| Cinza | `#B0B0B0` | textos complementares |
| Cinza escuro | `#303830` | bordas e divisórias |
| Verde intenso | `#24C900` | degradês e efeitos |

O verde neon é **estratégico**: só no que precisa saltar aos olhos (palavra falada na legenda, destaques `*assim*` em títulos, botão do CTA). Nunca pintar frases inteiras de verde.

- **Tipografia:** Barlow Condensed (ExtraBold/Black) em CAIXA ALTA para títulos e legendas — já embutida no projeto. Arial/Helvetica para textos de apoio.
## Logomarca
Arquivos em `Estilo/marca/`:
- `logo.png` — **PNG transparente (oficial para vídeo)**, 1744×416, já com área de respiro. Entra automaticamente no fechamento.
- `marca_fundo_preto.png` — mesma marca aplicada sobre `#030505`.

Composição: calculadora minimalista em verde neon + "FechaConta" em branco + ".app" em verde neon (Arial/Helvetica 800, espaçamento reduzido).

**Regras (obrigatórias):**
- Usar exclusivamente o arquivo fornecido; preservar o desenho da calculadora e a escrita "FechaConta.app".
- Não alterar proporção, cores ou fonte; não esticar, inclinar ou deformar (no código: largura fixa, altura proporcional).
- Manter área de respiro; aplicar sobre fundos pretos/escuros que garantam legibilidade.
- Nunca recriar o logo com texto digitado — sempre o PNG.

**Animação permitida (já implementada no fechamento):** revelação progressiva — o símbolo surge primeiro com fade-in e iluminação verde suave, depois o texto é revelado da esquerda para a direita, com aproximação discreta (95% → 100%). A composição final fica idêntica à logomarca original.

## Legendas
- Barlow Condensed ExtraBold, CAIXA ALTA, até 3 palavras por tela, terço inferior.
- Branco com contorno preto; **a palavra falada acende em verde neon** com leve brilho.
- Entrada suave (sobe e aparece), sem saltos exagerados.
- Escurecimento suave (vinheta) no topo e na base para legibilidade e clima premium.

## Edição e ritmo
- Estética cinematográfica e acabamento premium; movimentos suaves com propósito.
- **Zoom-in discreto** (1,08–1,15×) para enfatizar frases-chave — nunca zoom brusco.
- Remover pausas, respiros e repetições; ritmo dinâmico, mas sem pressa.
- Transições fluidas; nada de efeitos chamativos.
- Sempre que possível: demonstrações reais da interface do sistema, situações do dia a dia de restaurantes, animações de pedidos, comandas, pagamentos e indicadores.

## Estrutura padrão de um vídeo
1. **Gancho (0–2,5 s):** título grande, branco, com 1–2 palavras em verde. Ex.: `CHEGA DE *COMANDAS CONFUSAS*`.
2. **Desenvolvimento:** problema real → como o FECHACONTA resolve → benefício concreto (de preferência com número).
3. **Fechamento (últimos ~3 s):** tela escurece, chamada grande + botão verde neon com texto preto. Padrão: `SUA OPERAÇÃO INTEIRA *SOB CONTROLE*` + `ACESSE FECHACONTA.APP`.

**CTAs aprovados:** Conheça o FECHACONTA · Solicite uma demonstração · Experimente uma gestão inteligente · Modernize seu estabelecimento · Descubra tudo que o FECHACONTA pode fazer pelo seu negócio · Acesse FECHACONTA.APP.
Comerciais e diretos, **sem parecer apelativos**.

## Áudio e música
- Voz normalizada para redes (-14 LUFS); a voz é sempre a protagonista.
- **Trilha instrumental:** eletrônico corporativo moderno, deep house suave, cinematográfico tecnológico — dinâmica, confiante, elegante. Nada agressivo.
- A trilha abaixa automaticamente durante a fala (ducking) e faz fade no início e no fim.
- **Somente trilhas licenciadas para uso comercial.** Coloque os arquivos em `Estilo/trilhas/` e defina a padrão em `estilo.json → musicaPadrao` (ex.: `"Estilo/trilhas/deep-house-01.mp3"`).

## Formatos
- **Principal:** Reels/Shorts/TikTok 1080×1920.
- **Feed:** 1080×1350 (`--formato 1080x1350`).

## Referências
- Site oficial: https://fechaconta.app (landing page = principal referência visual).
- Materiais publicitários da marca → `Estilo/referencias/`.
