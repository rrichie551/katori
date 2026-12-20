// Katori design tokens: warm paper, ink, one spice accent. Calm and restrained.
export const colors = {
  bg: '#F7F4EE',
  card: '#FFFFFF',
  sunk: '#F0EBE2',
  ink: '#1A1714',
  inkSoft: '#6B625A',
  muted: '#A39A91',
  line: '#E9E2D7',
  accent: '#C9772A',
  accentSoft: '#F6E6D2',
  leaf: '#3E7D5A',
  leafSoft: '#E3EFE7',
  chilli: '#B9533C',
  protein: '#B9533C',
  carbs: '#D3A04A',
  fat: '#5E7FAE',
  // kept for older imports
  turmeric: '#C9772A',
  turmericDark: '#A9601C',
  overlay: 'rgba(26,23,20,0.45)',
};

export const fonts = {
  display: 'InstrumentSerif_400Regular',
  displayItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
};

export const radius = { sm: 10, md: 18, lg: 26, pill: 999 };
export const space = (n: number) => n * 4;

export const shadow = {
  shadowColor: '#3B2A1A',
  shadowOpacity: 0.06,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};

/** Content never stretches wider than this on tablets and foldables. */
export const MAX_CONTENT_WIDTH = 560;

/** Scales a font size gently with screen width (320px phones up to tablets). */
export function fontScale(width: number): number {
  const w = Math.min(Math.max(width, 320), MAX_CONTENT_WIDTH);
  return 0.92 + ((w - 320) / (MAX_CONTENT_WIDTH - 320)) * 0.16; // 0.92 .. 1.08
}
