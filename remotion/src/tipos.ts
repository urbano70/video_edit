// Formato do "plano de edição" (Trabalho/<nome>.plano.json), gerado por scripts/editar.py
// e lido pela composição. Tempos em segundos, relativos ao vídeo de entrada.

export type Palavra = { inicio: number; fim: number; texto: string };

export type Zoom = { inicio: number; fim: number; escala: number };

export type Estilo = {
  fonte: string; // família instalada no sistema ou declarada em fontesArquivos
  fontesArquivos?: { familia: string; arquivo: string; peso?: string }[]; // arquivos em public/
  corTexto: string;
  corDestaque: string; // palavra falada no momento
  corContorno: string;
  corFundoLegenda?: string; // caixa atrás da legenda (opcional)
  tamanhoLegenda: number; // px na largura final
  posicaoLegenda: number; // 0 = topo, 1 = base (fração da altura)
  maiusculas: boolean;
  palavrasPorTela: number;
  corCta: string;
  corTextoCta: string;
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
  cta?: { texto: string; duracao: number };
  estilo: Estilo;
};
