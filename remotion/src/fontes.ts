// Fontes embutidas no bundle (não dependem da rede na hora do render).
// Barlow Condensed: fonte de títulos e legendas do FECHACONTA (Bold/ExtraBold/Black).
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/900.css';
import { continueRender, delayRender } from 'remotion';

const espera = delayRender('Carregando fontes');
Promise.all(['600', '700', '800', '900'].map((peso) => document.fonts.load(`${peso} 64px "Barlow Condensed"`)))
  .catch(() => undefined)
  .finally(() => continueRender(espera));
