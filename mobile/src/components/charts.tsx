import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { colors, radius, space } from '../lib/theme';
import { T } from './ui';

export function Ring({
  size,
  stroke = 14,
  progress,
  color = colors.turmeric,
  children,
}: {
  size: number;
  stroke?: number;
  progress: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(Math.max(progress, 0), 1);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.line} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={progress > 1 ? colors.chilli : color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - p)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function MacroBar({ label, value, target, color, testID }: { label: string; value: number; target: number; color: string; testID?: string }) {
  const pct = target > 0 ? Math.min(value / target, 1) : 0;
  return (
    <View style={{ flex: 1, minWidth: 0 }} testID={testID}>
      <T size={13} color={colors.inkSoft} numberOfLines={1}>
        {label}
      </T>
      <T size={15} weight="700" numberOfLines={1}>
        {Math.round(value)}/{target}g
      </T>
      <View style={{ height: 8, backgroundColor: colors.line, borderRadius: radius.pill, marginTop: space(1), overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color, borderRadius: radius.pill }} />
      </View>
    </View>
  );
}

/** Simple 7-bar chart of daily calories against the target. */
export function WeekBars({ days, target, width, labels }: { days: number[]; target: number; width: number; labels: string[] }) {
  const h = 150;
  const max = Math.max(target * 1.3, ...days, 1);
  const bw = (width - 16) / days.length;
  const ty = h - 20 - (target / max) * (h - 30);
  return (
    <Svg width={width} height={h}>
      {days.map((v, i) => {
        const bh = (v / max) * (h - 30);
        return (
          <Rect
            key={i}
            x={8 + i * bw + bw * 0.2}
            y={h - 20 - bh}
            width={bw * 0.6}
            height={Math.max(bh, 2)}
            rx={6}
            fill={v > target ? colors.chilli : colors.turmeric}
          />
        );
      })}
      <Line x1={8} x2={width - 8} y1={ty} y2={ty} stroke={colors.leaf} strokeDasharray="6 6" strokeWidth={2} />
      {labels.map((l, i) => (
        <SvgText key={i} x={8 + i * bw + bw / 2} y={h - 4} fontSize={11} fill={colors.inkSoft} textAnchor="middle">
          {l}
        </SvgText>
      ))}
    </Svg>
  );
}

export function WeightLine({ points, width }: { points: number[]; width: number }) {
  const h = 120;
  if (points.length < 2) return null;
  const min = Math.min(...points) - 1;
  const max = Math.max(...points) + 1;
  const step = (width - 24) / (points.length - 1);
  const pts = points.map((p, i) => `${12 + i * step},${h - 12 - ((p - min) / (max - min)) * (h - 24)}`).join(' ');
  return (
    <Svg width={width} height={h}>
      <Polyline points={pts} fill="none" stroke={colors.leaf} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <Circle key={i} cx={12 + i * step} cy={h - 12 - ((p - min) / (max - min)) * (h - 24)} r={4} fill={colors.leaf} />
      ))}
    </Svg>
  );
}
