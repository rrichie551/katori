import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { Button, Card, Row, Screen, T } from '../components/ui';
import { PRIVACY_URL, TERMS_URL } from '../lib/config';
import { usePremium } from '../lib/premium';
import { getPlans, perMonth, Plan, Plans, purchase, restore, savingsPct } from '../lib/purchases';
import { useStore } from '../lib/store';
import { colors, radius, space } from '../lib/theme';

export default function Paywall() {
  const { t, state, dispatch } = useStore();
  const { setPremium } = usePremium();
  const params = useLocalSearchParams<{ from?: string }>();
  const [plans, setPlans] = useState<Plans | null>(null);
  const [selected, setSelected] = useState<'yearly' | 'monthly'>('yearly');
  const [busy, setBusy] = useState(false);
  const [showOffer, setShowOffer] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPlans()
      .then(setPlans)
      .catch(() => setError(t('pw.unavailable')));
  }, [t]);

  const leave = () => {
    if (params.from === 'onboarding' || !router.canGoBack()) router.replace('/(tabs)');
    else router.back();
  };

  const onClose = () => {
    if (!state.offerShown && plans?.offer && plans.yearly) {
      dispatch({ type: 'markOfferShown' });
      setShowOffer(true);
      return;
    }
    leave();
  };

  const buy = async (plan: Plan | null) => {
    if (!plan) return;
    setBusy(true);
    setError(null);
    const outcome = await purchase(plan);
    setBusy(false);
    if (outcome === 'purchased') {
      setPremium(true);
      leave();
    } else if (outcome === 'failed') {
      setError(t('pw.error'));
    }
  };

  const onRestore = async () => {
    setBusy(true);
    try {
      const ok = await restore();
      if (ok) {
        setPremium(true);
        Alert.alert(t('pw.restored'));
        leave();
      } else Alert.alert(t('pw.nothingToRestore'));
    } catch {
      Alert.alert(t('pw.error'));
    } finally {
      setBusy(false);
    }
  };

  if (showOffer && plans?.offer && plans.yearly) {
    const pct = savingsPct(plans.yearly, plans.offer);
    return (
      <Screen
        testID="offer"
        footer={
          <>
            <Button testID="offer-claim" title={t('pw.offer.cta')} onPress={() => buy(plans.offer)} loading={busy} />
            <Pressable onPress={leave} style={{ alignSelf: 'center', padding: space(3) }} testID="offer-skip" accessibilityRole="button">
              <T size={15} color={colors.inkSoft}>{t('pw.notNow')}</T>
            </Pressable>
          </>
        }
      >
        <View style={{ alignItems: 'center', paddingTop: space(12) }}>
          <T size={56}>🎁</T>
          <T size={28} weight="800" center style={{ marginTop: space(4) }}>{t('pw.offer.title')}</T>
          <T size={16} color={colors.inkSoft} center style={{ marginTop: space(3) }}>{t('pw.offer.body')}</T>
          <Card style={{ marginTop: space(8), alignSelf: 'stretch', alignItems: 'center', borderColor: colors.turmeric, borderWidth: 2 }}>
            {pct > 0 ? (
              <View style={{ backgroundColor: colors.chilli, borderRadius: radius.pill, paddingHorizontal: space(3), paddingVertical: space(1) }}>
                <T size={13} weight="800" color="#fff">{t('pw.offer.save', { pct })}</T>
              </View>
            ) : null}
            <Row style={{ marginTop: space(3) }}>
              <T size={20} color={colors.muted} style={{ textDecorationLine: 'line-through' }}>{plans.yearly.priceString}</T>
              <T size={34} weight="800" testID="offer-price">{plans.offer.priceString}</T>
            </Row>
            <T size={14} color={colors.inkSoft}>{t('pw.yearly')} · {t('pw.perMonth', { price: perMonth(plans.offer) })}</T>
          </Card>
          {error ? <T size={14} color={colors.chilli} center style={{ marginTop: space(3) }}>{error}</T> : null}
        </View>
      </Screen>
    );
  }

  const chosen = selected === 'yearly' ? plans?.yearly : plans?.monthly;
  const trial = chosen?.trialDays ?? 0;

  return (
    <Screen
      testID="paywall"
      footer={
        <>
          <Button
            testID="pw-buy"
            title={trial > 0 ? t('pw.cta.trial') : t('pw.cta')}
            onPress={() => buy(chosen ?? null)}
            loading={busy}
            disabled={!chosen}
          />
          <T size={12} color={colors.inkSoft} center style={{ marginTop: space(2) }}>{t('pw.cancelAnytime')}</T>
          <Row style={{ justifyContent: 'center', marginTop: space(2), flexWrap: 'wrap' }} gap={space(5)}>
            <Link label={t('pw.restore')} onPress={onRestore} testID="pw-restore" />
            <Link label={t('pw.terms')} onPress={() => Linking.openURL(TERMS_URL)} />
            <Link label={t('pw.privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
          </Row>
        </>
      }
    >
      <Row style={{ justifyContent: 'flex-end', marginTop: space(2) }}>
        <Pressable onPress={onClose} hitSlop={14} testID="pw-close" accessibilityRole="button" accessibilityLabel={t('common.close')}>
          <T size={24} color={colors.muted}>✕</T>
        </Pressable>
      </Row>
      <T size={30} weight="800" style={{ marginTop: space(2) }}>{t('pw.title')}</T>
      <View style={{ marginTop: space(5), gap: space(3) }}>
        {(['pw.b1', 'pw.b2', 'pw.b3', 'pw.b4'] as const).map((k) => (
          <Row key={k} style={{ alignItems: 'flex-start' }}>
            <T size={18} color={colors.leaf}>✓</T>
            <T size={16} style={{ flex: 1 }}>{t(k)}</T>
          </Row>
        ))}
      </View>

      <View style={{ marginTop: space(7), gap: space(3) }}>
        {plans?.yearly ? (
          <PlanCard
            testID="plan-yearly"
            selected={selected === 'yearly'}
            onPress={() => setSelected('yearly')}
            title={t('pw.yearly')}
            price={plans.yearly.priceString}
            sub={plans.yearly.trialDays > 0 ? t('pw.trial', { days: plans.yearly.trialDays, price: plans.yearly.priceString }) : t('pw.perMonth', { price: perMonth(plans.yearly) })}
            badge={t('pw.bestValue')}
          />
        ) : null}
        {plans?.monthly ? (
          <PlanCard
            testID="plan-monthly"
            selected={selected === 'monthly'}
            onPress={() => setSelected('monthly')}
            title={t('pw.monthly')}
            price={plans.monthly.priceString}
            sub={t('pw.noTrial', { price: plans.monthly.priceString })}
          />
        ) : null}
        {!plans && !error ? <T color={colors.inkSoft}>…</T> : null}
        {error ? <T size={14} color={colors.chilli} testID="pw-error">{error}</T> : null}
      </View>
    </Screen>
  );
}

function PlanCard({ selected, onPress, title, price, sub, badge, testID }: { selected: boolean; onPress: () => void; title: string; price: string; sub: string; badge?: string; testID?: string }) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{
        borderRadius: radius.md,
        borderWidth: 2,
        borderColor: selected ? colors.ink : colors.line,
        backgroundColor: colors.card,
        padding: space(4),
      }}
    >
      {badge ? (
        <View style={{ position: 'absolute', top: -12, right: space(4), backgroundColor: colors.turmeric, borderRadius: radius.pill, paddingHorizontal: space(3), paddingVertical: 2 }}>
          <T size={12} weight="800" color={colors.ink}>{badge}</T>
        </View>
      ) : null}
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T size={17} weight="700">{title}</T>
          <T size={13} color={colors.inkSoft}>{sub}</T>
        </View>
        <T size={20} weight="800">{price}</T>
      </Row>
    </Pressable>
  );
}

function Link({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} testID={testID} accessibilityRole="link">
      <T size={13} color={colors.inkSoft} style={{ textDecorationLine: 'underline' }}>{label}</T>
    </Pressable>
  );
}
