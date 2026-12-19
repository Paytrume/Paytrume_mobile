import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { useRentalsStore } from '../rentals.store';
import type { RentalPlan } from '../rentals.types';
import { monthlyValueCapLabel, SUBSCRIPTION_TIERS, type SubscriptionTier } from '../subscription';
import { cardStyle, InfoRow } from '../components/RentalUi';

/**
 * Rental plans — the two ways to rent (Anthony, 2026-12-19).
 *
 * Pay per rental stays for casual one-time renters. Subscription tiers
 * are for regular, heavy day-to-day renters — party cooks, electricians,
 * plumbers. Prices decided 2026-12-19: Basic ₦5,000 a month, higher
 * tier ₦10,000 a month.
 *
 * A plan is a membership: it unlocks the items its tier covers and takes
 * 10% off the rental fee on those rentals. The rental fee itself is
 * still charged on every rental — it pays the owner. The refundable
 * deposit still applies to every rental on every plan — it protects the
 * owner; the plan never replaces it.
 *
 * STAGED: choosing a plan here only sets local state so the tier gating
 * on the item and payment screens can be reviewed. No subscription is
 * billed and no money moves — subscription billing needs the rentals
 * backend.
 */
export const RentalTiersScreen: React.FC = () => {
  const plan = useRentalsStore((s) => s.plan);
  const setPlan = useRentalsStore((s) => s.setPlan);

  const planButton = (value: RentalPlan, label: string) => (
    <Button
      title={plan === value ? `${label} — selected` : label}
      variant={plan === value ? 'primary' : 'secondary'}
      onPress={() => setPlan(value)}
      style={styles.planButton}
    />
  );

  const tierCard = (tier: SubscriptionTier) => (
    <View key={tier.id} style={[cardStyle, plan === tier.id && styles.cardActive]}>
      <Text variant='h3'>{tier.name}</Text>
      <Text variant='h2' color={theme.colors.primary} style={styles.price}>
        {formatNaira(tier.monthlyPriceNaira)} / month
      </Text>
      <InfoRow label='Covers' value={tier.coversLabel} />
      <InfoRow label='Rental fee' value='10% off every rental this plan covers' />
      <InfoRow label='Rentals out at once' value={`Up to ${tier.activeRentalsLimit}`} />
      <InfoRow label='Monthly value cap' value={monthlyValueCapLabel(tier)} />
      <InfoRow label='Refundable deposit' value='Still applies to every rental' />
      {planButton(tier.id, `Choose ${tier.name}`)}
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant='body' color={theme.colors.text.secondary}>
        Two ways to rent. Pay per rental if you rent now and then, or take a monthly plan if you rent all the time — made for heavy,
        day-to-day renters like party cooks, electricians and plumbers.
      </Text>

      <View style={[cardStyle, plan === 'per-rental' && styles.cardActive]}>
        <Text variant='h3'>Pay per rental</Text>
        <Text variant='h2' color={theme.colors.primary} style={styles.price}>
          No monthly fee
        </Text>
        <InfoRow label='Covers' value='Any listed item, one rental at a time' />
        <InfoRow label='You pay' value='The full rental fee for each rental' />
        <InfoRow label='Refundable deposit' value='Applies to every rental' />
        {planButton('per-rental', 'Choose pay per rental')}
      </View>

      {SUBSCRIPTION_TIERS.map(tierCard)}

      <Text variant='small' color={theme.colors.text.secondary}>
        A plan is a membership: it unlocks its tier's items and takes 10% off the rental fee on the rentals it covers. The rental fee
        still applies to every rental, because the fee pays the owner, and the refundable deposit still applies on every plan, because
        the deposit protects the owner from damage. Tier limits keep heavy use fair to owners.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  price: { marginVertical: 6 },
  cardActive: { borderWidth: 2, borderColor: theme.colors.primary },
  planButton: { marginTop: 10 },
});
