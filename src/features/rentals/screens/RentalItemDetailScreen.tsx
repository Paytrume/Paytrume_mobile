import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { depositForItem } from '../deposit';
import { EXAMPLE_RENTAL_ITEM } from '../rentals.config';
import { useRentalsStore } from '../rentals.store';
import { planCoversItem, requiredTierForItem, tierById } from '../subscription';
import { cardStyle, InfoRow } from '../components/RentalUi';

/**
 * Item detail (mockup screen 2 of 7, the detail panel of screen 1).
 *
 * Tier gating lives here: under a subscription, an item sits in the
 * renter's plan when their tier covers it — and covered rentals get 10%
 * off the rental fee (the fee itself is always charged; it pays the
 * owner). An item above the renter's tier says a higher tier is needed —
 * and the per-rental option always remains available for it. The
 * refundable deposit applies either way.
 */
export const RentalItemDetailScreen: React.FC = () => {
  const router = useRouter();
  const plan = useRentalsStore((s) => s.plan);
  const item = EXAMPLE_RENTAL_ITEM;
  const deposit = depositForItem(item);
  const covered = planCoversItem(plan, item);
  const requiredTier = tierById(requiredTierForItem(item));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.photoPlaceholder}>
        <Text variant='small' color={theme.colors.text.tertiary}>
          Item photo
        </Text>
      </View>

      <Text variant='h2'>{item.title}</Text>
      <Text variant='body' color={theme.colors.text.secondary}>
        {item.description}
      </Text>

      <View style={cardStyle}>
        <InfoRow label='Available' value={item.availableLabel} />
        <InfoRow label='Rental price' value={`${formatNaira(item.dailyPriceNaira)} / day (example)`} />
        <InfoRow label='Deposit' value={deposit.ruleLabel} />
        <InfoRow label='Delivery' value='MOWA, both ways' />
      </View>

      <View style={[cardStyle, styles.planCard]}>
        {plan === 'per-rental' ? (
          <>
            <Text variant='body' style={styles.planTitle}>
              Rent per rental, or get 10% off items like this with a plan
            </Text>
            <Text variant='small' color={theme.colors.text.secondary}>
              {requiredTier.name} is {formatNaira(requiredTier.monthlyPriceNaira)} a month. It unlocks {requiredTier.coversLabel.toLowerCase()}{' '}
              and takes 10% off the rental fee on the rentals it covers. The refundable deposit still applies to every rental, on every plan.
            </Text>
          </>
        ) : covered ? (
          <>
            <Text variant='body' style={styles.planTitle}>
              In your {tierById(plan).name} plan — 10% off the rental fee
            </Text>
            <Text variant='small' color={theme.colors.text.secondary}>
              This item is in your plan, so its rental fee is 10% off. The refundable deposit ({deposit.displayLabel.toLowerCase()}) still
              applies to this rental.
            </Text>
          </>
        ) : (
          <>
            <Text variant='body' style={styles.planTitle}>
              This item needs the {requiredTier.name} under a plan
            </Text>
            <Text variant='small' color={theme.colors.text.secondary}>
              Your current plan does not cover it. You can move up a tier, or rent this item per rental instead — the per-rental option is
              always available. The refundable deposit applies either way.
            </Text>
          </>
        )}
        <Button title='See rental plans' variant='secondary' onPress={() => router.push('/rental-tiers')} style={styles.planButton} />
      </View>

      <Button title='Book this item' onPress={() => router.push('/rental-book')} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  photoPlaceholder: {
    height: 180,
    borderRadius: 12,
    backgroundColor: theme.colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planCard: { gap: 8 },
  planTitle: { fontWeight: '700' },
  planButton: { marginTop: 4 },
});
