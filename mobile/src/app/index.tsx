import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

export default function Index() {
  const { state } = useStore();
  if (!state.hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.turmeric} />
      </View>
    );
  }
  return <Redirect href={state.onboarded ? '/(tabs)' : '/onboarding'} />;
}
