import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, TextInput, View } from 'react-native';
import { Button, Card, Row, Screen, Stepper, T } from '../components/ui';
import { analyzeMeal, AnalyzedItem, AnalyzeInput, AnalyzeResult, NotFoodError, PaywallError } from '../lib/api';
import { dayKey, mealSlotFor } from '../lib/date';
import { pickMealPhoto } from '../lib/image';
import { usePremium } from '../lib/premium';
import { LogEntry, newId, useStore } from '../lib/store';
import { colors, radius, space } from '../lib/theme';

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
  const slot = mealSlotFor();

  const run = async (input: AnalyzeInput) => {
    setPhase('loading');
    setError(null);
    try {
      const r = await analyzeMeal(input, { lang: state.lang, diet: state.profile?.diet, appUserId });
      setResult(r);
      setQty(r.items.map((i) => i.quantity));
      setPhase('result');
    } catch (e) {
      setPhase('pick');
      if (e instanceof PaywallError) {
        router.push('/paywall');
        setError(t('scan.limit'));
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
          {photo ? <Image source={{ uri: photo }} style={{ width: 220, height: 220, borderRadius: radius.lg }} /> : null}
          <ActivityIndicator size="large" color={colors.turmeric} />
          <T size={18} weight="700">{t('scan.analyzing')}</T>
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
                  <T size={17} weight="700">{state.lang === 'hi' && it.nameHi ? it.nameHi : it.name}</T>
                  <T size={13} color={colors.inkSoft}>{it.portion}</T>
                </View>
                <T size={18} weight="800">{Math.round(it.calories * f)}</T>
              </Row>
              <Row style={{ marginTop: space(3), justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <T size={13} color={colors.inkSoft}>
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
      <Button testID="scan-camera" icon="📸" title={t('scan.camera')} onPress={() => onPhoto('camera')} />
      <Button testID="scan-gallery" style={{ marginTop: space(3) }} variant="secondary" icon="🖼️" title={t('scan.gallery')} onPress={() => onPhoto('gallery')} />
      <T size={16} weight="700" style={{ marginTop: space(7), marginBottom: space(2) }}>{t('scan.typeTitle')}</T>
      <TextInput
        testID="scan-text"
        value={text}
        onChangeText={setText}
        placeholder={t('scan.typePlaceholder')}
        placeholderTextColor={colors.muted}
        multiline
        autoFocus={params.mode === 'text'}
        maxLength={500}
        style={{ minHeight: 96, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, padding: space(4), fontSize: 16, color: colors.ink, textAlignVertical: 'top' }}
      />
      <Button testID="scan-analyze" style={{ marginTop: space(3) }} title={t('scan.analyze')} onPress={onText} disabled={!text.trim()} />
      {error ? <T size={14} color={colors.chilli} style={{ marginTop: space(4) }} testID="scan-error">{error}</T> : null}
    </Screen>
  );
}

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space(3), marginBottom: space(5) }}>
      <T size={24} weight="800" style={{ flex: 1 }}>{title}</T>
      <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="close" testID="close">
        <T size={22} color={colors.muted}>✕</T>
      </Pressable>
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
