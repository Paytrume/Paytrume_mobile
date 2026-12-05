import React from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/typography/Text';
import { MarketplaceHomeScreen } from '../../features/marketplace/screens/MarketplaceHomeScreen';
import { theme } from '../../theme';

export default function MarketplaceTabScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text variant='h2'>Marketplace</Text>
        <Text variant='small' color={theme.colors.text.tertiary}>
          Order from verified stores — every payment held in escrow until you confirm delivery.
        </Text>
      </View>
      <MarketplaceHomeScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 2,
  },
});
