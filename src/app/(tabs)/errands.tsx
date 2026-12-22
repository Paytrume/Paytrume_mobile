import { Stack } from 'expo-router';
import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { AppMenuButton } from '../../components/ui/AppMenu';
import { ErrandBrowseScreen } from '../../features/errands/screens/ErrandBrowseScreen';
import { theme } from '../../theme';

/**
 * The Errands tab — takes the bottom-menu slot the Links tab held
 * (decided 2026-12-19). It opens the errands browse with the map; the
 * links list now lives under History, so nothing is lost.
 */
export default function ErrandsTabScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: 'Errands',
          headerTintColor: theme.colors.primary,
          headerStyle: styles.headBg,
          headerRight: () => <AppMenuButton />,
        }}
      />
      <ErrandBrowseScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  headBg: { backgroundColor: `${theme.colors.primary}15` },
});
