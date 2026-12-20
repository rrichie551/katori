import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import { Button, Card, Option, Row, Screen, Stepper, T } from '../components/ui';
import { Lang } from '../lib/i18n';
import { normalizeCreatorCode, setAttribution } from '../lib/purchases';
import { Activity, bmi, clampProfile, dailyTargets, Diet, Goal, Profile, Sex, weeksToGoal } from '../lib/nutrition';
import { useStore } from '../lib/store';
import { colors, radius, space } from '../lib/theme';

const STEPS = ['welcome', 'goal', 'sex', 'body', 'activity', 'diet', 'source', 'plan'] as const;
const SOURCES = ['instagram', 'youtube', 'shortvideo', 'friend', 'store', 'other'] as const;
type Step = (typeof STEPS)[number];

export const DEFAULT_PROFILE: Profile = {
  sex: 'female',
  age: 28,
  heightCm: 162,
  weightKg: 68,
  targetWeightKg: 60,
  activity: 'light',
  goal: 'lose',
  diet: 'veg',
};

export default function Onboarding() {
  const { state, dispatch, t } = useStore();
  const [i, setI] = useState(0);
  const [p, setP] = useState<Profile>(state.profile ?? DEFAULT_PROFILE);
  const step: Step = STEPS[i];
  const [source, setSource] = useState('');
  const [code, setCode] = useState('');
  const set = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }));
  const next = () => setI((n) => Math.min(n + 1, STEPS.length - 1));
  const back = () => setI((n) => Math.max(n - 1, 0));

  const profile = useMemo(() => clampProfile(p), [p]);
  const targets = useMemo(() => dailyTargets(profile), [profile]);

  const finish = () => {
    const attribution = { source, code: normalizeCreatorCode(code) };
    dispatch({ type: 'completeOnboarding', profile, attribution });
    setAttribution(attribution.source, attribution.code).catch(() => {});
    router.replace('/paywall?from=onboarding');
  };

  const footer =
    step === 'welcome' ? (
      <Button testID="onb-start" title={t('onb.welcome.cta')} onPress={next} />
    ) : step === 'plan' ? (
      <Button testID="onb-finish" title={t('onb.plan.cta')} onPress={finish} />
    ) : (
      <Button testID="onb-next" title={t('common.continue')} onPress={next} />
    );

  return (
    <Screen footer={footer} testID={`onb-${step}`}>
      {step !== 'welcome' ? (
        <Row style={{ marginTop: space(2), marginBottom: space(4), justifyContent: 'space-between' }}>
          <Pressable onPress={back} hitSlop={12} accessibilityRole="button" testID="onb-back">
            <T size={16} weight="600" color={colors.inkSoft}>
              ← {t('common.back')}
            </T>
          </Pressable>
          <T size={13} color={colors.muted}>
            {t('onb.step', { n: i, total: STEPS.length - 1 })}
          </T>
        </Row>
      ) : null}
      {step !== 'welcome' ? (
        <View style={{ height: 6, backgroundColor: colors.line, borderRadius: radius.pill, marginBottom: space(6) }}>
          <View style={{ width: `${(i / (STEPS.length - 1)) * 100}%`, height: '100%', backgroundColor: colors.turmeric, borderRadius: radius.pill }} />
        </View>
      ) : null}

      {step === 'welcome' && <Welcome />}

      {step === 'goal' && (
        <>
          <T size={28} weight="800" style={{ marginBottom: space(5) }}>{t('onb.goal.title')}</T>
          {(['lose', 'maintain', 'gain'] as Goal[]).map((g, idx) => (
            <Option key={g} testID={`goal-${g}`} emoji={['🔥', '🧘', '💪'][idx]} label={t(`onb.goal.${g}`)} selected={p.goal === g} onPress={() => set({ goal: g, targetWeightKg: g === 'lose' ? p.weightKg - 6 : g === 'gain' ? p.weightKg + 4 : p.weightKg })} />
          ))}
        </>
      )}

      {step === 'sex' && (
        <>
          <T size={28} weight="800">{t('onb.sex.title')}</T>
          <T size={15} color={colors.inkSoft} style={{ marginBottom: space(5) }}>{t('onb.sex.sub')}</T>
          {(['female', 'male'] as Sex[]).map((s) => (
            <Option key={s} testID={`sex-${s}`} label={t(`onb.sex.${s}`)} selected={p.sex === s} onPress={() => set({ sex: s })} />
          ))}
        </>
      )}

      {step === 'body' && (
        <>
          <T size={28} weight="800" style={{ marginBottom: space(5) }}>{t('onb.body.title')}</T>
          <Field label={t('onb.body.age')}>
            <Stepper testID="age" value={p.age} min={13} max={100} onChange={(v) => set({ age: v })} format={(v) => `${v} ${t('common.years')}`} />
          </Field>
          <Field label={t('onb.body.height')}>
            <Stepper testID="height" value={p.heightCm} min={120} max={230} onChange={(v) => set({ heightCm: v })} format={(v) => `${v} ${t('common.cm')} · ${cmToFtIn(v)}`} />
          </Field>
          <Field label={t('onb.body.weight')}>
            <Stepper testID="weight" value={p.weightKg} min={30} max={250} step={0.5} onChange={(v) => set({ weightKg: v })} format={(v) => `${v} ${t('common.kg')}`} />
          </Field>
          {p.goal !== 'maintain' && (
            <Field label={t('onb.body.target')}>
              <Stepper testID="target" value={p.targetWeightKg} min={30} max={250} step={0.5} onChange={(v) => set({ targetWeightKg: v })} format={(v) => `${v} ${t('common.kg')}`} />
            </Field>
          )}
        </>
      )}

      {step === 'activity' && (
        <>
          <T size={28} weight="800" style={{ marginBottom: space(5) }}>{t('onb.activity.title')}</T>
          {(['sedentary', 'light', 'moderate', 'active', 'very_active'] as Activity[]).map((a) => (
            <Option key={a} testID={`act-${a}`} label={t(`onb.activity.${a}`)} selected={p.activity === a} onPress={() => set({ activity: a })} />
          ))}
        </>
      )}

      {step === 'diet' && (
        <>
          <T size={28} weight="800" style={{ marginBottom: space(5) }}>{t('onb.diet.title')}</T>
          {(['veg', 'eggetarian', 'nonveg', 'jain', 'vegan'] as Diet[]).map((d, idx) => (
            <Option key={d} testID={`diet-${d}`} emoji={['🥗', '🥚', '🍗', '🙏', '🌱'][idx]} label={t(`onb.diet.${d}`)} selected={p.diet === d} onPress={() => set({ diet: d })} />
          ))}
        </>
      )}

      {step === 'source' && (
        <>
          <T size={28} weight="800" style={{ marginBottom: space(5) }}>{t('onb.source.title')}</T>
          {SOURCES.map((src) => (
            <Option key={src} testID={`src-${src}`} label={t(`onb.source.${src}`)} selected={source === src} onPress={() => setSource(src)} />
          ))}
          <T size={14} weight="700" color={colors.inkSoft} style={{ marginTop: space(2), marginBottom: space(2) }}>{t('onb.source.code')}</T>
          <TextInput
            testID="creator-code"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={24}
            placeholder="PRIYA10"
            placeholderTextColor={colors.muted}
            style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, padding: space(4), fontSize: 16, color: colors.ink }}
          />
        </>
      )}

      {step === 'plan' && (
        <>
          <T size={28} weight="800" style={{ marginBottom: space(4) }}>{t('onb.plan.title')} 🎉</T>
          <Card style={{ alignItems: 'center', paddingVertical: space(6) }}>
            <T size={14} color={colors.inkSoft}>{t('onb.plan.daily')}</T>
            <T size={48} weight="800" testID="plan-calories">{targets.calories.toLocaleString('en-IN')}</T>
            <T size={14} color={colors.inkSoft}>{t('common.kcal')}</T>
            <Row style={{ marginTop: space(5), justifyContent: 'space-around', alignSelf: 'stretch' }}>
              <Macro label={t('common.protein')} value={targets.protein} color={colors.protein} />
              <Macro label={t('common.carbs')} value={targets.carbs} color={colors.carbs} />
              <Macro label={t('common.fat')} value={targets.fat} color={colors.fat} />
            </Row>
          </Card>
          <T size={16} style={{ marginTop: space(5) }} testID="plan-summary">
            {(() => {
              const w = weeksToGoal(profile);
              return w ? t('onb.plan.weeks', { target: profile.targetWeightKg, weeks: w }) : t('onb.plan.maintain', { weight: profile.weightKg });
            })()}
          </T>
          <T size={14} color={colors.inkSoft} style={{ marginTop: space(2) }}>
            {t('onb.plan.bmi', { bmi: bmi(profile.weightKg, profile.heightCm) })} {t('settings.disclaimer')}
          </T>
        </>
      )}
    </Screen>
  );

  function Welcome() {
    return (
      <View style={{ alignItems: 'center', paddingTop: space(10) }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 120, height: 120, borderRadius: 28 }} accessibilityIgnoresInvertColors />
        <T size={30} weight="800" center style={{ marginTop: space(6) }}>
          {t('onb.welcome.title')}
        </T>
        <T size={16} color={colors.inkSoft} center style={{ marginTop: space(3) }}>
          {t('onb.welcome.body')}
        </T>
        <T size={14} weight="700" color={colors.inkSoft} style={{ marginTop: space(8), marginBottom: space(3) }}>
          {t('onb.lang.title')}
        </T>
        <Row>
          {(['en', 'hi'] as Lang[]).map((l) => (
            <Pressable
              key={l}
              testID={`lang-${l}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: state.lang === l }}
              onPress={() => dispatch({ type: 'setLang', lang: l })}
              style={{
                paddingVertical: space(3),
                paddingHorizontal: space(6),
                borderRadius: radius.pill,
                backgroundColor: state.lang === l ? colors.ink : colors.card,
                borderWidth: 1.5,
                borderColor: state.lang === l ? colors.ink : colors.line,
              }}
            >
              <T size={16} weight="700" color={state.lang === l ? '#fff' : colors.ink}>
                {l === 'en' ? 'English' : 'हिन्दी'}
              </T>
            </Pressable>
          ))}
        </Row>
      </View>
    );
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card style={{ marginBottom: space(3), flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space(2) }}>
      <T size={16} weight="600">{label}</T>
      {children}
    </Card>
  );
}

function Macro({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, marginBottom: space(1) }} />
      <T size={20} weight="800">{value}g</T>
      <T size={13} color={colors.inkSoft}>{label}</T>
    </View>
  );
}

export function cmToFtIn(cm: number): string {
  const totalIn = Math.round(cm / 2.54);
  return `${Math.floor(totalIn / 12)}'${totalIn % 12}"`;
}
