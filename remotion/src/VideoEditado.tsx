import './fontes';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Estilo, Palavra, Plano, Zoom } from './tipos';

const suave = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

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
    const rampa = Math.min(0.5, (z.fim - z.inicio) / 3);
    return interpolate(t, [z.inicio, z.inicio + rampa, z.fim - rampa, z.fim], [1, z.escala, z.escala, 1], {
      easing: Easing.inOut(Easing.cubic),
      ...suave,
    });
  }
  return 1;
}

// "MAIS *CONTROLE*\nMENOS ERROS" -> linhas de trechos, marcando os destaques.
function marcarDestaques(texto: string): { t: string; destaque: boolean }[][] {
  return texto.split('\n').map((linha) =>
    linha
      .split(/(\*[^*]+\*)/)
      .filter(Boolean)
      .map((parte) => (parte.startsWith('*') ? { t: parte.slice(1, -1), destaque: true } : { t: parte, destaque: false })),
  );
}

const TextoMarcado: React.FC<{ texto: string; e: Estilo; cor: string }> = ({ texto, e, cor }) => (
  <>
    {marcarDestaques(texto).map((linha, i) => (
      <div key={i}>
        {linha.map((p, j) => (
          <span key={j} style={{ color: p.destaque ? e.corDestaque : cor }}>
            {p.t}
          </span>
        ))}
      </div>
    ))}
  </>
);

const Legenda: React.FC<{ tela: Palavra[]; e: Estilo }> = ({ tela, e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = tela[0].inicio + frame / fps; // tempo absoluto dentro do vídeo
  const entrada = spring({ frame, fps, config: { damping: 18, stiffness: 160 } });
  const contorno = Math.max(2, Math.round(e.tamanhoLegenda / 16));

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: '6%',
          right: '6%',
          top: `${e.posicaoLegenda * 100}%`,
          transform: `translateY(${(1 - entrada) * 18 - 50}%)`,
          opacity: entrada,
          textAlign: 'center',
          fontFamily: e.fonte,
          fontWeight: e.pesoFonte,
          fontSize: e.tamanhoLegenda,
          lineHeight: 1.05,
          letterSpacing: '0.01em',
          textTransform: e.maiusculas ? 'uppercase' : 'none',
        }}
      >
        <span
          style={{
            padding: e.corFundoLegenda ? '0.12em 0.35em' : 0,
            borderRadius: 14,
            background: e.corFundoLegenda ?? undefined,
            boxDecorationBreak: 'clone',
            WebkitBoxDecorationBreak: 'clone',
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
                  textShadow: falando
                    ? `0 0 ${contorno * 6}px ${e.corDestaque}66, 0 ${contorno}px ${contorno * 3}px rgba(0,0,0,0.45)`
                    : `0 ${contorno}px ${contorno * 3}px rgba(0,0,0,0.45)`,
                  marginRight: i < tela.length - 1 ? '0.24em' : 0,
                  display: 'inline-block',
                }}
              >
                {p.texto}
              </span>
            );
          })}
        </span>
      </div>
    </AbsoluteFill>
  );
};

// Gancho de abertura: título grande, sem caixa, com destaques e entrada suave.
const Titulo: React.FC<{ texto: string; e: Estilo; duracao: number }> = ({ texto, e, duracao }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const entrada = spring({ frame, fps, config: { damping: 20, stiffness: 120 } });
  const saida = interpolate(frame, [duracao * fps - 8, duracao * fps], [1, 0], suave);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: '7%',
          right: '7%',
          top: '13%',
          textAlign: 'center',
          fontFamily: e.fonte,
          fontWeight: 900,
          fontSize: Math.round(width * 0.105),
          lineHeight: 0.98,
          textTransform: 'uppercase',
          opacity: entrada * saida,
          transform: `translateY(${(1 - entrada) * 40}px)`,
          filter: `blur(${(1 - entrada) * 8}px)`,
          textShadow: '0 6px 30px rgba(0,0,0,0.6)',
        }}
      >
        <TextoMarcado texto={texto} e={e} cor={e.corTexto} />
      </div>
    </AbsoluteFill>
  );
};

// Logomarca animada conforme as diretrizes da marca: o símbolo surge primeiro (fade + brilho verde),
// depois o texto é revelado da esquerda para a direita, com aproximação discreta.
// Nunca distorce: largura fixa, altura proporcional, cores e desenho originais.
const SIMBOLO_ATE = 0.17; // fração da largura do PNG ocupada pela calculadora (com respiro)
export const LogoAnimado: React.FC<{ src: string; largura: number; cor: string }> = ({ src, largura, cor }) => {
  const frame = useCurrentFrame();
  const aparece = interpolate(frame, [0, 10], [0, 1], { ...suave, easing: Easing.out(Easing.cubic) });
  const revela = interpolate(frame, [8, 26], [SIMBOLO_ATE, 1], { ...suave, easing: Easing.inOut(Easing.cubic) });
  const aproxima = interpolate(frame, [0, 40], [0.95, 1], { ...suave, easing: Easing.out(Easing.cubic) });
  const brilho = interpolate(frame, [4, 18, 40], [0, 1, 0.45], suave);
  return (
    <Img
      src={staticFile(src)}
      style={{
        width: largura,
        height: 'auto',
        display: 'block',
        margin: '0 auto',
        opacity: aparece,
        transform: `scale(${aproxima})`,
        clipPath: `inset(0 ${(1 - revela) * 100}% 0 0)`,
        filter: `drop-shadow(0 0 ${Math.round(largura * 0.02)}px ${cor}${Math.round(brilho * 120)
          .toString(16)
          .padStart(2, '0')})`,
      }}
    />
  );
};

// Fechamento: logomarca animada (se houver) + chamada + botão no verde da marca.
const Cta: React.FC<{ chamada?: string; botao?: string; e: Estilo }> = ({ chamada, botao, e }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const atraso = e.logo ? 16 : 0; // textos entram depois da revelação do logo
  const a = spring({ frame: frame - atraso, fps, config: { damping: 20, stiffness: 120 } });
  const b = spring({ frame: frame - atraso - 8, fps, config: { damping: 14, stiffness: 150 } });
  const fundo = interpolate(frame, [0, 14], [0, 1], suave);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <AbsoluteFill style={{ backdropFilter: `blur(${fundo * 14}px)` }} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 45%, ${e.corFundo}c7 0%, ${e.corFundo}eb 70%)`,
          opacity: fundo,
        }}
      />
      <div style={{ width: '84%', textAlign: 'center', fontFamily: e.fonte, textTransform: 'uppercase' }}>
        {e.logo ? (
          <div style={{ marginBottom: width * 0.04 }}>
            <LogoAnimado src={e.logo} largura={Math.round(width * 0.8)} cor={e.corDestaque} />
          </div>
        ) : null}
        {chamada ? (
          <div
            style={{
              fontWeight: 900,
              fontSize: Math.round(width * 0.092),
              lineHeight: 1,
              opacity: a,
              transform: `translateY(${(1 - a) * 30}px)`,
              marginBottom: width * 0.06,
            }}
          >
            <TextoMarcado texto={chamada} e={e} cor={e.corTexto} />
          </div>
        ) : null}
        {botao ? (
          <div
            style={{
              display: 'inline-block',
              background: e.corCta,
              color: e.corTextoCta,
              fontWeight: 800,
              fontSize: Math.round(width * 0.06),
              letterSpacing: '0.02em',
              padding: '0.38em 0.9em',
              borderRadius: 999,
              transform: `scale(${0.8 + 0.2 * b})`,
              opacity: b,
              boxShadow: `0 0 ${width * 0.06}px ${e.corCta}55`,
            }}
          >
            {botao}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// Volume da trilha: abaixa durante a fala (ducking suave) e faz fade no início e no fim.
function volumeMusica(t: number, duracao: number, legendas: Palavra[], alto: number, baixo: number): number {
  let distancia = Infinity;
  for (const p of legendas) {
    if (t >= p.inicio && t <= p.fim) {
      distancia = 0;
      break;
    }
    distancia = Math.min(distancia, Math.abs(t - p.inicio), Math.abs(t - p.fim));
  }
  const base = interpolate(distancia, [0.15, 0.6], [baixo, alto], suave);
  const fade = Math.min(interpolate(t, [0, 0.8], [0, 1], suave), interpolate(t, [duracao - 1.5, duracao], [1, 0], suave));
  return base * fade;
}

export const VideoEditado: React.FC<Plano> = (plano) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const e = plano.estilo;
  const telas = agruparTelas(plano.legendas, e.palavrasPorTela);
  const inicioCta = plano.cta ? Math.max(0, durationInFrames - Math.round(plano.cta.duracao * fps)) : durationInFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: e.corFundo }}>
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

      {e.vinheta > 0 ? (
        <AbsoluteFill
          style={{
            background: `linear-gradient(to bottom, ${e.corFundo}cc 0%, transparent 22%, transparent 55%, ${e.corFundo}e6 100%)`,
            opacity: e.vinheta,
          }}
        />
      ) : null}

      {plano.musica ? (
        <Audio
          src={staticFile(plano.musica.arquivo)}
          loop
          volume={(f) =>
            volumeMusica(f / fps, durationInFrames / fps, plano.legendas, plano.musica!.volume, plano.musica!.volumeSobreFala)
          }
        />
      ) : null}

      {telas.map((tela, i) => {
        const inicio = Math.round(tela[0].inicio * fps);
        if (inicio >= inicioCta) return null; // o CTA ocupa a tela no final
        const proxima = telas[i + 1];
        const fimFala = tela[tela.length - 1].fim + 0.15;
        const fim = Math.min(inicioCta, Math.round(Math.min(fimFala, proxima ? proxima[0].inicio : fimFala) * fps));
        return (
          <Sequence key={i} from={inicio} durationInFrames={Math.max(1, fim - inicio)} layout="none">
            <Legenda tela={tela} e={e} />
          </Sequence>
        );
      })}

      {plano.titulo ? (
        <Sequence from={0} durationInFrames={Math.round(plano.titulo.duracao * fps)} layout="none">
          <Titulo texto={plano.titulo.texto} e={e} duracao={plano.titulo.duracao} />
        </Sequence>
      ) : null}

      {plano.cta ? (
        <Sequence from={inicioCta} durationInFrames={durationInFrames - inicioCta} layout="none">
          <Cta chamada={plano.cta.chamada} botao={plano.cta.botao} e={e} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
