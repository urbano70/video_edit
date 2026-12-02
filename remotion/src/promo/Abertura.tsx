import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LogoAnimado } from '../VideoEditado';
import type { PromoProps } from './Promo';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const DURACAO_GANCHO = 90; // 3 s
export const DURACAO_FECHAMENTO = 150; // 5 s

const Marcado: React.FC<{ texto: string; cor: string; destaque: string }> = ({ texto, cor, destaque }) => (
  <>
    {texto.split('\n').map((linha, i) => (
      <div key={i}>
        {linha
          .split(/(\*[^*]+\*)/)
          .filter(Boolean)
          .map((p, j) => (
            <span key={j} style={{ color: p.startsWith('*') ? destaque : cor }}>
              {p.replace(/\*/g, '')}
            </span>
          ))}
      </div>
    ))}
  </>
);

// Uma comanda de papel rabiscada (o "problema"), em tom de papel apagado para não brigar com a paleta.
const Comanda: React.FC<{ numero: string; linhas: number[]; rasuras: number[] }> = ({ numero, linhas, rasuras }) => (
  <div
    style={{
      width: 400,
      height: 540,
      padding: '34px 34px',
      background: 'linear-gradient(170deg, #E9E8E2 0%, #D6D4CC 100%)',
      borderRadius: 10,
      boxShadow: '0 40px 90px rgba(0,0,0,0.7)',
      fontFamily: '"Liberation Serif", Georgia, serif',
      color: '#2B2B28',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    <div style={{ fontFamily: 'Arial, "Liberation Sans", sans-serif', fontSize: 24, letterSpacing: '0.22em', color: '#6B6A64' }}>
      COMANDA
    </div>
    <div style={{ fontSize: 54, fontStyle: 'italic', marginTop: 4 }}>Nº {numero}</div>
    <div style={{ height: 2, background: '#9C9A92', margin: '18px 0 22px' }} />
    {linhas.map((w, i) => (
      <div key={i} style={{ position: 'relative', height: 44, display: 'flex', alignItems: 'center' }}>
        <div style={{ height: 9, width: `${w}%`, background: '#55544E', borderRadius: 6, opacity: 0.75 }} />
        {rasuras.includes(i) ? (
          <div
            style={{
              position: 'absolute',
              left: -6,
              width: `${w + 8}%`,
              height: 5,
              background: '#55544E',
              transform: 'rotate(-4deg)',
              borderRadius: 4,
            }}
          />
        ) : null}
      </div>
    ))}
    {/* pontos de "mancha" para parecer usada */}
    <div style={{ position: 'absolute', right: 40, bottom: 50, width: 90, height: 90, borderRadius: '50%', background: '#B9A27A', opacity: 0.18 }} />
  </div>
);

export const Gancho: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const comandas = [
    { n: '0213', x: -150, r: -14, atraso: 0, linhas: [70, 55, 82, 40, 64], rasuras: [1, 3] },
    { n: '0214', x: 170, r: 11, atraso: 5, linhas: [60, 78, 45, 70, 52], rasuras: [0, 2] },
    { n: '0215', x: 0, r: -3, atraso: 10, linhas: [80, 50, 66, 58, 74], rasuras: [2, 4] },
  ];
  const titulo = spring({ frame: frame - 14, fps, config: { damping: 18, stiffness: 130 } });
  const risco = interpolate(frame, [44, 58], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const apaga = interpolate(frame, [54, 72], [0, 1], clamp);
  const saida = interpolate(frame, [DURACAO_GANCHO - 16, DURACAO_GANCHO - 6], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: saida, filter: `blur(${(1 - saida) * 10}px)` }}>
      {/* pilha de comandas caindo */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', top: '12%' }}>
        <div style={{ position: 'relative', width: 400, height: 540, opacity: 1 - apaga * 0.55, filter: `blur(${apaga * 5}px)` }}>
          {comandas.map((c, i) => {
            const cai = spring({ frame: frame - c.atraso, fps, config: { damping: 13, stiffness: 120, mass: 0.9 } });
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: `translate(${c.x}px, ${(1 - cai) * -1300}px) rotate(${c.r + (1 - cai) * 25}deg)`,
                }}
              >
                <Comanda numero={c.n} linhas={c.linhas} rasuras={c.rasuras} />
              </div>
            );
          })}
        </div>
        {/* traço neon que "risca" o problema */}
        <div
          style={{
            position: 'absolute',
            width: width * 0.86 * risco,
            left: width * 0.07,
            height: 16,
            borderRadius: 10,
            background: p.cores.neon,
            boxShadow: `0 0 40px 6px ${p.cores.neon}99`,
            transform: 'rotate(-9deg)',
            transformOrigin: 'left center',
          }}
        />
      </AbsoluteFill>
      {/* título */}
      <div
        style={{
          position: 'absolute',
          top: '9%',
          left: '6%',
          right: '6%',
          textAlign: 'center',
          fontFamily: p.fonteTitulo,
          fontWeight: 900,
          fontSize: 150,
          lineHeight: 0.92,
          textTransform: 'uppercase',
          opacity: titulo,
          transform: `translateY(${(1 - titulo) * 50}px)`,
          filter: `blur(${(1 - titulo) * 8}px)`,
          textShadow: '0 10px 40px rgba(0,0,0,0.8)',
        }}
      >
        <Marcado texto={p.gancho.titulo} cor={p.cores.branco} destaque={p.cores.neon} />
      </div>
    </AbsoluteFill>
  );
};

export const Fechamento: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const entra = interpolate(frame, [0, 12], [0, 1], clamp);
  const chamada = spring({ frame: frame - 28, fps, config: { damping: 20, stiffness: 120 } });
  const botao = spring({ frame: frame - 42, fps, config: { damping: 14, stiffness: 150 } });
  const site = interpolate(frame, [56, 70], [0, 1], clamp);
  const pulso = 1 + 0.025 * Math.max(0, Math.sin((frame - 70) / 9)) * (frame > 70 ? 1 : 0);
  const halo = interpolate(frame, [0, 30, DURACAO_FECHAMENTO], [0, 1, 0.8], clamp);
  return (
    <AbsoluteFill style={{ opacity: entra }}>
      <AbsoluteFill
        style={{ background: `radial-gradient(circle at 50% 34%, ${p.cores.neon2}30 0%, transparent 42%)`, opacity: halo }}
      />
      <div style={{ position: 'absolute', top: '24%', left: 0, right: 0 }}>
        {p.logo ? <LogoAnimado src={p.logo} largura={Math.round(width * 0.9)} cor={p.cores.neon} /> : null}
      </div>
      <div
        style={{
          position: 'absolute',
          top: '44%',
          left: '7%',
          right: '7%',
          textAlign: 'center',
          fontFamily: p.fonteTitulo,
          fontWeight: 900,
          fontSize: 94,
          lineHeight: 0.95,
          textTransform: 'uppercase',
          opacity: chamada,
          transform: `translateY(${(1 - chamada) * 40}px)`,
        }}
      >
        <Marcado texto={p.fechamento.chamada} cor={p.cores.branco} destaque={p.cores.neon} />
      </div>
      <div style={{ position: 'absolute', top: '62%', left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            background: p.cores.neon,
            color: p.cores.fundo,
            fontFamily: p.fonteTitulo,
            fontWeight: 800,
            fontSize: 60,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            padding: '26px 56px',
            borderRadius: 999,
            opacity: botao,
            transform: `scale(${(0.8 + 0.2 * botao) * pulso})`,
            boxShadow: `0 0 70px ${p.cores.neon}66`,
          }}
        >
          {p.fechamento.botao}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          top: '71.5%',
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: p.fonteApoio,
          fontSize: 38,
          letterSpacing: '0.12em',
          color: p.cores.cinza,
          opacity: site,
        }}
      >
        {p.fechamento.site}
      </div>
    </AbsoluteFill>
  );
};
