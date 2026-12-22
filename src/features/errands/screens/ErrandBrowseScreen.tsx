import { useRouter } from 'expo-router';
import { CreditCard, ListTodo, Plus } from 'lucide-react-native';
import React, { useRef } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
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
 * Layout (Anthony, 2026-12-21): the map is the visual centre of the
 * page, MOWA-sized — full-bleed and half the screen tall — with the
 * working buttons (refresh, my-location) floating at the bottom
 * right of the map, a count of open errands at its top left, and no
 * zoom buttons (pinch zooms). Around the top of the map sits the
 * action row: Open Errands (drops to the list below), Post an
 * Errand (the create action, prominent in the middle), and
 * Subscription. The Open Errands area scrolls
 * underneath — the open list with the user's errand history inside
 * it — in sync with the map through the shared
 * selection (tapping a pin or a card selects the same errand,
 * tapping a pin's callout or the card's Open button opens it).
 * Picking an errand up removes it from the open list, so its pin
 * goes too.
 *
 * Errands are subscription-only on both sides (decided 2026-12-19):
 * without the general subscription the browse explains the gate
 * instead of letting anything be picked up. STAGED: the list starts
 * from the marked example errands in errands.config.ts; live errands
 * arrive with the errands backend (no endpoints exist yet).
 */
export const ErrandBrowseScreen: React.FC = () => {
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const errands = useErrandsStore((s) => s.errands);
  const plan = useErrandsStore((s) => s.plan);
  const selectedId = useErrandsStore((s) => s.selectedErrandId);
  const selectErrand = useErrandsStore((s) => s.selectErrand);

  const openErrands = errands.filter((e) => e.status === 'open');
  const myErrands = errands.filter((e) => e.status !== 'open');
  const subscribed = canUseErrands(plan);

  const listRef = useRef<ScrollView>(null);
  const openSectionY = useRef(0);

  const openErrand = (id: string) => {
    selectErrand(id);
    router.push('/errand-detail');
  };

  const scrollToOpenErrands = () => {
    listRef.current?.scrollTo({ y: Math.max(0, openSectionY.current - 8), animated: true });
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

  // The big map: half the window height, edge to edge — the same
  // visual weight the MOWA map carries on its home screen.
  const mapHeight = Math.round(windowHeight * 0.5);

  return (
    <View style={styles.container}>
      {/* Action row at the top of the map (Anthony, 2026-12-21): Open
          Errands, Post an Errand — the create action, filled and
          prominent in the middle — and Subscription. */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionButton} activeOpacity={0.8} onPress={scrollToOpenErrands}>
          <ListTodo size={18} color={theme.colors.primary} />
          <Text variant='small' color={theme.colors.primary} style={styles.actionLabel}>
            Open Errands
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.actionButtonPrimary]} activeOpacity={0.8} onPress={() => router.push('/errand-post')}>
          <Plus size={18} color={theme.colors.white} />
          <Text variant='small' color={theme.colors.white} style={styles.actionLabel}>
            Post an Errand
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} activeOpacity={0.8} onPress={() => router.push('/rental-tiers')}>
          <CreditCard size={18} color={theme.colors.primary} />
          <Text variant='small' color={theme.colors.primary} style={styles.actionLabel}>
            Subscription
          </Text>
        </TouchableOpacity>
      </View>

      {openErrands.length > 0 ? (
        <ErrandMap errands={openErrands} selectedId={selectedId} onSelect={selectErrand} onOpen={openErrand} height={mapHeight} rounded={false} />
      ) : (
        <View style={styles.emptyMapCard}>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.emptyText}>
            No errands near you yet — post the first one
          </Text>
        </View>
      )}

      <ScrollView ref={listRef} style={styles.list} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!subscribed && <SubscriptionGate />}

        {/* The Open Errands area carries the errand history inside
            it (Anthony, 2026-12-21): the user's own past errands sit
            under a History subheading within this same section — the
            map screen has no separate Errand History button or page. */}
        <View onLayout={(e) => (openSectionY.current = e.nativeEvent.layout.y)} style={styles.openSection}>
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
              <Text variant='h3' style={styles.historyTitle}>
                History
              </Text>
              {myErrands.map(renderCard)}
            </>
          )}
        </View>

        <Text variant='small' color={theme.colors.text.tertiary} style={styles.trustNote}>
          Both sides must be identity-verified (NIN plus video liveness) before any errand. All contact stays in the app.
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  list: { flex: 1 },
  content: { padding: 16, gap: 16 },
  emptyMapCard: {
    ...cardStyle,
    alignItems: 'center',
    paddingVertical: 28,
    marginHorizontal: 16,
  },
  emptyText: { textAlign: 'center' },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: `${theme.colors.primary}10`,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}40`,
  },
  actionButtonPrimary: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  actionLabel: { fontWeight: '700' },
  openSection: { gap: 16 },
  sectionTitle: { marginTop: 4 },
  historyTitle: { marginTop: 8 },
  errandCard: { ...cardStyle, gap: 6 },
  errandCardSelected: { borderWidth: 2, borderColor: theme.colors.primary },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeLabel: { fontWeight: '700' },
  cardTitle: { fontWeight: '700' },
  openButton: { marginTop: 6 },
  trustNote: { textAlign: 'center', paddingHorizontal: 8 },
});
