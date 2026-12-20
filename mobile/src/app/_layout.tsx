import { getLocales } from 'expo-localization';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { detectLang } from '../lib/i18n';
import { PremiumProvider } from '../lib/premium';
import { StoreProvider } from '../lib/store';
import { colors } from '../lib/theme';

export default function RootLayout() {
  let lang: 'en' | 'hi' = 'en';
  try {
    lang = detectLang(getLocales());
  } catch {}
  return (
    <SafeAreaProvider>
      <StoreProvider initialLang={lang}>
        <PremiumProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
            <Stack.Screen name="scan" options={{ presentation: 'modal' }} />
            <Stack.Screen name="search" options={{ presentation: 'modal' }} />
          </Stack>
        </PremiumProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
