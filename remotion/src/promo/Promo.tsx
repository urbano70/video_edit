import '../fontes';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CSSProperties } from 'react';
import { DURACAO_FECHAMENTO, DURACAO_GANCHO, Fechamento, Gancho } from './Abertura';

// ---------------------------------------------------------------- tipos / props
export type Dor = { rotulo: string; titulo: string; contorno: string; apoio: string; cena: 'pedido' | 'conta' | 'fila' };
export type Etapa = { nome: string; detalhe: string; status: string; beneficio: string };

export type PromoProps = {
  cores: { fundo: string; neon: string; neon2: string; branco: string; grafite: string; cinza: string; borda: string };
  fonteTitulo: string;
  fonteApoio: string;
  cenas: ('gancho' | 'dores' | 'solucao' | 'fechamento')[];
  logo?: string | null; // arquivo em public/ (render.mjs liga logoOrigem)
  logoOrigem?: string | null;
  gancho: { titulo: string };
  fechamento: { chamada: string; botao: string; site: string };
  dores: Dor[];
  solucao: { titulo: string; etapas: Etapa[]; beneficios: string[] };
  musica?: { arquivo: string; volume: number } | null;
};

export const DURACAO_DOR = 120; // 4 s por dor
export const DURACAO_SOLUCAO = 300; // 10 s
export const TRANSICAO = 10; // sobreposição entre blocos (crossfade)
export const duracaoTotal = (p: PromoProps) =>
  p.cenas.reduce((t, c) => t + duracaoCena(c, p), 0) - TRANSICAO * Math.max(0, p.cenas.length - 1);
export const duracaoCena = (c: string, p: PromoProps) =>
  ({ gancho: DURACAO_GANCHO, dores: p.dores.length * DURACAO_DOR, solucao: DURACAO_SOLUCAO, fechamento: DURACAO_FECHAMENTO })[c] ?? 0;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const sai = Easing.out(Easing.cubic);

// "MESA À COZINHA, *TUDO CONECTADO*" -> trechos com destaque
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

const Check: React.FC<{ cor: string; tamanho: number; progresso?: number }> = ({ cor, tamanho, progresso = 1 }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      stroke={cor}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={24}
      strokeDashoffset={24 * (1 - progresso)}
    />
  </svg>
);

// ---------------------------------------------------------------- fundo
const Fundo: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const x = 50 + 18 * Math.sin(frame / 70);
  const y = 40 + 12 * Math.cos(frame / 90);
  return (
    <AbsoluteFill style={{ backgroundColor: p.cores.fundo }}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${p.cores.borda} 1px, transparent 1px), linear-gradient(90deg, ${p.cores.borda} 1px, transparent 1px)`,
          backgroundSize: '90px 90px',
          backgroundPosition: `0 ${-(frame * 0.4) % 90}px`,
          opacity: 0.35,
          maskImage: 'radial-gradient(ellipse at 50% 45%, black 0%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 45%, black 0%, transparent 70%)',
        }}
      />
      <AbsoluteFill
        style={{ background: `radial-gradient(circle at ${x}% ${y}%, ${p.cores.neon2}22 0%, transparent 45%)` }}
      />
    </AbsoluteFill>
  );
};

// Envolve uma cena com entrada/saída suaves (fade + leve desfoque + aproximação).
const Cena: React.FC<{ duracao: number; children: React.ReactNode }> = ({ duracao, children }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 10, duracao - 10, duracao], [0, 1, 1, 0], clamp);
  const s = interpolate(frame, [0, duracao], [1.03, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: o, transform: `scale(${s})`, filter: `blur(${(1 - o) * 10}px)` }}>{children}</AbsoluteFill>
  );
};

// ---------------------------------------------------------------- DORES
const cardBase = (p: PromoProps): CSSProperties => ({
  background: p.cores.grafite,
  border: `2px solid ${p.cores.borda}`,
  borderRadius: 28,
  boxShadow: '0 30px 80px rgba(0,0,0,0.55)',
  fontFamily: p.fonteApoio,
  color: p.cores.branco,
});

// Dor 1: o pedido sai da tela e some, deixando só o contorno vazio.
const IlustraPedido: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: frame - 6, fps, config: { damping: 18 } });
  const some = interpolate(frame, [50, 85], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const interroga = spring({ frame: frame - 82, fps, config: { damping: 12 } });
  return (
    <div style={{ position: 'relative', width: 640, height: 330 }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          border: `3px dashed ${p.cores.borda}`,
          borderRadius: 28,
          opacity: some,
        }}
      />
      <div
        style={{
          ...cardBase(p),
          position: 'absolute',
          inset: 0,
          padding: '42px 48px',
          opacity: entra * (1 - some),
          transform: `translate(${some * 520}px, ${(1 - entra) * 60 + some * -80}px) rotate(${some * 14}deg)`,
          filter: `blur(${some * 8}px)`,
        }}
      >
        <div style={{ fontSize: 30, letterSpacing: '0.2em', color: p.cores.cinza }}>PEDIDO · MESA 12</div>
        <div style={{ fontFamily: p.fonteTitulo, fontWeight: 800, fontSize: 64, marginTop: 18 }}>1x X-BURGER</div>
        <div style={{ fontFamily: p.fonteTitulo, fontWeight: 800, fontSize: 64 }}>2x BATATA FRITA</div>
        <div style={{ fontSize: 28, color: p.cores.cinza, marginTop: 16 }}>anotado no papel · 20:14</div>
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: p.fonteTitulo,
          fontWeight: 900,
          fontSize: 200,
          color: p.cores.borda,
          opacity: interroga,
          transform: `scale(${0.6 + 0.4 * interroga})`,
        }}
      >
        ?
      </div>
    </div>
  );
};

// Dor 2: a conta soma errado — o total "pula" para um valor maior e é riscado.
const IlustraConta: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: frame - 6, fps, config: { damping: 18 } });
  const itens = [
    ['2x Pizza Calabresa', '89,80'],
    ['1x Refrigerante 2L', '14,00'],
    ['1x Pizza Calabresa', '44,90'],
  ];
  const duplicado = interpolate(frame, [48, 58], [0, 1], clamp);
  const tremor = frame >= 56 && frame < 70 ? Math.sin(frame * 2.7) * 6 : 0;
  const risco = interpolate(frame, [72, 84], [0, 1], { ...clamp, easing: sai });
  const total = duplicado > 0.5 ? '148,70' : '103,80';
  return (
    <div style={{ ...cardBase(p), width: 640, padding: '40px 48px', opacity: entra, transform: `translateY(${(1 - entra) * 60}px)` }}>
      <div style={{ fontSize: 30, letterSpacing: '0.2em', color: p.cores.cinza, marginBottom: 22 }}>CONTA · MESA 07</div>
      {itens.map(([nome, valor], i) => {
        const visivel = i < 2 ? 1 : duplicado;
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 36,
              padding: '10px 0',
              borderBottom: `1px solid ${p.cores.borda}`,
              opacity: visivel,
              color: i === 2 ? p.cores.cinza : p.cores.branco,
              fontStyle: i === 2 ? 'italic' : 'normal',
            }}
          >
            <span>{nome}</span>
            <span>{valor}</span>
          </div>
        );
      })}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginTop: 22,
          transform: `translateX(${tremor}px)`,
        }}
      >
        <span style={{ fontFamily: p.fonteTitulo, fontWeight: 800, fontSize: 52 }}>TOTAL</span>
        <span style={{ position: 'relative', fontFamily: p.fonteTitulo, fontWeight: 900, fontSize: 76 }}>
          R$ {total}
          <span
            style={{
              position: 'absolute',
              left: -8,
              top: '52%',
              height: 7,
              width: `calc(${risco * 100}% + 16px)`,
              background: p.cores.branco,
              borderRadius: 4,
            }}
          />
        </span>
      </div>
    </div>
  );
};

// Dor 3: a fila no caixa cresce e o tempo de espera dispara.
const IlustraFila: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pessoas = 6;
  const minutos = Math.floor(interpolate(frame, [10, 100], [2, 18], clamp));
  const caixa = spring({ frame: frame - 4, fps, config: { damping: 18 } });
  return (
    <div style={{ width: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 46 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
        <div
          style={{
            ...cardBase(p),
            padding: '26px 30px',
            fontFamily: p.fonteTitulo,
            fontWeight: 800,
            fontSize: 44,
            letterSpacing: '0.06em',
            opacity: caixa,
            transform: `scale(${0.8 + 0.2 * caixa})`,
          }}
        >
          CAIXA
        </div>
        {Array.from({ length: pessoas }).map((_, i) => {
          const s = spring({ frame: frame - 14 - i * 9, fps, config: { damping: 14 } });
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                opacity: s,
                transform: `translateX(${(1 - s) * 120}px)`,
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: p.cores.cinza }} />
              <div
                style={{ width: 62, height: 70, borderRadius: '30px 30px 10px 10px', background: p.cores.cinza, marginTop: 8, opacity: 0.8 }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, fontFamily: p.fonteApoio, color: p.cores.cinza }}>
        <span style={{ fontSize: 32, letterSpacing: '0.18em' }}>ESPERA</span>
        <span style={{ fontFamily: p.fonteTitulo, fontWeight: 900, fontSize: 110, color: p.cores.branco }}>
          {minutos}
          <span style={{ fontSize: 56 }}> MIN</span>
        </span>
      </div>
    </div>
  );
};

const CenaDor: React.FC<{ dor: Dor; p: PromoProps }> = ({ dor, p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const r = spring({ frame, fps, config: { damping: 20 } });
  const t1 = spring({ frame: frame - 4, fps, config: { damping: 18, stiffness: 140 } });
  const t2 = spring({ frame: frame - 10, fps, config: { damping: 18, stiffness: 140 } });
  const ap = interpolate(frame, [26, 40], [0, 1], clamp);
  const Ilustra = { pedido: IlustraPedido, conta: IlustraConta, fila: IlustraFila }[dor.cena];
  const titulo: CSSProperties = { fontFamily: p.fonteTitulo, fontWeight: 900, fontSize: 168, lineHeight: 0.92, textTransform: 'uppercase' };
  return (
    <Cena duracao={DURACAO_DOR}>
      <AbsoluteFill style={{ alignItems: 'center' }}>
        <div style={{ position: 'absolute', top: '13%', width: '86%', textAlign: 'center' }}>
          <div
            style={{
              fontFamily: p.fonteApoio,
              fontSize: 32,
              letterSpacing: '0.32em',
              color: p.cores.cinza,
              opacity: r,
              marginBottom: 26,
            }}
          >
            {dor.rotulo}
          </div>
          <div style={{ ...titulo, color: p.cores.branco, opacity: t1, transform: `translateY(${(1 - t1) * 50}px)` }}>{dor.titulo}</div>
          <div
            style={{
              ...titulo,
              color: 'transparent',
              WebkitTextStroke: `3px ${p.cores.branco}`,
              opacity: t2,
              transform: `translateY(${(1 - t2) * 50}px)`,
            }}
          >
            {dor.contorno}
          </div>
        </div>
        <div style={{ position: 'absolute', top: '47%', display: 'flex', justifyContent: 'center', width: '100%' }}>
          <Ilustra p={p} />
        </div>
        <div
          style={{
            position: 'absolute',
            top: '74%',
            width: '80%',
            textAlign: 'center',
            fontFamily: p.fonteApoio,
            fontSize: 40,
            lineHeight: 1.35,
            color: p.cores.cinza,
            opacity: ap,
            transform: `translateY(${(1 - ap) * 20}px)`,
          }}
        >
          {dor.apoio}
        </div>
      </AbsoluteFill>
    </Cena>
  );
};

const Dores: React.FC<{ p: PromoProps }> = ({ p }) => (
  <>
    {p.dores.map((d, i) => (
      <Sequence key={i} from={i * DURACAO_DOR} durationInFrames={DURACAO_DOR} layout="none">
        <CenaDor dor={d} p={p} />
      </Sequence>
    ))}
  </>
);

// ---------------------------------------------------------------- SOLUÇÃO
// Pedido viaja MESA -> COZINHA -> PAGAMENTO; cada etapa acende em verde com seu benefício.
const ATIVA = [34, 104, 174]; // frame em que cada etapa acende
const CARD_Y = [0.33, 0.5, 0.67]; // centro vertical de cada card (fração da altura)
const CARD_H = 250;

const CardEtapa: React.FC<{ e: Etapa; i: number; p: PromoProps; esmaece: number }> = ({ e, i, p, esmaece }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const entra = spring({ frame: frame - 8 - i * 6, fps, config: { damping: 18 } });
  const liga = spring({ frame: frame - ATIVA[i], fps, config: { damping: 16 } });
  const ativo = frame >= ATIVA[i];
  const brilho = interpolate(frame - ATIVA[i], [0, 8, 40], [0, 1, 0.35], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: '8%',
        right: '8%',
        top: CARD_Y[i] * height - CARD_H / 2,
        height: CARD_H,
        display: 'flex',
        alignItems: 'center',
        gap: 34,
        padding: '0 40px',
        background: p.cores.grafite,
        border: `2px solid ${ativo ? p.cores.neon : p.cores.borda}`,
        borderRadius: 30,
        boxShadow: `0 0 ${60 * brilho}px ${p.cores.neon}${Math.round(brilho * 90)
          .toString(16)
          .padStart(2, '0')}, 0 30px 80px rgba(0,0,0,0.5)`,
        opacity: entra * (1 - esmaece * 0.85),
        transform: `translateY(${(1 - entra) * 60}px) scale(${1 - esmaece * 0.04})`,
      }}
    >
      <div
        style={{
          width: 116,
          height: 116,
          flexShrink: 0,
          borderRadius: 26,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: ativo ? p.cores.neon : 'transparent',
          border: `2px solid ${ativo ? p.cores.neon : p.cores.borda}`,
          fontFamily: p.fonteTitulo,
          fontWeight: 900,
          fontSize: 58,
          color: ativo ? p.cores.fundo : p.cores.cinza,
        }}
      >
        {ativo ? <Check cor={p.cores.fundo} tamanho={72} progresso={liga} /> : `0${i + 1}`}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: p.fonteTitulo, fontWeight: 800, fontSize: 64, color: p.cores.branco, lineHeight: 1 }}>{e.nome}</div>
        <div style={{ fontFamily: p.fonteApoio, fontSize: 30, color: p.cores.cinza, marginTop: 10 }}>{e.detalhe}</div>
        <div
          style={{
            fontFamily: p.fonteTitulo,
            fontWeight: 800,
            fontSize: 40,
            color: p.cores.neon,
            marginTop: 10,
            letterSpacing: '0.03em',
            opacity: liga,
            transform: `translateX(${(1 - liga) * -20}px)`,
          }}
        >
          {e.beneficio}
        </div>
      </div>
      <div
        style={{
          flexShrink: 0,
          fontFamily: p.fonteApoio,
          fontWeight: 700,
          fontSize: 24,
          letterSpacing: '0.12em',
          padding: '12px 18px',
          borderRadius: 999,
          color: ativo ? p.cores.fundo : p.cores.cinza,
          background: ativo ? p.cores.neon : 'transparent',
          border: `2px solid ${ativo ? p.cores.neon : p.cores.borda}`,
          opacity: entra,
        }}
      >
        {ativo ? e.status : 'AGUARDANDO'}
      </div>
    </div>
  );
};

// Linha que liga os cards, desenhada aos poucos, com o "pedido" luminoso viajando por ela.
const Conexao: React.FC<{ p: PromoProps; esmaece: number }> = ({ p, esmaece }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const x = width * 0.08 + 40 + 58; // centro do ícone numerado
  const trechos = [0, 1].map((k) => {
    const y0 = CARD_Y[k] * height + CARD_H / 2;
    const y1 = CARD_Y[k + 1] * height - CARD_H / 2;
    const prog = interpolate(frame, [ATIVA[k] + 12, ATIVA[k + 1]], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    return { y0, y1, prog };
  });
  return (
    <AbsoluteFill style={{ opacity: 1 - esmaece * 0.85 }}>
      {trechos.map(({ y0, y1, prog }, k) => (
        <div key={k}>
          <div style={{ position: 'absolute', left: x - 2, top: y0, width: 4, height: y1 - y0, background: p.cores.borda }} />
          <div
            style={{
              position: 'absolute',
              left: x - 2,
              top: y0,
              width: 4,
              height: (y1 - y0) * prog,
              background: p.cores.neon,
              boxShadow: `0 0 18px ${p.cores.neon}`,
            }}
          />
          {prog > 0 && prog < 1 ? (
            <div
              style={{
                position: 'absolute',
                left: x - 14,
                top: y0 + (y1 - y0) * prog - 14,
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: p.cores.neon,
                boxShadow: `0 0 30px 8px ${p.cores.neon}aa`,
              }}
            />
          ) : null}
        </div>
      ))}
    </AbsoluteFill>
  );
};

const Solucao: React.FC<{ p: PromoProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tit = spring({ frame, fps, config: { damping: 20, stiffness: 120 } });
  const INICIO_BENEFICIOS = 214;
  const esmaece = interpolate(frame, [INICIO_BENEFICIOS - 6, INICIO_BENEFICIOS + 10], [0, 1], clamp);
  return (
    <Cena duracao={DURACAO_SOLUCAO}>
      <AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            top: '9%',
            left: '7%',
            right: '7%',
            textAlign: 'center',
            fontFamily: p.fonteTitulo,
            fontWeight: 900,
            fontSize: 112,
            lineHeight: 0.95,
            textTransform: 'uppercase',
            opacity: tit * (1 - esmaece),
            transform: `translateY(${(1 - tit) * 40}px)`,
          }}
        >
          <Marcado texto={p.solucao.titulo} cor={p.cores.branco} destaque={p.cores.neon} />
        </div>
        <Conexao p={p} esmaece={esmaece} />
        {p.solucao.etapas.slice(0, 3).map((e, i) => (
          <CardEtapa key={i} e={e} i={i} p={p} esmaece={esmaece} />
        ))}
        {/* Fecho da cena: os benefícios em destaque, um por vez */}
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: esmaece }}>
          <div
            style={{
              textAlign: 'center',
              fontFamily: p.fonteTitulo,
              fontWeight: 900,
              fontSize: 150,
              lineHeight: 1,
              textTransform: 'uppercase',
              padding: '40px 60px',
              borderRadius: 40,
              background: `radial-gradient(ellipse, ${p.cores.fundo}f2 30%, ${p.cores.fundo}00 75%)`,
            }}
          >
            {p.solucao.beneficios.map((b, i) => {
              const s = spring({ frame: frame - INICIO_BENEFICIOS - i * 12, fps, config: { damping: 16, stiffness: 140 } });
              return (
                <div key={i} style={{ opacity: s, transform: `translateY(${(1 - s) * 40}px)`, filter: `blur(${(1 - s) * 6}px)` }}>
                  <Marcado texto={b} cor={p.cores.branco} destaque={p.cores.neon} />
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </Cena>
  );
};

// ---------------------------------------------------------------- composição
export const Promo: React.FC<PromoProps> = (p) => {
  const { fps } = useVideoConfig();
  let cursor = 0;
  const total = duracaoTotal(p);
  const blocos = p.cenas.map((c) => {
    const d = duracaoCena(c, p);
    const bloco = { c, from: cursor, d };
    cursor += d - TRANSICAO;
    return bloco;
  });
  return (
    <AbsoluteFill>
      <Fundo p={p} />
      {blocos.map(({ c, from, d }) => (
        <Sequence key={c} from={from} durationInFrames={d} layout="none">
          {c === 'gancho' ? <Gancho p={p} /> : c === 'dores' ? <Dores p={p} /> : c === 'solucao' ? <Solucao p={p} /> : <Fechamento p={p} />}
        </Sequence>
      ))}
      {p.musica ? (
        <Audio
          src={staticFile(p.musica.arquivo)}
          volume={(f) => p.musica!.volume * Math.min(interpolate(f, [0, fps], [0, 1], clamp), interpolate(f, [total - fps * 1.5, total], [1, 0], clamp))}
        />
      ) : null}
    </AbsoluteFill>
  );
};
