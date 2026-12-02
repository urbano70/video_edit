import type { PromoProps } from './Promo';

// Textos e cores padrão do promo "Chega de comandas confusas" (FECHACONTA.app).
// Para outro vídeo, copie Projetos/promo-comandas.json e altere só os textos.
export const promoPadrao: PromoProps = {
  cores: {
    fundo: '#030505',
    neon: '#8FF607',
    neon2: '#24C900',
    branco: '#FFFFFF',
    grafite: '#121614',
    cinza: '#B0B0B0',
    borda: '#303830',
  },
  fonteTitulo: 'Barlow Condensed',
  fonteApoio: 'Arial, Helvetica, "Liberation Sans", sans-serif',
  cenas: ['gancho', 'dores', 'solucao', 'fechamento'],
  logo: 'logo.png',
  logoOrigem: 'Estilo/marca/logo.png',
  gancho: { titulo: 'CHEGA DE\n*COMANDAS CONFUSAS*' },
  fechamento: {
    chamada: 'SUA OPERAÇÃO\nINTEIRA *SOB CONTROLE*',
    botao: 'SOLICITE UMA DEMONSTRAÇÃO',
    site: 'FECHACONTA.APP',
  },
  dores: [
    { rotulo: 'PROBLEMA 01', titulo: 'PEDIDO', contorno: 'PERDIDO', cena: 'pedido', apoio: 'O cliente esperando. A cozinha sem saber.' },
    { rotulo: 'PROBLEMA 02', titulo: 'ERRO NA', contorno: 'CONTA', cena: 'conta', apoio: 'Item cobrado em dobro. Cliente insatisfeito.' },
    { rotulo: 'PROBLEMA 03', titulo: 'FILA NO', contorno: 'CAIXA', cena: 'fila', apoio: 'Tempo perdido. Mesa que não gira.' },
  ],
  solucao: {
    titulo: 'DA MESA À COZINHA,\n*TUDO CONECTADO*',
    etapas: [
      { nome: 'MESA 07', detalhe: '1x X-Burger · 2x Batata Frita', status: 'ENVIADO', beneficio: 'PEDIDO NA HORA, SEM PAPEL' },
      { nome: 'COZINHA', detalhe: 'Pedido na tela, em tempo real', status: 'PRONTO', beneficio: 'NADA SE PERDE' },
      { nome: 'PAGAMENTO', detalhe: 'Conta fechada · R$ 103,80', status: 'PAGO', beneficio: 'CONTA CERTA, CAIXA ÁGIL' },
    ],
    beneficios: ['MAIS *CONTROLE*', 'MENOS *ERROS*', 'MAIS *AGILIDADE*'],
  },
  musica: null,
};
