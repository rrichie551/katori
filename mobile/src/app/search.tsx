import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { Icon } from '../components/icons';
import { IconButton, Row, Screen, T, tick } from '../components/ui';
import { dayKey, mealSlotFor } from '../lib/date';
import { Food, searchFoods } from '../lib/foods';
import { newId, useStore } from '../lib/store';
import { colors, fonts, radius, space } from '../lib/theme';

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
      <Row style={{ justifyContent: 'space-between', marginTop: space(4), marginBottom: space(5) }}>
        <T size={32} display style={{ flex: 1 }}>{t('search.title')}</T>
        <IconButton name="close" onPress={() => router.back()} label="close" testID="close" size={18} />
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.pill, paddingLeft: space(4), marginBottom: space(3) }}>
      <Icon name="search" size={18} color={colors.muted} />
      <TextInput
        testID="search-input"
        value={q}
        onChangeText={setQ}
        placeholder={t('search.placeholder')}
        placeholderTextColor={colors.muted}
        autoCorrect={false}
        style={{ flex: 1, paddingHorizontal: space(3), paddingVertical: space(3.5), fontSize: 16, color: colors.ink, fontFamily: fonts.regular }}
      />
      </View>
      <FlatList
        data={results}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<T color={colors.inkSoft} testID="search-none">{t('search.none')}</T>}
        renderItem={({ item: f }) => (
          <Row style={{ paddingVertical: space(3.5), borderBottomWidth: 1, borderBottomColor: colors.line }} testID={`food-${f.id}`}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T size={15} weight="500" numberOfLines={1}>{hi ? f.hi : f.en}</T>
              <T size={12} color={colors.muted} numberOfLines={1}>
                {hi ? f.servingHi : f.servingEn} · {f.calories} {t('common.kcal')} · P {f.protein}g
              </T>
            </View>
            <Pressable onPress={() => { tick(); add(f); }} testID={`add-${f.id}`} accessibilityRole="button" accessibilityLabel={t('search.add')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: added[f.id] ? colors.leafSoft : colors.sunk, borderRadius: radius.pill, paddingHorizontal: space(3), height: 34, opacity: pressed ? 0.7 : 1 })}>
              <Icon name={added[f.id] ? 'check' : 'plus'} size={16} color={added[f.id] ? colors.leaf : colors.ink} strokeWidth={2} />
              {added[f.id] ? <T size={13} weight="600" color={colors.leaf}>{added[f.id]}</T> : null}
            </Pressable>
          </Row>
        )}
      />
    </Screen>
  );
}
