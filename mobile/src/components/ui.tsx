import React from 'react';
import {
  ActivityIndicator,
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
import { colors, fontScale, MAX_CONTENT_WIDTH, radius, space } from '../lib/theme';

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
  const pad = width < 360 ? space(4) : space(5);
  const column: ViewStyle = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingHorizontal: pad };
  return (
    <SafeAreaView style={styles.safe} edges={edges} testID={testID}>
      {scroll ? (
        <ScrollView contentContainerStyle={[column, { paddingBottom: space(8) }]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[column, { flex: 1 }]}>{children}</View>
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

export function T({
  children,
  size = 16,
  weight = '400',
  color = colors.ink,
  style,
  center,
  testID,
  numberOfLines,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: TextStyle['fontWeight'];
  color?: string;
  style?: StyleProp<TextStyle>;
  center?: boolean;
  testID?: string;
  numberOfLines?: number;
}) {
  const s = useScaled();
  return (
    <Text
      testID={testID}
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.6}
      style={[{ fontSize: s(size), lineHeight: Math.round(s(size) * 1.35), fontWeight: weight, color }, center && { textAlign: 'center' }, style]}
    >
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
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = variant === 'primary' ? colors.ink : variant === 'secondary' ? colors.card : 'transparent';
  const fg = variant === 'primary' ? '#fff' : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      testID={testID}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        variant === 'secondary' && styles.btnSecondary,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <T size={17} weight="700" color={fg} center>
          {icon ? `${icon}  ` : ''}
          {title}
        </T>
      )}
    </Pressable>
  );
}

export function Card({ children, style, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <View testID={testID} style={[styles.card, style]}>
      {children}
    </View>
  );
}

export function Option({
  label,
  sub,
  selected,
  onPress,
  emoji,
  testID,
}: {
  label: string;
  sub?: string;
  selected: boolean;
  onPress: () => void;
  emoji?: string;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionOn]}
    >
      {emoji ? <T size={22}>{emoji}</T> : null}
      <View style={{ flex: 1 }}>
        <T size={17} weight="600" color={selected ? '#fff' : colors.ink}>
          {label}
        </T>
        {sub ? (
          <T size={13} color={selected ? '#F5E9DC' : colors.inkSoft}>
            {sub}
          </T>
        ) : null}
      </View>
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
  return (
    <View style={styles.stepper} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="decrease"
        testID={testID ? `${testID}-minus` : undefined}
        onPress={() => onChange(round(Math.max(min, value - step)))}
        style={[styles.stepBtn, { width: size, height: size }]}
        hitSlop={8}
      >
        <T size={compact ? 18 : 22} weight="700">−</T>
      </Pressable>
      <T size={compact ? 15 : 20} weight="700" style={{ minWidth: compact ? 44 : 88, textAlign: 'center' }} testID={testID ? `${testID}-value` : undefined}>
        {format(value)}
      </T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="increase"
        testID={testID ? `${testID}-plus` : undefined}
        onPress={() => onChange(round(Math.min(max, value + step)))}
        style={[styles.stepBtn, { width: size, height: size }]}
        hitSlop={8}
      >
        <T size={compact ? 18 : 22} weight="700">+</T>
      </Pressable>
    </View>
  );
}

export function Row({ children, style, gap = space(3), testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; testID?: string }) {
  return <View testID={testID} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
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
  btnSecondary: { borderWidth: 1.5, borderColor: colors.line },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space(4),
    borderWidth: 1,
    borderColor: colors.line,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    padding: space(4),
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.line,
    marginBottom: space(3),
    minHeight: 60,
  },
  optionOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  stepBtn: {
    borderRadius: radius.pill,
    backgroundColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
