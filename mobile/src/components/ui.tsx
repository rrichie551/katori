import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontScale, fonts, MAX_CONTENT_WIDTH, radius, shadow, space } from '../lib/theme';
import { Icon, IconName } from './icons';

let Haptics: { selectionAsync?: () => Promise<void> } | null = null;
try {
  Haptics = Platform.OS === 'web' ? null : require('expo-haptics');
} catch {}
export const tick = () => {
  Haptics?.selectionAsync?.().catch(() => {});
};

/** Gentle rise-and-fade when a screen appears. */
export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Full-height screen with safe areas, optional scrolling and a centred column on wide screens. */
export function Screen({
  children,
  scroll = true,
  footer,
  testID,
  edges = ['top', 'left', 'right', 'bottom'],
}: {
  children: React.ReactNode;
  scroll?: boolean;
  footer?: React.ReactNode;
  testID?: string;
  edges?: ('top' | 'left' | 'right' | 'bottom')[];
}) {
  const { width } = useWindowDimensions();
  const pad = width < 360 ? space(5) : space(6);
  const column: ViewStyle = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingHorizontal: pad };
  return (
    <SafeAreaView style={styles.safe} edges={edges} testID={testID}>
      {scroll ? (
        <ScrollView contentContainerStyle={[column, { paddingBottom: space(10) }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <FadeIn>{children}</FadeIn>
        </ScrollView>
      ) : (
        <FadeIn style={[column, { flex: 1 }]}>{children}</FadeIn>
      )}
      {footer ? <View style={[column, { paddingBottom: space(3), paddingTop: space(2) }]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function useScaled() {
  const { width } = useWindowDimensions();
  const k = fontScale(width);
  return (size: number) => Math.round(size * k);
}

type Weight = TextStyle['fontWeight'];
const familyFor = (w: Weight) => (w === '500' ? fonts.medium : w === '600' || w === '700' || w === '800' || w === 'bold' ? fonts.semibold : fonts.regular);

/**
 * Text. `display` uses the serif for headlines and big numbers; everything else is Inter.
 */
export function T({
  children,
  size = 16,
  weight = '400',
  color = colors.ink,
  style,
  center,
  testID,
  numberOfLines,
  display,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: Weight;
  color?: string;
  style?: StyleProp<TextStyle>;
  center?: boolean;
  testID?: string;
  numberOfLines?: number;
  display?: boolean;
}) {
  const s = useScaled();
  const fs = s(size);
  const base: TextStyle = display
    ? { fontFamily: fonts.display, fontSize: fs, lineHeight: Math.round(fs * 1.12), letterSpacing: -0.3, color }
    : { fontFamily: familyFor(weight), fontSize: fs, lineHeight: Math.round(fs * 1.42), color, letterSpacing: size >= 20 ? -0.2 : 0 };
  return (
    <Text testID={testID} numberOfLines={numberOfLines} maxFontSizeMultiplier={1.6} style={[base, center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  testID,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const fg = variant === 'primary' ? '#FFFFFF' : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      testID={testID}
      disabled={disabled || loading}
      onPress={() => {
        tick();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        variant === 'primary' && styles.btnPrimary,
        variant === 'secondary' && styles.btnSecondary,
        variant === 'ghost' && styles.btnGhost,
        { opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          {icon ? <Icon name={icon} size={20} color={fg} /> : null}
          <T size={16} weight="600" color={fg} center>
            {title}
          </T>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ name, onPress, label, testID, size = 22 }: { name: IconName; onPress: () => void; label: string; testID?: string; size?: number }) {
  return (
    <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label} testID={testID} style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={name} size={size} color={colors.inkSoft} />
    </Pressable>
  );
}

export function Card({ children, style, testID, flat }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string; flat?: boolean }) {
  return (
    <View testID={testID} style={[styles.card, !flat && shadow, style]}>
      {children}
    </View>
  );
}

export function Option({
  label,
  sub,
  selected,
  onPress,
  testID,
}: {
  label: string;
  sub?: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      style={[styles.option, selected && styles.optionOn]}
    >
      <View style={{ flex: 1 }}>
        <T size={16} weight="500">
          {label}
        </T>
        {sub ? (
          <T size={13} color={colors.inkSoft}>
            {sub}
          </T>
        ) : null}
      </View>
      <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <Icon name="check" size={14} color="#fff" strokeWidth={2.4} /> : null}</View>
    </Pressable>
  );
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min,
  max,
  format = (v: number) => String(v),
  testID,
  compact,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min: number;
  max: number;
  format?: (v: number) => string;
  testID?: string;
  compact?: boolean;
}) {
  const size = compact ? 34 : 44;
  const round = (v: number) => Math.round(v * 100) / 100;
  const btn = (dir: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'decrease' : 'increase'}
      testID={testID ? `${testID}-${dir < 0 ? 'minus' : 'plus'}` : undefined}
      onPress={() => {
        tick();
        onChange(round(dir < 0 ? Math.max(min, value - step) : Math.min(max, value + step)));
      }}
      style={({ pressed }) => [styles.stepBtn, { width: size, height: size, opacity: pressed ? 0.6 : 1 }]}
      hitSlop={8}
    >
      <Icon name={dir < 0 ? 'minus' : 'plus'} size={compact ? 16 : 18} strokeWidth={2} />
    </Pressable>
  );
  return (
    <View style={styles.stepper} testID={testID}>
      {btn(-1)}
      <T size={compact ? 15 : 18} weight="600" style={{ minWidth: compact ? 44 : 88, textAlign: 'center' }} testID={testID ? `${testID}-value` : undefined}>
        {format(value)}
      </T>
      {btn(1)}
    </View>
  );
}

export function Row({ children, style, gap = space(3), testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; testID?: string }) {
  return (
    <View testID={testID} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>
      {children}
    </View>
  );
}

export function Pill({ children, tone = 'neutral', testID }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'leaf'; testID?: string }) {
  const bg = tone === 'accent' ? colors.accentSoft : tone === 'leaf' ? colors.leafSoft : colors.sunk;
  return (
    <View testID={testID} style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: space(3), paddingVertical: space(1.5), flexDirection: 'row', alignItems: 'center', gap: space(1.5) }}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  btn: {
    minHeight: 54,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space(5),
  },
  btnPrimary: { backgroundColor: colors.ink },
  btnSecondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  btnGhost: { backgroundColor: 'transparent', minHeight: 44 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sunk },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space(5),
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    paddingVertical: space(4),
    paddingHorizontal: space(5),
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.card,
    marginBottom: space(2.5),
    minHeight: 60,
  },
  optionOn: { borderColor: colors.ink },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  stepBtn: {
    borderRadius: radius.pill,
    backgroundColor: colors.sunk,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
