import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { canUseErrands } from '../access';
import { errandTypeLabel } from '../errands.config';
import { useErrandsStore } from '../errands.store';
import type { Errand } from '../errands.types';
import { ErrandMap } from '../components/ErrandMap';
import { cardStyle, ErrandStatusChip, SubscriptionGate } from '../components/ErrandUi';

/**
 * Errands — browse, with the map.
 *
 * Open errands near the runner show as pins on the map and as a list
 * below it; the two stay in sync through the shared selection (tapping
 * a pin or a card selects the same errand, tapping a pin's callout or
 * the card's Open button opens it). Picking an errand up removes it
 * from the open list, so its pin goes too.
 *
 * Errands are subscription-only on both sides (decided 2026-12-19):
 * without the general subscription the browse explains the gate
 * instead of letting anything be picked up. STAGED: the list starts
 * from the marked example errands in errands.config.ts; live errands
 * arrive with the errands backend (no endpoints exist yet).
 */
export const ErrandBrowseScreen: React.FC = () => {
  const router = useRouter();
  const errands = useErrandsStore((s) => s.errands);
  const plan = useErrandsStore((s) => s.plan);
  const selectedId = useErrandsStore((s) => s.selectedErrandId);
  const selectErrand = useErrandsStore((s) => s.selectErrand);

  const openErrands = errands.filter((e) => e.status === 'open');
  const myErrands = errands.filter((e) => e.status !== 'open');
  const subscribed = canUseErrands(plan);

  const openErrand = (id: string) => {
    selectErrand(id);
    router.push('/errand-detail');
  };

  const renderCard = (errand: Errand) => {
    const selected = errand.id === selectedId;
    return (
      <TouchableOpacity
        key={errand.id}
        style={[styles.errandCard, selected && styles.errandCardSelected]}
        onPress={() => selectErrand(errand.id)}
        accessibilityRole='button'
      >
        <View style={styles.cardTopRow}>
          <Text variant='small' color={theme.colors.primary} style={styles.typeLabel}>
            {errandTypeLabel(errand.type)}
            {errand.isExample ? ' · example' : ''}
          </Text>
          <ErrandStatusChip status={errand.status} />
        </View>
        <Text variant='h3' style={styles.cardTitle}>
          {errand.title}
        </Text>
        <Text variant='small' color={theme.colors.text.secondary}>
          {errand.areaLabel} · Run window {errand.runWindowHours}h (set by the requester)
        </Text>
        {errand.goodsEstimateNaira !== null && (
          <Text variant='small' color={theme.colors.text.secondary}>
            Goods money prepaid by the requester: {formatNaira(errand.goodsEstimateNaira)}
          </Text>
        )}
        <Text variant='small' color={theme.colors.text.secondary}>
          {errand.requesterLabel}
        </Text>
        <Button title='Open errand' onPress={() => openErrand(errand.id)} style={styles.openButton} />
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!subscribed && <SubscriptionGate />}

      {openErrands.length > 0 ? (
        <ErrandMap errands={openErrands} selectedId={selectedId} onSelect={selectErrand} onOpen={openErrand} height={280} />
      ) : (
        <View style={styles.emptyCard}>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.emptyText}>
            No errands near you yet — post the first one
          </Text>
        </View>
      )}

      <Button title='Post an errand' onPress={() => router.push('/errand-post')} />

      <Text variant='h3' style={styles.sectionTitle}>
        Open errands
      </Text>
      {openErrands.length > 0 ? (
        openErrands.map(renderCard)
      ) : (
        <Text variant='body' color={theme.colors.text.secondary}>
          Nothing open right now. New errands appear here and on the map.
        </Text>
      )}

      {myErrands.length > 0 && (
        <>
          <Text variant='h3' style={styles.sectionTitle}>
            My errands
          </Text>
          {myErrands.map(renderCard)}
        </>
      )}

      <Text variant='small' color={theme.colors.text.tertiary} style={styles.trustNote}>
        Both sides must be identity-verified (NIN plus video liveness) before any errand. All contact stays in the app.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  emptyCard: { ...cardStyle, alignItems: 'center', paddingVertical: 28 },
  emptyText: { textAlign: 'center' },
  sectionTitle: { marginTop: 4 },
  errandCard: { ...cardStyle, gap: 6 },
  errandCardSelected: { borderWidth: 2, borderColor: theme.colors.primary },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeLabel: { fontWeight: '700' },
  cardTitle: { fontWeight: '700' },
  openButton: { marginTop: 6 },
  trustNote: { textAlign: 'center', paddingHorizontal: 8 },
});
