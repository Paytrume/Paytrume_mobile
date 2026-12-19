import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';

/**
 * Inspection & outcomes (mockup screen 7 of 7, inspection half).
 *
 * The owner inspects inside a fixed window (the sketch suggests 24
 * hours, like the food auto-release window) and either confirms OK or
 * raises a problem — damage, a missing part, or a late return. Raising
 * a problem opens a dispute and freezes the fee and the deposit, exactly
 * like today's dispute rule. Silence in the window auto-releases: fee
 * to owner, deposit back to renter.
 *
 * The late path carries NO late-fee figure: the rate is undecided, and
 * the release screen says so in the mockups' own words.
 */
export const RentalInspectionScreen: React.FC = () => {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant='body' color={theme.colors.text.secondary}>
        The item is back. The owner compares it against the handover photos inside the inspection window (the sketch suggests 24 hours,
        like the food auto-release window).
      </Text>

      <Text variant='h3'>Before — at handover</Text>
      <View style={styles.compareRow}>
        {['Front', 'Detail'].map((slot) => (
          <View key={slot} style={styles.compareSlot}>
            <Text variant='small' color={theme.colors.text.tertiary}>
              {slot}
            </Text>
          </View>
        ))}
      </View>

      <Text variant='h3'>After — on return</Text>
      <View style={styles.compareRow}>
        {['Front', 'Detail'].map((slot) => (
          <View key={slot} style={styles.compareSlot}>
            <Text variant='small' color={theme.colors.text.tertiary}>
              {slot}
            </Text>
          </View>
        ))}
      </View>

      <Button title='Confirm OK — release everything' onPress={() => router.push({ pathname: '/rental-release', params: { outcome: 'ok' } })} />
      <Button
        title='Report damage or a missing part'
        variant='secondary'
        onPress={() => router.push({ pathname: '/rental-release', params: { outcome: 'settled' } })}
      />
      <Button
        title='Item came back late'
        variant='secondary'
        onPress={() => router.push({ pathname: '/rental-release', params: { outcome: 'settled' } })}
      />

      <Text variant='small' color={theme.colors.text.secondary}>
        Reporting a problem freezes both the fee and the deposit until it is settled — the same dispute rule as today. Normal wear is not
        damage: small scuffs from ordinary use are the owner's cost of renting. If the owner does nothing in the window, it auto-releases.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  compareRow: { flexDirection: 'row', gap: 10 },
  compareSlot: {
    flex: 1,
    minHeight: 84,
    borderRadius: 10,
    backgroundColor: theme.colors.background.tertiary,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
