import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { Row, Screen, T } from '../components/ui';
import { dayKey, mealSlotFor } from '../lib/date';
import { Food, searchFoods } from '../lib/foods';
import { newId, useStore } from '../lib/store';
import { colors, radius, space } from '../lib/theme';

export default function Search() {
  const { state, dispatch, t } = useStore();
  const [q, setQ] = useState('');
  const [added, setAdded] = useState<Record<string, number>>({});
  const results = useMemo(() => searchFoods(q, { diet: state.profile?.diet, limit: 40 }), [q, state.profile?.diet]);
  const hi = state.lang === 'hi';

  const add = (f: Food) => {
    dispatch({
      type: 'addLogs',
      entries: [
        {
          id: newId(),
          day: dayKey(),
          slot: mealSlotFor(),
          createdAt: Date.now(),
          name: f.en,
          nameHi: f.hi,
          portion: hi ? f.servingHi : f.servingEn,
          quantity: 1,
          base: { calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat },
          source: 'search',
        },
      ],
    });
    setAdded((a) => ({ ...a, [f.id]: (a[f.id] ?? 0) + 1 }));
  };

  return (
    <Screen scroll={false} testID="search">
      <Row style={{ justifyContent: 'space-between', marginTop: space(3), marginBottom: space(4) }}>
        <T size={24} weight="800" style={{ flex: 1 }}>{t('search.title')}</T>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" testID="close">
          <T size={22} color={colors.muted}>✕</T>
        </Pressable>
      </Row>
      <TextInput
        testID="search-input"
        value={q}
        onChangeText={setQ}
        placeholder={t('search.placeholder')}
        placeholderTextColor={colors.muted}
        autoCorrect={false}
        style={{ backgroundColor: colors.card, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: space(5), paddingVertical: space(3), fontSize: 16, color: colors.ink, marginBottom: space(3) }}
      />
      <FlatList
        data={results}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<T color={colors.inkSoft} testID="search-none">{t('search.none')}</T>}
        renderItem={({ item: f }) => (
          <Row style={{ paddingVertical: space(3), borderBottomWidth: 1, borderBottomColor: colors.line }} testID={`food-${f.id}`}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T size={16} weight="600" numberOfLines={1}>{hi ? f.hi : f.en}</T>
              <T size={13} color={colors.inkSoft} numberOfLines={1}>
                {hi ? f.servingHi : f.servingEn} · {f.calories} {t('common.kcal')} · P {f.protein}g
              </T>
            </View>
            <Pressable onPress={() => add(f)} testID={`add-${f.id}`} accessibilityRole="button" style={{ backgroundColor: added[f.id] ? colors.leaf : colors.ink, borderRadius: radius.pill, paddingHorizontal: space(4), paddingVertical: space(2) }}>
              <T size={14} weight="800" color="#fff">{added[f.id] ? `✓ ${added[f.id]}` : t('search.add')}</T>
            </Pressable>
          </Row>
        )}
      />
    </Screen>
  );
}
