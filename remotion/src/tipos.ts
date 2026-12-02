// Formato do "plano de edição" (Trabalho/<nome>/plano.json), gerado por scripts/editar.py
// e lido pela composição. Tempos em segundos, relativos ao vídeo de entrada (já cortado).
// Em textos de título/CTA, *palavra* sai na cor de destaque e \n quebra a linha.

export type Palavra = { inicio: number; fim: number; texto: string };

export type Zoom = { inicio: number; fim: number; escala: number };

export type Estilo = {
  fonte: string; // família de títulos/legendas (Barlow Condensed vem embutida)
  fontesArquivos?: { familia: string; arquivo: string; peso?: string }[]; // fontes extras em public/
  pesoFonte: number; // 600–900
  corFundo: string; // cor atrás do vídeo (aparece em bordas/zoom-out)
  corTexto: string;
  corDestaque: string; // palavra falada no momento e *destaques*
  corContorno: string;
  corFundoLegenda?: string | null; // caixa atrás da legenda (opcional)
  tamanhoLegenda: number; // px na largura final
  posicaoLegenda: number; // 0 = topo, 1 = base (fração da altura)
  maiusculas: boolean;
  palavrasPorTela: number;
  vinheta: number; // 0–1: escurecimento suave no topo e na base (legibilidade, clima premium)
  corCta: string; // fundo do botão do CTA
  corTextoCta: string;
  logo?: string | null; // arquivo em public/, exibido no cartão final
};

export type Musica = {
  arquivo: string; // em public/
  volume: number; // sem fala (0–1)
  volumeSobreFala: number; // durante a fala (ducking)
};

export type Plano = {
  video: string; // arquivo dentro de remotion/public/
  videoOrigem?: string; // caminho real do vídeo, ligado em public/ por render.mjs
  largura: number;
  altura: number;
  fps: number;
  duracao: number;
  legendas: Palavra[];
  zooms: Zoom[];
  titulo?: { texto: string; duracao: number };
  cta?: { chamada?: string; botao?: string; duracao: number };
  musica?: Musica;
  estilo: Estilo;
};
