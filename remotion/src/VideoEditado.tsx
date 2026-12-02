import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Palavra, Plano, Zoom } from './tipos';

// Agrupa as palavras em "telas" de legenda: no máximo N palavras, quebrando também
// em pausas longas ou fim de frase, para a legenda acompanhar o ritmo da fala.
function agruparTelas(palavras: Palavra[], maximo: number): Palavra[][] {
  const telas: Palavra[][] = [];
  let atual: Palavra[] = [];
  palavras.forEach((p, i) => {
    atual.push(p);
    const proxima = palavras[i + 1];
    const pausa = proxima ? proxima.inicio - p.fim : 0;
    const fimFrase = /[.!?…]$/.test(p.texto);
    if (atual.length >= maximo || pausa > 0.45 || fimFrase || !proxima) {
      telas.push(atual);
      atual = [];
    }
  });
  return telas;
}

function escalaZoom(t: number, zooms: Zoom[]): number {
  for (const z of zooms) {
    if (t < z.inicio || t > z.fim) continue;
    const rampa = Math.min(0.35, (z.fim - z.inicio) / 3);
    return interpolate(t, [z.inicio, z.inicio + rampa, z.fim - rampa, z.fim], [1, z.escala, z.escala, 1], {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }
  return 1;
}

const Legenda: React.FC<{ tela: Palavra[]; plano: Plano }> = ({ tela, plano }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = plano.estilo;
  const t = tela[0].inicio + frame / fps; // tempo absoluto dentro do vídeo
  const entrada = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const contorno = Math.max(2, Math.round(e.tamanhoLegenda / 14));

  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top: `${e.posicaoLegenda * 100}%`,
          transform: `translateY(-50%) scale(${0.85 + 0.15 * entrada})`,
          width: '88%',
          textAlign: 'center',
          fontFamily: e.fonte,
          fontWeight: 900,
          fontSize: e.tamanhoLegenda,
          lineHeight: 1.12,
          textTransform: e.maiusculas ? 'uppercase' : 'none',
          padding: e.corFundoLegenda ? '0.18em 0.4em' : 0,
          borderRadius: 18,
          background: e.corFundoLegenda,
        }}
      >
        {tela.map((p, i) => {
          const falando = t >= p.inicio && t < p.fim + 0.05;
          return (
            <span
              key={i}
              style={{
                color: falando ? e.corDestaque : e.corTexto,
                WebkitTextStroke: `${contorno}px ${e.corContorno}`,
                paintOrder: 'stroke fill',
                textShadow: `0 ${contorno}px ${contorno * 2}px rgba(0,0,0,0.35)`,
                marginRight: '0.28em',
                display: 'inline-block',
              }}
            >
              {p.texto}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Cartao: React.FC<{ texto: string; cor: string; corTexto: string; fonte: string; topo: number }> = ({
  texto,
  cor,
  corTexto,
  fonte,
  topo,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top: `${topo * 100}%`,
          transform: `translateY(-50%) scale(${s})`,
          maxWidth: '86%',
          background: cor,
          color: corTexto,
          fontFamily: fonte,
          fontWeight: 800,
          fontSize: Math.round(width * 0.058),
          lineHeight: 1.15,
          textAlign: 'center',
          padding: '0.45em 0.8em',
          borderRadius: 28,
          boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
        }}
      >
        {texto}
      </div>
    </AbsoluteFill>
  );
};

export const VideoEditado: React.FC<Plano> = (plano) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const e = plano.estilo;
  const telas = agruparTelas(plano.legendas, e.palavrasPorTela);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {e.fontesArquivos?.length ? (
        <style>
          {e.fontesArquivos
            .map(
              (f) =>
                `@font-face{font-family:'${f.familia}';src:url('${staticFile(f.arquivo)}');font-weight:${f.peso ?? '100 900'};}`,
            )
            .join('\n')}
        </style>
      ) : null}

      <AbsoluteFill style={{ transform: `scale(${escalaZoom(t, plano.zooms)})` }}>
        <OffthreadVideo src={staticFile(plano.video)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </AbsoluteFill>

      {telas.map((tela, i) => {
        const inicio = Math.round(tela[0].inicio * fps);
        const proxima = telas[i + 1];
        const fimFala = tela[tela.length - 1].fim + 0.15;
        const fim = Math.round(Math.min(fimFala, proxima ? proxima[0].inicio : fimFala) * fps);
        return (
          <Sequence key={i} from={inicio} durationInFrames={Math.max(1, fim - inicio)} layout="none">
            <Legenda tela={tela} plano={plano} />
          </Sequence>
        );
      })}

      {plano.titulo ? (
        <Sequence from={0} durationInFrames={Math.round(plano.titulo.duracao * fps)} layout="none">
          <Cartao texto={plano.titulo.texto} cor={e.corCta} corTexto={e.corTextoCta} fonte={e.fonte} topo={0.16} />
        </Sequence>
      ) : null}

      {plano.cta ? (
        <Sequence
          from={Math.max(0, durationInFrames - Math.round(plano.cta.duracao * fps))}
          durationInFrames={Math.round(plano.cta.duracao * fps)}
          layout="none"
        >
          <Cartao texto={plano.cta.texto} cor={e.corCta} corTexto={e.corTextoCta} fonte={e.fonte} topo={0.16} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
