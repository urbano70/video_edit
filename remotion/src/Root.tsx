import { Composition } from 'remotion';
import { VideoEditado } from './VideoEditado';
import type { Plano } from './tipos';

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
  estilo: {
    fonte: 'Inter',
    corTexto: '#FFFFFF',
    corDestaque: '#FF7A00',
    corContorno: '#000000',
    tamanhoLegenda: 78,
    posicaoLegenda: 0.72,
    maiusculas: true,
    palavrasPorTela: 3,
    corCta: '#FF7A00',
    corTextoCta: '#FFFFFF',
  },
};

export const Root: React.FC = () => (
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
);
