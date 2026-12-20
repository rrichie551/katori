import { Tabs } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../../components/icons';
import { useStore } from '../../lib/store';
import { colors, fonts } from '../../lib/theme';

const label = ({ color, children }: { color: ColorValue; children: string }) => (
  <Text numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 16, fontFamily: fonts.medium, color, marginTop: 2 }}>{children}</Text>
);
const icon = (name: IconName) => ({ color }: { color: ColorValue }) => <Icon name={name} size={22} color={String(color)} />;

export default function TabsLayout() {
  const { t } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line, borderTopWidth: 0.5, height: 68 + insets.bottom, paddingTop: 4, paddingBottom: 4 + insets.bottom, elevation: 0 },
        tabBarLabel: label,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tab.today'), tabBarIcon: icon('today'), tabBarButtonTestID: 'tab-today' }} />
      <Tabs.Screen name="progress" options={{ title: t('tab.progress'), tabBarIcon: icon('chart'), tabBarButtonTestID: 'tab-progress' }} />
      <Tabs.Screen name="settings" options={{ title: t('tab.settings'), tabBarIcon: icon('settings'), tabBarButtonTestID: 'tab-settings' }} />
    </Tabs>
  );
}
