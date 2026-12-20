// Katori brand: turmeric, chilli, leaf green on warm cream.
export const colors = {
  bg: '#FFF8EE',
  card: '#FFFFFF',
  ink: '#2B1D14',
  inkSoft: '#6E5A4B',
  muted: '#A8968A',
  line: '#F0E3D2',
  turmeric: '#F2A516',
  turmericDark: '#D98A00',
  chilli: '#E0482F',
  leaf: '#2F9E5B',
  leafSoft: '#E4F4EA',
  protein: '#E0482F',
  carbs: '#F2A516',
  fat: '#4C7BD9',
  overlay: 'rgba(43,29,20,0.55)',
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const space = (n: number) => n * 4;

/** Content never stretches wider than this on tablets and foldables. */
export const MAX_CONTENT_WIDTH = 560;

/** Scales a font size gently with screen width (320px phones up to tablets). */
export function fontScale(width: number): number {
  const w = Math.min(Math.max(width, 320), MAX_CONTENT_WIDTH);
  return 0.92 + ((w - 320) / (MAX_CONTENT_WIDTH - 320)) * 0.16; // 0.92 .. 1.08
}
