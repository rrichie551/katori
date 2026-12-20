import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../lib/theme';

export type IconName =
  | 'camera' | 'image' | 'pencil' | 'search' | 'close' | 'check' | 'chevron' | 'back'
  | 'today' | 'chart' | 'settings' | 'flame' | 'plus' | 'minus' | 'sparkle' | 'leaf' | 'share';

/** Hand-drawn line icons in one consistent stroke, so nothing looks like a stock icon pack. */
export function Icon({ name, size = 22, color = colors.ink, strokeWidth = 1.7 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'camera' && (<><Path {...p} d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" /><Circle {...p} cx="12" cy="12.5" r="3.5" /></>)}
      {name === 'image' && (<><Rect {...p} x="3.5" y="4.5" width="17" height="15" rx="3" /><Circle {...p} cx="9" cy="10" r="1.6" /><Path {...p} d="m4.5 17 4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5" /></>)}
      {name === 'pencil' && <Path {...p} d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16zM13.5 6.5l4 4" />}
      {name === 'search' && (<><Circle {...p} cx="11" cy="11" r="6.5" /><Path {...p} d="m16 16 4 4" /></>)}
      {name === 'close' && <Path {...p} d="M6 6l12 12M18 6 6 18" />}
      {name === 'check' && <Path {...p} d="m5 12.5 4.5 4.5L19 7.5" />}
      {name === 'chevron' && <Path {...p} d="m9.5 6 6 6-6 6" />}
      {name === 'back' && <Path {...p} d="M19 12H5m6-6-6 6 6 6" />}
      {name === 'today' && (<><Circle {...p} cx="12" cy="12" r="8" /><Path {...p} d="M12 4a8 8 0 0 1 8 8h-8z" fill={color} /></>)}
      {name === 'chart' && <Path {...p} d="M5 19V11M10 19V5M15 19v-6M20 19V9" />}
      {name === 'settings' && (<><Circle {...p} cx="12" cy="12" r="3" /><Path {...p} d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></>)}
      {name === 'flame' && <Path {...p} d="M12 21c3.6 0 6-2.4 6-5.8 0-3.7-3-5.7-3.6-9.2-2.2 1.3-3.4 3.4-3.4 5.4-1-.6-1.6-1.7-1.7-2.9C7.6 10 6 12.4 6 15.2 6 18.6 8.4 21 12 21z" />}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'minus' && <Path {...p} d="M5 12h14" />}
      {name === 'sparkle' && <Path {...p} d="M12 3.5c.6 4 2.5 5.9 6.5 6.5-4 .6-5.9 2.5-6.5 6.5-.6-4-2.5-5.9-6.5-6.5 4-.6 5.9-2.5 6.5-6.5zM18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.2-2.2.9-2.5 2.5-.3-1.6-1-2.3-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5z" />}
      {name === 'leaf' && <Path {...p} d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14zM5 19l7-7" />}
      {name === 'share' && <Path {...p} d="M12 15V4m-4 4 4-4 4 4M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12" />}
    </Svg>
  );
}
