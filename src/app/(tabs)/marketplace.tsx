import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { MarketplaceHomeScreen } from '../../features/marketplace/screens/MarketplaceHomeScreen';
import { theme } from '../../theme';

/**
 * Shop tab. The big "Marketplace" title header was removed by
 * Anthony's decision (Dec 8, 2026) — the page opens straight into
 * search and the product feed.
 */
export default function MarketplaceTabScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <MarketplaceHomeScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
});
