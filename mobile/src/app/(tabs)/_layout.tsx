import { Tabs } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

import type { ColorValue } from 'react-native';
const label = ({ color, children }: { color: ColorValue; children: string }) => (
  <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, fontWeight: '600', color, marginTop: 2 }}>{children}</Text>
);
const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ fontSize: 17, lineHeight: 20, height: 20, color }}>{glyph}</Text>;

export default function TabsLayout() {
  const { t } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, height: 68 + insets.bottom, paddingTop: 4, paddingBottom: 4 + insets.bottom },
        tabBarLabel: label,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tab.today'), tabBarIcon: icon('◉'), tabBarButtonTestID: 'tab-today' }} />
      <Tabs.Screen name="progress" options={{ title: t('tab.progress'), tabBarIcon: icon('▤'), tabBarButtonTestID: 'tab-progress' }} />
      <Tabs.Screen name="settings" options={{ title: t('tab.settings'), tabBarIcon: icon('⚙'), tabBarButtonTestID: 'tab-settings' }} />
    </Tabs>
  );
}
