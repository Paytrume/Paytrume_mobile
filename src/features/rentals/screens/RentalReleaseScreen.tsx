import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { depositForItem } from '../deposit';
import { EXAMPLE_RENTAL_ITEM } from '../rentals.config';
import type { RentalReleaseOutcome } from '../rentals.types';
import { cardStyle, InfoRow } from '../components/RentalUi';

/**
 * Deposit release / partial refund (mockup screen 7 of 7, decision half).
 *
 * The decision screen that closes the rental. All good: the fee releases
 * to the owner minus Paytrume's commission (charged on the rental fee
 * only, never on the deposit) and the full deposit returns to the
 * renter. Settled problem: the agreed cost comes out of the deposit and
 * the rest returns. The deposit figures come from the ONE shared helper
 * in deposit.ts.
 *
 * UNDECIDED, shown without figures exactly as the mockups do:
 * - the rental commission rate ('Minus commission (rate undecided)');
 * - the late fee rate ('The late fee rate itself is still undecided.').
 *
 * NO REAL MONEY MOVEMENT: confirming here records nothing and moves
 * nothing. The actual release/refund needs the rentals backend
 * endpoints — a later step.
 */
export const RentalReleaseScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ outcome?: string }>();
  const outcome: RentalReleaseOutcome = params.outcome === 'settled' ? 'settled' : 'ok';
  const deposit = depositForItem(EXAMPLE_RENTAL_ITEM);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={cardStyle}>
        <InfoRow label='Refundable deposit held' value={deposit.displayLabel} emphasised />
      </View>

      <View style={[cardStyle, outcome === 'ok' && styles.panelActive]}>
        <Text variant='h3' style={styles.panelTitle}>
          Outcome A — all good
        </Text>
        <InfoRow label='Rental fee → owner' value='Minus commission (rate undecided)' />
        <InfoRow label='Deposit → renter' value='Back in full' />
      </View>

      <View style={[cardStyle, outcome === 'settled' && styles.panelActive]}>
        <Text variant='h3' style={styles.panelTitle}>
          Outcome B — damage or late, settled
        </Text>
        <InfoRow label='Agreed repair / cleaning / late cost' value='Taken from the deposit' />
        <InfoRow label='Rest of the deposit → renter' value='Back as normal' />
        <InfoRow label='Rental fee → owner' value='Releases once settled' />
      </View>

      <Text variant='body' color={theme.colors.text.secondary}>
        Late fees come out of the deposit first. If a cost is bigger than the deposit, the renter owes the balance before they can rent or
        buy again. The late fee rate itself is still undecided.
      </Text>

      <Text variant='small' color={theme.colors.text.secondary}>
        No return at all: after the grace period in the sketch (48 hours past due, with reminders), the full deposit goes to the owner, the
        fee releases, and the renter's account is blocked and flagged. If the two sides cannot agree, Paytrume support decides from the
        photo record.
      </Text>

      <Button
        title='Confirm release'
        onPress={() =>
          Alert.alert('Release decision recorded', 'This staged build moves no money — the release runs when the rentals backend lands.', [
            { text: 'Back to rentals', onPress: () => router.replace('/rentals') },
          ])
        }
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  panelTitle: { marginBottom: 6 },
  panelActive: { borderWidth: 2, borderColor: theme.colors.primary },
});
