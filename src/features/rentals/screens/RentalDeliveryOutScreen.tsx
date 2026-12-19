import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { cardStyle, ChecklistItem, PhotoSlotGrid } from '../components/RentalUi';

const PHOTO_SLOTS = ['Front', 'Back', 'Side', 'Detail'];

/**
 * Delivery out & handover (mockup screen 5 of 7).
 *
 * On the start date a MOWA gig carries the item from owner to renter —
 * the same createGig flow as a Shop order. At handover the renter takes
 * condition photos in the app before accepting; those photos are the
 * "before" record every later decision is judged against. The rental
 * clock starts when the renter confirms receipt.
 *
 * Flow rule enforced here: no photos, no release — the confirm button
 * stays disabled until every condition photo slot is marked.
 */
export const RentalDeliveryOutScreen: React.FC = () => {
  const router = useRouter();
  const [captured, setCaptured] = useState<Record<string, boolean>>({});
  const allCaptured = PHOTO_SLOTS.every((s) => captured[s]);
  const toggle = (slot: string) => setCaptured((prev) => ({ ...prev, [slot]: !prev[slot] }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={cardStyle}>
        <ChecklistItem label='Owner confirmed the booking' done />
        <ChecklistItem label='MOWA driver collected the item' done />
        <ChecklistItem label='Driver is on the way to you' done />
        <ChecklistItem label='Item handed over' done={false} />
      </View>

      <Text variant='h3'>Condition photos — the “before” record</Text>
      <Text variant='body' color={theme.colors.text.secondary}>
        Photograph the item in the app before you accept it. These photos are what the return inspection is compared against.
      </Text>
      <PhotoSlotGrid slots={PHOTO_SLOTS} captured={captured} onToggle={toggle} />

      <Text variant='small' color={theme.colors.text.secondary}>
        Photos are part of the flow, not paperwork: no photos, no release. The rental clock starts when you confirm receipt.
      </Text>

      <Button title='Confirm receipt — start the clock' disabled={!allCaptured} onPress={() => router.push('/rental-return')} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
});
