import React, { useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { WeekBars, WeightLine } from '../../components/charts';
import { Button, Card, Row, Screen, Stepper, T } from '../../components/ui';
import { addDays, dayKey } from '../../lib/date';
import { totalsForDay, useStore } from '../../lib/store';
import { colors, MAX_CONTENT_WIDTH, space } from '../../lib/theme';

export default function Progress() {
  const { state, dispatch, t } = useStore();
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, MAX_CONTENT_WIDTH) - (width < 360 ? 40 : 48) - 42;
  const today = dayKey();
  const keys = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)), [today]);
  const cals = keys.map((k) => totalsForDay(state.logs, k).calories);
  const logged = cals.filter((c) => c > 0);
  const avg = logged.length ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length) : 0;
  const labels = keys.map((k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(state.lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'narrow' });
  });
  const lastWeight = state.weights[state.weights.length - 1]?.kg ?? state.profile?.weightKg ?? 65;
  const [w, setW] = useState(lastWeight);
  const target = state.targets?.calories ?? 2000;

  return (
    <Screen testID="progress" edges={['top', 'left', 'right']}>
      <T size={34} display style={{ marginTop: space(4) }}>{t('progress.title')}</T>
      <Card style={{ marginTop: space(6) }}>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: space(3) }}>
          <T size={15} weight="600">{t('progress.week')}</T>
          <T size={13} color={colors.muted} testID="avg">{t('progress.avg')}: {avg.toLocaleString('en-IN')} {t('common.kcal')}</T>
        </Row>
        <WeekBars days={cals} target={target} width={chartW} labels={labels} />
      </Card>

      <Card style={{ marginTop: space(4) }}>
        <T size={15} weight="600">{t('progress.weight')}</T>
        {state.weights.length >= 2 ? (
          <WeightLine points={state.weights.slice(-12).map((x) => x.kg)} width={chartW} />
        ) : (
          <T size={14} color={colors.inkSoft} style={{ marginVertical: space(2) }}>{t('progress.noWeight')}</T>
        )}
        <Row style={{ marginTop: space(3), justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Stepper testID="w" value={w} min={30} max={250} step={0.1} onChange={setW} format={(v) => `${v.toFixed(1)} ${t('common.kg')}`} compact />
          <Button testID="log-weight" title={t('progress.logWeight')} onPress={() => dispatch({ type: 'logWeight', entry: { day: today, kg: w } })} style={{ minHeight: 42 }} variant="secondary" />
        </Row>
      </Card>
    </Screen>
  );
}
