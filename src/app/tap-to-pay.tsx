import { StripeTerminalProvider } from '@stripe/stripe-terminal-react-native';
import { ChevronLeft } from 'lucide-react-native';
import React from 'react';
import { CollectInPersonScreen } from '../features/tap-to-pay/screens/CollectInPersonScreen';
import { fetchConnectionToken } from '../features/tap-to-pay/tap-to-pay.api';
import { isTapToPayConfigured } from '../features/tap-to-pay/tap-to-pay.config';

import { Stack, useRouter } from 'expo-router';

import { theme } from '@/theme';
import { SafeAreaView, StyleSheet, TouchableOpacity } from 'react-native';

export default function TapToPayScreen() {
  const router = useRouter();
  const configured = isTapToPayConfigured();

  const screen = <CollectInPersonScreen />;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: 'Collect in person',
          headerTintColor: theme.colors.primary,
          headerStyle: styles.headBg,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
              <ChevronLeft size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          ),
        }}
      />
      {configured ? (
        <StripeTerminalProvider tokenProvider={fetchConnectionToken} logLevel='none' localeConfig={{ type: 'cardLanguagePreferenceIfAvailable' }}>
          {screen}
        </StripeTerminalProvider>
      ) : (
        screen
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  headBg: { backgroundColor: `${theme.colors.primary}15` },
  headerButton: {
    padding: 8,
  },
});
