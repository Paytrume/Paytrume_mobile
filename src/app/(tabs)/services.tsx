import React from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/typography/Text';
import { AppMenuButton } from '../../components/ui/AppMenu';
import { ServicesHomeScreen } from '../../features/services-community/screens/ServicesHomeScreen';
import { theme } from '../../theme';

/** Services tab (Anthony's naming: Shop for products, Services for home trades). */
export default function ServicesTabScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text variant='h2'>Services</Text>
        <AppMenuButton />
      </View>
      <ServicesHomeScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.modal },
  header: { paddingHorizontal: 16, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
