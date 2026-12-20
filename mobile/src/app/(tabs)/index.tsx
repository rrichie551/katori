import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { MacroBar, Ring } from '../../components/charts';
import { Button, Card, Row, Screen, T } from '../../components/ui';
import { dayKey, MealSlot, streak } from '../../lib/date';
import { entryMacros, totalsForDay, useStore } from '../../lib/store';
import { colors, MAX_CONTENT_WIDTH, radius, space } from '../../lib/theme';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export default function Today() {
  const { state, dispatch, t } = useStore();
  const { width } = useWindowDimensions();
  const today = dayKey();
  const totals = useMemo(() => totalsForDay(state.logs, today), [state.logs, today]);
  const targets = state.targets ?? { calories: 2000, protein: 60, carbs: 250, fat: 60 };
  const left = targets.calories - totals.calories;
  const days = useMemo(() => new Set(state.logs.map((l) => l.day)), [state.logs]);
  const s = streak(days, today);
  const todays = state.logs.filter((l) => l.day === today);
  const ringSize = Math.min(Math.min(width, MAX_CONTENT_WIDTH) - 80, 230);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('today.greeting.morning') : hour < 17 ? t('today.greeting.afternoon') : t('today.greeting.evening');

  return (
    <Screen testID="today" edges={['top', 'left', 'right']}>
      <Row style={{ justifyContent: 'space-between', marginTop: space(3) }}>
        <View style={{ flexShrink: 1 }}>
          <T size={14} color={colors.inkSoft}>{greeting}</T>
          <T size={26} weight="800">{t('app.name')}</T>
        </View>
        {s > 0 ? (
          <View style={{ backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: space(3), paddingVertical: space(2), borderWidth: 1, borderColor: colors.line }}>
            <T size={14} weight="700" testID="streak">🔥 {t('today.streak', { n: s })}</T>
          </View>
        ) : null}
      </Row>

      <Card style={{ marginTop: space(4), alignItems: 'center' }}>
        <Ring size={ringSize} progress={totals.calories / targets.calories}>
          <T size={40} weight="800" testID="cal-left">{Math.abs(Math.round(left)).toLocaleString('en-IN')}</T>
          <T size={14} color={colors.inkSoft}>{t('common.kcal')} {left >= 0 ? t('today.left') : t('today.over')}</T>
        </Ring>
        <Row style={{ marginTop: space(3), justifyContent: 'space-around', alignSelf: 'stretch' }}>
          <Stat label={t('today.eaten')} value={Math.round(totals.calories)} />
          <Stat label={t('today.goal')} value={targets.calories} />
        </Row>
        <Row style={{ marginTop: space(4), alignSelf: 'stretch', alignItems: 'flex-start' }} gap={space(3)}>
          <MacroBar label={t('common.protein')} value={totals.protein} target={targets.protein} color={colors.protein} testID="bar-protein" />
          <MacroBar label={t('common.carbs')} value={totals.carbs} target={targets.carbs} color={colors.carbs} />
          <MacroBar label={t('common.fat')} value={totals.fat} target={targets.fat} color={colors.fat} />
        </Row>
      </Card>

      <Button testID="btn-scan" style={{ marginTop: space(4) }} icon="📸" title={t('today.scan')} onPress={() => router.push('/scan?mode=camera')} />
      <Row style={{ marginTop: space(3) }}>
        <Button testID="btn-type" style={{ flex: 1 }} variant="secondary" title={t('today.type')} onPress={() => router.push('/scan?mode=text')} />
        <Button testID="btn-search" style={{ flex: 1 }} variant="secondary" title={t('today.search')} onPress={() => router.push('/search')} />
      </Row>

      <T size={20} weight="800" style={{ marginTop: space(6), marginBottom: space(2) }}>{t('today.meals')}</T>
      {todays.length === 0 ? (
        <Card><T color={colors.inkSoft} testID="empty">{t('today.empty')}</T></Card>
      ) : (
        SLOTS.filter((slot) => todays.some((l) => l.slot === slot)).map((slot) => (
          <View key={slot} style={{ marginBottom: space(3) }}>
            <T size={14} weight="700" color={colors.inkSoft} style={{ marginBottom: space(1) }}>{t(`slot.${slot}`)}</T>
            <Card style={{ paddingVertical: space(1) }}>
              {todays
                .filter((l) => l.slot === slot)
                .map((l, idx, arr) => {
                  const m = entryMacros(l);
                  return (
                    <Row key={l.id} style={{ paddingVertical: space(3), borderBottomWidth: idx < arr.length - 1 ? 1 : 0, borderBottomColor: colors.line }} testID={`log-${l.id}`}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <T size={16} weight="600" numberOfLines={2}>{state.lang === 'hi' && l.nameHi ? l.nameHi : l.name}</T>
                        <T size={13} color={colors.inkSoft} numberOfLines={1}>
                          {l.quantity !== 1 ? `${l.quantity} × ` : ''}{l.portion} · P {Math.round(m.protein)} · C {Math.round(m.carbs)} · F {Math.round(m.fat)}
                        </T>
                      </View>
                      <T size={16} weight="800">{m.calories}</T>
                      <Pressable onPress={() => dispatch({ type: 'removeLog', id: l.id })} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('today.delete')} testID={`del-${l.id}`}>
                        <T size={18} color={colors.muted}>✕</T>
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
      <T size={13} color={colors.inkSoft}>{label}</T>
      <T size={18} weight="800">{value.toLocaleString('en-IN')}</T>
    </View>
  );
}
