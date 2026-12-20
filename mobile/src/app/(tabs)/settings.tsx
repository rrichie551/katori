import { router } from 'expo-router';
import React from 'react';
import { Alert, Linking, Platform, Pressable, Share, View } from 'react-native';
import { Icon } from '../../components/icons';
import { Card, Row, Screen, T } from '../../components/ui';
import { PRIVACY_URL, SITE_URL, SUPPORT_EMAIL, TERMS_URL } from '../../lib/config';
import { Lang } from '../../lib/i18n';
import { usePremium } from '../../lib/premium';
import { restore } from '../../lib/purchases';
import { useStore } from '../../lib/store';
import { colors, radius, space } from '../../lib/theme';

export default function Settings() {
  const { state, dispatch, t } = useStore();
  const { premium, setPremium } = usePremium();
  const tg = state.targets;

  const confirmReset = () => {
    const run = () => {
      dispatch({ type: 'reset' });
      router.replace('/onboarding');
    };
    if (Platform.OS === 'web') {
      // eslint-disable-next-line no-alert
      if (typeof window !== 'undefined' && window.confirm(t('settings.resetConfirm'))) run();
      return;
    }
    Alert.alert(t('settings.reset'), t('settings.resetConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.reset'), style: 'destructive', onPress: run },
    ]);
  };

  return (
    <Screen testID="settings" edges={['top', 'left', 'right']}>
      <T size={34} display style={{ marginTop: space(4), marginBottom: space(6) }}>{t('settings.title')}</T>

      <Card>
        <T size={12} weight="500" color={colors.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{t('settings.language')}</T>
        <Row style={{ marginTop: space(3), backgroundColor: colors.sunk, borderRadius: radius.pill, padding: 3 }} gap={0}>
          {(['en', 'hi'] as Lang[]).map((l) => (
            <Pressable key={l} testID={`set-lang-${l}`} onPress={() => dispatch({ type: 'setLang', lang: l })} accessibilityRole="radio" accessibilityState={{ selected: state.lang === l }}
              style={{ flex: 1, padding: space(2.5), borderRadius: radius.pill, alignItems: 'center', backgroundColor: state.lang === l ? colors.card : 'transparent' }}>
              <T size={14} weight="500" color={state.lang === l ? colors.ink : colors.inkSoft}>{l === 'en' ? 'English' : 'हिन्दी'}</T>
            </Pressable>
          ))}
        </Row>
      </Card>

      <Card style={{ marginTop: space(4) }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T size={12} weight="500" color={colors.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{t('settings.plan')}</T>
            <T size={22} display testID="plan-status">{premium ? t('settings.premium') : t('settings.free')}</T>
          </View>
          {!premium ? (
            <Pressable onPress={() => router.push('/paywall')} testID="upgrade" style={{ backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: space(4), paddingVertical: space(2.5) }}>
              <T size={14} weight="600" color="#fff">{t('settings.upgrade')}</T>
            </Pressable>
          ) : null}
        </Row>
      </Card>

      {tg ? (
        <Card style={{ marginTop: space(4) }}>
          <T size={12} weight="500" color={colors.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{t('settings.targets')}</T>
          <T size={16} weight="500" style={{ marginTop: space(2) }}>
            {tg.calories.toLocaleString('en-IN')} {t('common.kcal')} · P {tg.protein}g · C {tg.carbs}g · F {tg.fat}g
          </T>
        </Card>
      ) : null}

      <Card style={{ marginTop: space(4), paddingVertical: space(1) }}>
        <Item label={t('settings.share')} testID="share" onPress={() => Share.share({ message: t('settings.shareMsg', { url: SITE_URL }) }).catch(() => {})} />
        <Item label={t('settings.editProfile')} onPress={() => router.push('/onboarding')} />
        <Item label={t('settings.restore')} onPress={async () => { try { const ok = await restore(); setPremium(ok); Alert.alert(ok ? t('pw.restored') : t('pw.nothingToRestore')); } catch { Alert.alert(t('pw.error')); } }} />
        <Item label={t('settings.support')} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
        <Item label={t('settings.privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Item label={t('settings.terms')} onPress={() => Linking.openURL(TERMS_URL)} />
        <Item label={t('settings.reset')} onPress={confirmReset} danger last testID="reset" />
      </Card>

      <T size={12} color={colors.muted} center style={{ marginTop: space(5) }}>{t('settings.disclaimer')}</T>
    </Screen>
  );
}

function Item({ label, onPress, danger, last, testID }: { label: string; onPress: () => void; danger?: boolean; last?: boolean; testID?: string }) {
  return (
    <Pressable onPress={onPress} testID={testID} accessibilityRole="button" style={{ paddingVertical: space(4), borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.sunk }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T size={15} weight="500" color={danger ? colors.chilli : colors.ink}>{label}</T>
        <Icon name="chevron" size={18} color={colors.muted} />
      </Row>
    </Pressable>
  );
}
