import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Image, TextInput, View } from 'react-native';
import { Button, Card, IconButton, Row, Screen, Stepper, T } from '../components/ui';
import { analyzeMeal, AnalyzedItem, AnalyzeInput, AnalyzeResult, NotFoodError, PaywallError } from '../lib/api';
import { dayKey, mealSlotFor } from '../lib/date';
import { pickMealPhoto } from '../lib/image';
import { usePremium } from '../lib/premium';
import { LogEntry, newId, useStore } from '../lib/store';
import { colors, fonts, radius, space } from '../lib/theme';

type Phase = 'pick' | 'loading' | 'result';

export default function Scan() {
  const { state, dispatch, t } = useStore();
  const { appUserId, premium } = usePremium();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [phase, setPhase] = useState<Phase>('pick');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [qty, setQty] = useState<number[]>([]);
  const [source, setSource] = useState<'photo' | 'text'>('photo');
  const [limit, setLimit] = useState(false);
  const slot = mealSlotFor();

  const run = async (input: AnalyzeInput) => {
    setPhase('loading');
    setError(null);
    try {
      const r = await analyzeMeal(input, { lang: state.lang, diet: state.profile?.diet, appUserId });
      setResult(r);
      if (r.freeScansLeft !== null) dispatch({ type: 'setFreeScans', n: r.freeScansLeft });
      setQty(r.items.map((i) => i.quantity));
      setPhase('result');
    } catch (e) {
      setPhase('pick');
      if (e instanceof PaywallError) {
        // No pop-up: show a calm note the user can act on when they choose.
        dispatch({ type: 'setFreeScans', n: 0 });
        setLimit(true);
      } else if (e instanceof NotFoodError) setError(t('scan.notFood'));
      else setError(t('scan.error'));
    }
  };

  const onPhoto = async (src: 'camera' | 'gallery') => {
    const r = await pickMealPhoto(src);
    if (!r.ok) {
      if (r.reason === 'permission') setError(t('scan.permission'));
      else if (r.reason === 'error') setError(t('scan.error'));
      return;
    }
    setPhoto(r.uri);
    setSource('photo');
    run({ kind: 'photo', imageBase64: r.base64, mediaType: 'image/jpeg' });
  };

  const onText = () => {
    if (!text.trim()) return;
    setSource('text');
    setPhoto(null);
    run({ kind: 'text', text: text.trim().slice(0, 500) });
  };

  const save = () => {
    if (!result) return;
    const day = dayKey();
    const entries: LogEntry[] = result.items.map((it, i) => toEntry(it, qty[i] ?? it.quantity, day, slot, source));
    dispatch({ type: 'addLogs', entries });
    router.back();
  };

  if (phase === 'loading') {
    return (
      <Screen scroll={false} testID="scan-loading">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space(4) }}>
          {photo ? <Image source={{ uri: photo }} style={{ width: 220, height: 220, borderRadius: radius.lg, marginBottom: space(4) }} /> : null}
          <ActivityIndicator size="small" color={colors.accent} />
          <T size={26} display>{t('scan.analyzing')}</T>
        </View>
      </Screen>
    );
  }

  if (phase === 'result' && result) {
    const total = result.items.reduce((a, it, i) => a + it.calories * ((qty[i] ?? it.quantity) / it.quantity), 0);
    return (
      <Screen
        testID="scan-result"
        footer={<Button testID="scan-save" title={`${t('scan.addToLog', { slot: t(`slot.${slot}`) })} · ${Math.round(total)} ${t('common.kcal')}`} onPress={save} />}
      >
        <Header title={t('scan.result')} onClose={() => router.back()} />
        {photo ? <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, marginBottom: space(3) }} /> : null}
        <T size={13} color={colors.inkSoft} style={{ marginBottom: space(3) }} testID="confidence">
          {t('scan.confidence', { level: t(`scan.conf.${result.confidence}`) })}
        </T>
        {result.items.map((it, i) => {
          const f = (qty[i] ?? it.quantity) / it.quantity;
          return (
            <Card key={i} style={{ marginBottom: space(3) }} testID={`item-${i}`}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={16} weight="600">{state.lang === 'hi' && it.nameHi ? it.nameHi : it.name}</T>
                  <T size={13} color={colors.inkSoft}>{it.portion}</T>
                </View>
                <T size={26} display>{Math.round(it.calories * f)}</T>
              </Row>
              <Row style={{ marginTop: space(3), justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <T size={12} color={colors.muted}>
                  P {Math.round(it.protein * f)}g · C {Math.round(it.carbs * f)}g · F {Math.round(it.fat * f)}g
                </T>
                <Stepper testID={`qty-${i}`} compact value={qty[i] ?? it.quantity} step={0.5} min={0.5} max={20} onChange={(v) => setQty((q) => q.map((x, j) => (j === i ? v : x)))} format={(v) => `×${v}`} />
              </Row>
            </Card>
          );
        })}
        {result.notes ? <T size={13} color={colors.inkSoft}>{result.notes}</T> : null}
        <T size={12} color={colors.muted} style={{ marginTop: space(3) }}>{t('scan.tip')}</T>
      </Screen>
    );
  }

  return (
    <Screen testID="scan">
      <Header title={t('scan.title')} onClose={() => router.back()} />
      {!premium && state.freeScansLeft !== null && state.freeScansLeft > 0 ? (
        <T size={13} weight="500" color={colors.accent} style={{ marginBottom: space(4) }} testID="free-left">{t('scan.freeLeft', { n: state.freeScansLeft })}</T>
      ) : null}
      {limit || (!premium && state.freeScansLeft === 0) ? (
        <Card style={{ marginBottom: space(6) }} testID="scan-limit">
          <T size={22} display>{t('scan.limitTitle')}</T>
          <T size={14} color={colors.inkSoft} style={{ marginTop: space(2) }}>{t('scan.limitBody')}</T>
          <Row style={{ marginTop: space(4) }}>
            <Button testID="limit-premium" title={t('scan.limitCta')} onPress={() => router.push('/paywall')} style={{ flex: 1, minHeight: 46 }} />
            <Button testID="limit-search" variant="secondary" icon="search" title={t('today.search')} onPress={() => router.replace('/search')} style={{ flex: 1, minHeight: 46 }} />
          </Row>
        </Card>
      ) : null}
      <Button testID="scan-camera" icon="camera" title={t('scan.camera')} onPress={() => onPhoto('camera')} />
      <Button testID="scan-gallery" style={{ marginTop: space(3) }} variant="secondary" icon="image" title={t('scan.gallery')} onPress={() => onPhoto('gallery')} />
      <T size={13} weight="500" color={colors.muted} style={{ marginTop: space(9), marginBottom: space(2), textTransform: 'uppercase', letterSpacing: 1 }}>{t('scan.typeTitle')}</T>
      <TextInput
        testID="scan-text"
        value={text}
        onChangeText={setText}
        placeholder={t('scan.typePlaceholder')}
        placeholderTextColor={colors.muted}
        multiline
        autoFocus={params.mode === 'text'}
        maxLength={500}
        style={{ minHeight: 104, backgroundColor: colors.card, borderRadius: radius.md, padding: space(4), fontSize: 16, color: colors.ink, textAlignVertical: 'top', fontFamily: fonts.regular }}
      />
      <Button testID="scan-analyze" variant="secondary" style={{ marginTop: space(3) }} title={t('scan.analyze')} onPress={onText} disabled={!text.trim()} />
      {error ? <T size={14} color={colors.chilli} style={{ marginTop: space(4) }} testID="scan-error">{error}</T> : null}
    </Screen>
  );
}

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space(4), marginBottom: space(6) }}>
      <T size={32} display style={{ flex: 1 }}>{title}</T>
      <IconButton name="close" onPress={onClose} label="close" testID="close" size={18} />
    </Row>
  );
}

export function toEntry(it: AnalyzedItem, quantity: number, day: string, slot: LogEntry['slot'], source: LogEntry['source']): LogEntry {
  const q = it.quantity || 1;
  return {
    id: newId(),
    day,
    slot,
    createdAt: Date.now(),
    name: it.name,
    nameHi: it.nameHi,
    portion: it.portion,
    quantity: Math.round((quantity / q) * 100) / 100,
    base: { calories: it.calories, protein: it.protein, carbs: it.carbs, fat: it.fat },
    source,
  };
}
