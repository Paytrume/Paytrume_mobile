import { useRouter } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import React from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { EXAMPLE_BOOKING, EXAMPLE_RENTAL_ITEM } from '../rentals.config';
import { useRentalsStore } from '../rentals.store';
import { rentalFeeQuote } from '../subscription';
import { cardStyle, InfoRow } from '../components/RentalUi';

/**
 * Booking & dates (mockup screen 3 of 7).
 *
 * The renter picks the start and end dates and sees the duration and the
 * return deadline before anything is charged. The owner accepts the
 * booking first — auto-accept is a later refinement, not the pilot start.
 *
 * STAGED: dates are the mockups' example labels; a live date picker and
 * availability arrive with the rentals backend. The duration stepper and
 * the fee maths are real, and come from the shared pricing helper
 * (rentalFeeQuote in subscription.ts): the rental fee is always charged —
 * it pays the owner — and subscribers get 10% off it on rentals their
 * plan covers. The deposit hold still applies (payment screen).
 */
export const RentalBookingScreen: React.FC = () => {
  const router = useRouter();
  const plan = useRentalsStore((s) => s.plan);
  const days = useRentalsStore((s) => s.bookingDays);
  const setDays = useRentalsStore((s) => s.setBookingDays);
  const item = EXAMPLE_RENTAL_ITEM;
  const quote = rentalFeeQuote(plan, item, days);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={cardStyle}>
        <Text variant='h3'>{item.shortTitle}</Text>
        <Text variant='small' color={theme.colors.text.secondary}>
          {item.ownerBookingLabel}
        </Text>
      </View>

      <View style={cardStyle}>
        <InfoRow label='Start date' value={EXAMPLE_BOOKING.startDateLabel} />
        <InfoRow label='Return date' value={EXAMPLE_BOOKING.returnDateLabel} />
        <View style={styles.durationRow}>
          <Text variant='body' color={theme.colors.text.secondary}>
            Duration
          </Text>
          <View style={styles.stepper}>
            <TouchableOpacity style={styles.stepButton} onPress={() => setDays(days - 1)} accessibilityLabel='One day less'>
              <Minus size={18} color={theme.colors.primary} />
            </TouchableOpacity>
            <Text variant='body' style={styles.stepValue}>
              {days} {days === 1 ? 'day' : 'days'}
            </Text>
            <TouchableOpacity style={styles.stepButton} onPress={() => setDays(days + 1)} accessibilityLabel='One day more'>
              <Plus size={18} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={cardStyle}>
        <InfoRow
          label='Rental fee'
          value={
            quote.discountApplied
              ? `${days} days × ${formatNaira(item.dailyPriceNaira)} = ${formatNaira(quote.netFeeNaira)} with your 10% plan discount (example)`
              : `${days} days × ${formatNaira(item.dailyPriceNaira)} (example)`
          }
          strikethroughValue={quote.discountApplied ? formatNaira(quote.feeNaira) : undefined}
          emphasised={quote.discountApplied}
        />
        <InfoRow label='Return due' value={EXAMPLE_BOOKING.returnDueLabel} />
      </View>

      <Text variant='small' color={theme.colors.text.secondary}>
        The owner accepts the booking before any payment is taken. Auto-accept for trusted owners is a later refinement in the sketch — the
        pilot starts with owner accepts.
      </Text>

      <Button title='Request booking' onPress={() => router.push('/rental-pay')} />
      <Button
        title='Message the owner'
        variant='secondary'
        onPress={() =>
          Alert.alert('Message the owner', 'In-app chat with the owner is part of the rentals build-out and is not wired in this staged build.')
        }
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  durationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.primaryWithOpacity['15'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { fontWeight: '600', minWidth: 64, textAlign: 'center' },
});
