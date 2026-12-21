import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { MacroBar, Ring } from '../../components/charts';
import { Icon, IconName } from '../../components/icons';
import { Button, Card, Pill, Row, Screen, T, tick } from '../../components/ui';
import { dayKey, MealSlot, streak } from '../../lib/date';
import { entryMacros, totalsForDay, useStore } from '../../lib/store';
import { colors, MAX_CONTENT_WIDTH, radius, space } from '../../lib/theme';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export default function Today() {
  const { state, dispatch, t } = useStore();
  const { width, height } = useWindowDimensions();
  // Short phones (e.g. 640 dp tall): tighten the top so the three log actions stay above the fold.
  const compact = height < 720;
  const today = dayKey();
  const totals = useMemo(() => totalsForDay(state.logs, today), [state.logs, today]);
  const targets = state.targets ?? { calories: 2000, protein: 60, carbs: 250, fat: 60 };
  const left = targets.calories - totals.calories;
  const days = useMemo(() => new Set(state.logs.map((l) => l.day)), [state.logs]);
  const s = streak(days, today);
  const todays = state.logs.filter((l) => l.day === today);
  const ringSize = Math.min(Math.min(width, MAX_CONTENT_WIDTH) - 110, compact ? 150 : 210);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('today.greeting.morning') : hour < 17 ? t('today.greeting.afternoon') : t('today.greeting.evening');
  const dateLabel = new Date().toLocaleDateString(state.lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <Screen testID="today" edges={['top', 'left', 'right']}>
      <Row style={{ justifyContent: 'space-between', marginTop: space(compact ? 2 : 4), alignItems: 'flex-start' }}>
        <View style={{ flexShrink: 1 }}>
          <T size={13} weight="500" color={colors.muted}>{dateLabel}</T>
          <T size={compact ? 28 : 34} display>{greeting}</T>
        </View>
        {s > 0 ? (
          <Pill tone="accent" testID="streak">
            <Icon name="flame" size={15} color={colors.accent} strokeWidth={1.9} />
            <T size={13} weight="600" color={colors.accent}>{t('today.streak', { n: s })}</T>
          </Pill>
        ) : null}
      </Row>

      <Card style={{ marginTop: space(compact ? 4 : 6), alignItems: 'center', paddingVertical: space(compact ? 4 : 7) }}>
        <Ring size={ringSize} progress={totals.calories / targets.calories}>
          <T size={compact ? 42 : 52} display testID="cal-left">{Math.abs(Math.round(left)).toLocaleString('en-IN')}</T>
          <T size={13} color={colors.inkSoft}>{t('common.kcal')} {left >= 0 ? t('today.left') : t('today.over')}</T>
        </Ring>
        <Row style={{ marginTop: space(compact ? 3 : 5), justifyContent: 'center', alignSelf: 'stretch' }} gap={space(8)}>
          <Stat label={t('today.eaten')} value={Math.round(totals.calories)} />
          <View style={{ width: 1, height: 28, backgroundColor: colors.line }} />
          <Stat label={t('today.goal')} value={targets.calories} />
        </Row>
        <Row style={{ marginTop: space(compact ? 4 : 6), alignSelf: 'stretch', alignItems: 'flex-start' }} gap={space(4)}>
          <MacroBar label={t('common.protein')} value={totals.protein} target={targets.protein} color={colors.protein} testID="bar-protein" />
          <MacroBar label={t('common.carbs')} value={totals.carbs} target={targets.carbs} color={colors.carbs} />
          <MacroBar label={t('common.fat')} value={totals.fat} target={targets.fat} color={colors.fat} />
        </Row>
      </Card>

      <Button testID="btn-scan" style={{ marginTop: space(compact ? 4 : 5) }} icon="camera" title={t('today.scan')} onPress={() => router.push('/scan?mode=camera')} />
      <Row style={{ marginTop: space(compact ? 1 : 3), justifyContent: 'center' }} gap={space(2)}>
        <Quiet testID="btn-type" icon="pencil" label={t('today.type')} onPress={() => router.push('/scan?mode=text')} />
        <Quiet testID="btn-search" icon="search" label={t('today.search')} onPress={() => router.push('/search')} />
      </Row>

      <T size={24} display style={{ marginTop: space(9), marginBottom: space(3) }}>{t('today.meals')}</T>
      {todays.length === 0 ? (
        <Card flat style={{ backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', alignItems: 'center', paddingVertical: space(8) }}>
          <Icon name="leaf" size={22} color={colors.muted} />
          <T color={colors.inkSoft} center style={{ marginTop: space(2) }} testID="empty">{t('today.empty')}</T>
        </Card>
      ) : (
        SLOTS.filter((slot) => todays.some((l) => l.slot === slot)).map((slot) => (
          <View key={slot} style={{ marginBottom: space(4) }}>
            <T size={12} weight="500" color={colors.muted} style={{ marginBottom: space(2), textTransform: 'uppercase', letterSpacing: 1 }}>{t(`slot.${slot}`)}</T>
            <Card style={{ paddingVertical: space(1) }}>
              {todays
                .filter((l) => l.slot === slot)
                .map((l, idx, arr) => {
                  const m = entryMacros(l);
                  return (
                    <Row key={l.id} style={{ paddingVertical: space(3.5), borderBottomWidth: idx < arr.length - 1 ? 1 : 0, borderBottomColor: colors.sunk }} testID={`log-${l.id}`}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <T size={15} weight="500" numberOfLines={2}>{state.lang === 'hi' && l.nameHi ? l.nameHi : l.name}</T>
                        <T size={12} color={colors.muted} numberOfLines={1}>
                          {l.quantity !== 1 ? `${l.quantity} × ` : ''}{l.portion} · P {Math.round(m.protein)} · C {Math.round(m.carbs)} · F {Math.round(m.fat)}
                        </T>
                      </View>
                      <T size={20} display>{m.calories}</T>
                      <Pressable onPress={() => { tick(); dispatch({ type: 'removeLog', id: l.id }); }} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('today.delete')} testID={`del-${l.id}`}>
                        <Icon name="close" size={16} color={colors.muted} />
                      </Pressable>
                    </Row>
                  );
                })}
            </Card>
          </View>
        ))
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T size={12} color={colors.muted}>{label}</T>
      <T size={17} weight="600">{value.toLocaleString('en-IN')}</T>
    </View>
  );
}

function Quiet({ icon, label, onPress, testID }: { icon: IconName; label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={() => { tick(); onPress(); }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space(2), paddingVertical: space(2.5), paddingHorizontal: space(4), borderRadius: radius.pill, backgroundColor: pressed ? colors.sunk : 'transparent' })}
    >
      <Icon name={icon} size={18} color={colors.inkSoft} />
      <T size={14} weight="500" color={colors.inkSoft}>{label}</T>
    </Pressable>
  );
}
