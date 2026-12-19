import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { EXAMPLE_BOOKING } from '../rentals.config';
import { cardStyle, ChecklistItem, InfoRow, PhotoSlotGrid } from '../components/RentalUi';

const PHOTO_SLOTS = ['Front', 'Back', 'Side', 'Detail'];

/**
 * Return handover (mockup screen 6 of 7).
 *
 * At the end of the period a MOWA gig collects the item from the renter
 * and takes it back to the owner. The renter photographs it at pickup —
 * proof of the condition it left them in. If the renter is running late,
 * the owner can extend the rental in-app instead of charging late fees,
 * when the item is free for more days.
 *
 * Same photo rule as delivery out: the hand-over button stays disabled
 * until every return photo slot is marked.
 */
export const RentalReturnScreen: React.FC = () => {
  const router = useRouter();
  const [captured, setCaptured] = useState<Record<string, boolean>>({});
  const allCaptured = PHOTO_SLOTS.every((s) => captured[s]);
  const toggle = (slot: string) => setCaptured((prev) => ({ ...prev, [slot]: !prev[slot] }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={cardStyle}>
        <InfoRow label='Return due' value={EXAMPLE_BOOKING.returnDueLabel} />
        <InfoRow label='Reminder' value='Sent before it is due' />
        <InfoRow label='Running late?' value='Ask the owner to extend in-app' />
      </View>

      <View style={cardStyle}>
        <ChecklistItem label='MOWA return pickup booked' done />
        <ChecklistItem label='Driver on the way to collect' done={false} />
        <ChecklistItem label='Item on its way back to the owner' done={false} />
      </View>

      <Text variant='h3'>Return photos</Text>
      <Text variant='body' color={theme.colors.text.secondary}>
        Photograph the item as the driver collects it — your proof of the condition it left you in.
      </Text>
      <PhotoSlotGrid slots={PHOTO_SLOTS} captured={captured} onToggle={toggle} />

      <Button title='Hand over to the driver' disabled={!allCaptured} onPress={() => router.push('/rental-inspection')} />

      <Text variant='small' color={theme.colors.text.secondary}>
        The owner inspects on arrival and has a fixed window to confirm or raise a problem — the next screens show both paths.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
});
