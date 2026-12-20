import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { colors, radius, space } from '../lib/theme';
import { T } from './ui';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function Ring({
  size,
  stroke = 12,
  progress,
  color = colors.accent,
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
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: p, duration: 700, useNativeDriver: false }).start();
  }, [anim, p]);
  const offset = anim.interpolate({ inputRange: [0, 1], outputRange: [c, 0] });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.sunk} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={progress > 1 ? colors.chilli : color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={offset}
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
      <T size={12} color={colors.inkSoft} numberOfLines={1}>
        {label}
      </T>
      <T size={15} weight="600" numberOfLines={1}>
        {Math.round(value)}
        <T size={13} color={colors.muted}> / {target}g</T>
      </T>
      <View style={{ height: 6, backgroundColor: colors.sunk, borderRadius: radius.pill, marginTop: space(1), overflow: 'hidden' }}>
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
            rx={Math.min(8, bw * 0.3)}
            fill={v > target ? colors.chilli : colors.accent}
            opacity={0.9}
          />
        );
      })}
      <Line x1={8} x2={width - 8} y1={ty} y2={ty} stroke={colors.inkSoft} strokeDasharray="3 5" strokeWidth={1} />
      {labels.map((l, i) => (
        <SvgText key={i} x={8 + i * bw + bw / 2} y={h - 4} fontSize={11} fill={colors.muted} textAnchor="middle">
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
      <Polyline points={pts} fill="none" stroke={colors.leaf} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <Circle key={i} cx={12 + i * step} cy={h - 12 - ((p - min) / (max - min)) * (h - 24)} r={3.5} fill={colors.card} stroke={colors.leaf} strokeWidth={2} />
      ))}
    </Svg>
  );
}
