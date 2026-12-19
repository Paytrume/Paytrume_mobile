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
import { rentalFeeQuote, SUBSCRIBER_FEE_DISCOUNT_PERCENT } from '../subscription';
import { cardStyle, InfoRow } from '../components/RentalUi';

/**
 * Payment & deposit hold (mockup screen 4 of 7).
 *
 * One payment into the Paytrume escrow hold, in two parts: the rental
 * fee for the whole period, and the refundable deposit held separately
 * inside the same hold. The deposit amount comes from the ONE shared
 * helper in deposit.ts.
 *
 * The rental fee is always charged — it pays the owner. A subscription
 * plan never covers it; subscribers instead get 10% off the fee on
 * rentals their plan covers, shown as its own line below (the discount
 * comes from the shared pricing helper, rentalFeeQuote). The deposit
 * hold applies in full on every plan, because the deposit protects the
 * owner and the plan is only a membership.
 *
 * NO REAL MONEY MOVEMENT: this screen is UI plus the deposit
 * calculation only. Creating the escrow hold needs rentals backend
 * endpoints (hold, then release/refund) which are a later step; the
 * button below only advances the staged flow so the screens can be
 * reviewed end to end. Nothing here calls Paystack, Stripe or any
 * payment API.
 */
export const RentalPaymentScreen: React.FC = () => {
  const router = useRouter();
  const plan = useRentalsStore((s) => s.plan);
  const days = useRentalsStore((s) => s.bookingDays);
  const item = EXAMPLE_RENTAL_ITEM;
  const deposit = depositForItem(item);
  const quote = rentalFeeQuote(plan, item, days);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant='body' color={theme.colors.text.secondary}>
        One payment into the Paytrume escrow hold, in two parts — the rental fee and the refundable deposit, held separately inside the same
        hold.
      </Text>

      <View style={cardStyle}>
        <InfoRow label={`Rental fee — ${days} ${days === 1 ? 'day' : 'days'}`} value={`${formatNaira(quote.feeNaira)} (example)`} />
        {quote.discountApplied && (
          <InfoRow label={`Subscriber discount (${SUBSCRIBER_FEE_DISCOUNT_PERCENT}% off the fee)`} value={`-${formatNaira(quote.discountNaira)}`} />
        )}
        <InfoRow label='Refundable deposit' value={deposit.displayLabel} />
        <InfoRow label='Delivery out (MOWA)' value='Set at booking' />
        <InfoRow label='Delivery back (MOWA)' value='Set at booking' />
        <InfoRow label='Paystack fee' value='Shown as its own line' />
        <InfoRow label='Total due today' value='Fee + deposit + delivery' emphasised />
      </View>

      <Text variant='small' color={theme.colors.text.secondary}>
        Nothing reaches the owner yet. The fee and the deposit stay in the hold until the item comes back and the inspection closes. The
        deposit is never Paytrume's money — it is only touched through a settled dispute.
      </Text>

      <Button title='Pay into escrow' onPress={() => router.push('/rental-delivery-out')} />
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.caption}>
        Card, bank transfer, or USSD via Paystack — same as Shop orders.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  caption: { textAlign: 'center' },
});
