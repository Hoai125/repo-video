import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

export const W = 1920;
export const H = 1080;
export const FPS = 30;

export const C = {
  bg: '#0E100E',
  floor: '#1A1F1A',
  land: '#181D18',
  landVN: '#232B24',
  border: 'rgba(236,228,208,0.26)',
  borderVN: 'rgba(236,228,208,0.55)',
  contour: 'rgba(214,206,182,0.10)',
  contourHi: 'rgba(214,206,182,0.20)',
  river: '#4F7480',
  road: 'rgba(236,228,208,0.20)',
  cream: '#ECE4D0',
  creamDim: 'rgba(236,228,208,0.66)',
  muted: 'rgba(236,228,208,0.42)',
  faint: 'rgba(236,228,208,0.16)',
  // French Union positions: cool and neutral, never the accent.
  fr: '#8FA4B4',
  frDim: 'rgba(143,164,180,0.45)',
  // The one accent: the advance, the encirclement, the victory.
  red: '#D23A2F',
  redHi: '#F0574A',
  // Only for the star on the flag.
  gold: '#E2B341',
};

export const F = {
  serif: '"Playfair Display", Georgia, serif',
  sans: '"Inter Variable", Inter, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
};

// Passing Vietnamese sample text makes the browser fetch the vietnamese unicode-range faces.
const VI = 'ĐIỆN BIÊN PHỦ Điện Biên Phủ Độc Lập Hồng Cúm Mường Thanh ngày đêm';

export const useDbpFonts = () => {
  const [handle] = useState(() => delayRender('dbp-fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load('700 100px "Playfair Display"', VI),
      document.fonts.load('italic 400 100px "Playfair Display"', VI),
      document.fonts.load('400 20px "JetBrains Mono"', VI),
      document.fonts.load('600 20px "JetBrains Mono"', VI),
      document.fonts.load('400 20px "Inter Variable"', VI),
      document.fonts.load('600 20px "Inter Variable"', VI),
    ]).then(() => continueRender(handle));
  }, [handle]);
};
