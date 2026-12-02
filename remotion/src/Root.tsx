import { Composition } from 'remotion';
import { VideoEditado } from './VideoEditado';
import type { Plano } from './tipos';
import { Promo, duracaoTotal } from './promo/Promo';
import { promoPadrao } from './promo/padrao';

const exemplo: Plano = {
  video: 'entrada.mp4',
  largura: 1080,
  altura: 1920,
  fps: 30,
  duracao: 5,
  legendas: [
    { inicio: 0.2, fim: 0.7, texto: 'Exemplo' },
    { inicio: 0.7, fim: 1.2, texto: 'de' },
    { inicio: 1.2, fim: 2.0, texto: 'legenda' },
  ],
  zooms: [],
  titulo: { texto: 'SUA OPERAÇÃO\nINTEIRA *SOB CONTROLE*', duracao: 2.5 },
  estilo: {
    fonte: 'Barlow Condensed',
    pesoFonte: 800,
    corFundo: '#030505',
    corTexto: '#FFFFFF',
    corDestaque: '#8FF607',
    corContorno: '#030505',
    tamanhoLegenda: 92,
    posicaoLegenda: 0.74,
    maiusculas: true,
    palavrasPorTela: 3,
    vinheta: 0.8,
    corCta: '#8FF607',
    corTextoCta: '#030505',
  },
};

export const Root: React.FC = () => (
  <>
  <Composition
    id="Promo"
    component={Promo}
    defaultProps={promoPadrao}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={660}
    calculateMetadata={({ props }) => ({
      durationInFrames: duracaoTotal(props),
    })}
  />
  <Composition
    id="VideoEditado"
    component={VideoEditado}
    defaultProps={exemplo}
    width={exemplo.largura}
    height={exemplo.altura}
    fps={exemplo.fps}
    durationInFrames={Math.round(exemplo.duracao * exemplo.fps)}
    calculateMetadata={({ props }) => ({
      width: props.largura,
      height: props.altura,
      fps: props.fps,
      durationInFrames: Math.max(1, Math.round(props.duracao * props.fps)),
    })}
  />
  </>
);
