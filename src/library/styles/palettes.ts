/**
 * styles/ — visual skins / art-styles.
 * A style NEVER moves joints; it only provides colors, outline and glow.
 * The rig (characters/) reads its colors from the active style, so the same
 * skeleton can wear many looks (Rule 5).
 */

export interface Style {
  name: string;
  palette: {
    skin: string;
    hair: string;
    shirt: string;
    pants: string;
    shoe: string;
    accent: string;
    glow: string;
  };
  outline?: string;
  outlineWidth?: number;
}

export const STYLES: Record<string, Style> = {
  'hero-default': {
    name: 'hero-default',
    palette: {
      skin: '#f2c79b',
      hair: '#2a1a12',
      shirt: '#e07b39',
      pants: '#1e293b',
      shoe: '#0f172a',
      accent: '#ffd479',
      glow: '#66ccff',
    },
  },
  'divine-gold': {
    name: 'divine-gold',
    palette: {
      skin: '#f6d3a8',
      hair: '#1a1208',
      shirt: '#ffcc55',
      pants: '#7a4a10',
      shoe: '#3a2408',
      accent: '#fff2b0',
      glow: '#ffcc55',
    },
    outline: '#5a3a08',
    outlineWidth: 0.03,
  },
  'noir': {
    name: 'noir',
    palette: {
      skin: '#c9c9c9',
      hair: '#101010',
      shirt: '#2a2a2a',
      pants: '#151515',
      shoe: '#000000',
      accent: '#8899aa',
      glow: '#5f7fa8',
    },
    outline: '#000000',
    outlineWidth: 0.04,
  },
};

export const getStyle = (name?: string): Style =>
  (name && STYLES[name]) || STYLES['hero-default'];
