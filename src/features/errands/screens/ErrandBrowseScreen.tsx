import { useRouter } from 'expo-router';
import { ChevronDown, CreditCard, ListTodo, Plus } from 'lucide-react-native';
import React, { useState } from 'react';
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
 * Layout (Anthony, 2026-12-21; expansion approved 2026-12-25): the
 * map fills the whole screen under the action row — the same visual
 * weight the MOWA map carries — with the working buttons (refresh,
 * my-location) floating at its left side, vertically centred (moved
 * from the bottom right on 2026-12-25, where the floating plus
 * button overlapped them) and no zoom buttons
 * (pinch zooms). Across the top sits the action row: Open Errands,
 * Post an Errand (the create action, prominent in the middle), and
 * Subscription.
 *
 * Open Errands is an expanding menu over the map, MOWA-style: tapping
 * it raises the list panel all the way to the top of the map area,
 * stopping just below the three action buttons, so the whole list
 * can be scanned at once; closing it drops the panel and the map
 * takes the whole screen again. The pins stay the quick view —
 * tapping a pin selects that errand on the map (its callout opens
 * it) — and the list and the map stay in sync through the shared
 * selection. The panel also carries the user's errand history under
 * a History subheading; the map screen has no separate history page.
 * Picking an errand up removes it from the open list, so its pin
 * goes too.
 *
 * Errands are subscription-only on both sides (decided 2026-12-19):
 * without the general subscription the panel explains the gate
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

  // The expanding Open Errands panel, and the measured height of the
  // map area (the map fills it edge to edge; ErrandMap takes an
  // explicit height, measured here on layout).
  const [listOpen, setListOpen] = useState(false);
  const [mapAreaHeight, setMapAreaHeight] = useState(() => Math.round(windowHeight * 0.6));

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
    <View style={styles.container}>
      {/* Action row at the top (Anthony, 2026-12-21): Open Errands —
          the toggle for the expanding list — Post an Errand, the
          create action, filled and prominent in the middle, and
          Subscription. */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionButton, listOpen && styles.actionButtonPrimary]}
          activeOpacity={0.8}
          onPress={() => setListOpen((open) => !open)}
          accessibilityRole='button'
          accessibilityState={{ expanded: listOpen }}
        >
          <ListTodo size={18} color={listOpen ? theme.colors.white : theme.colors.primary} />
          <Text variant='small' color={listOpen ? theme.colors.white : theme.colors.primary} style={styles.actionLabel}>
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

      {/* The map area: the map fills it completely. The Open Errands
          panel overlays it when expanded, its top edge stopping just
          below the action row above. */}
      <View style={styles.mapArea} onLayout={(e) => setMapAreaHeight(e.nativeEvent.layout.height)}>
        <ErrandMap errands={openErrands} selectedId={selectedId} onSelect={selectErrand} onOpen={openErrand} height={mapAreaHeight} rounded={false} />

        {openErrands.length === 0 && !listOpen && (
          <View style={styles.emptyChip} pointerEvents='none'>
            <Text variant='small' color={theme.colors.text.secondary} style={styles.emptyText}>
              No errands near you yet — post the first one
            </Text>
          </View>
        )}

        {listOpen && (
          <View style={styles.listPanel}>
            <View style={styles.panelHandle} />
            <View style={styles.panelHeader}>
              <Text variant='h3'>Open errands</Text>
              <TouchableOpacity style={styles.closeButton} activeOpacity={0.8} onPress={() => setListOpen(false)} accessibilityRole='button' accessibilityLabel='Close the open errands list'>
                <ChevronDown size={18} color={theme.colors.primary} />
                <Text variant='small' color={theme.colors.primary} style={styles.actionLabel}>
                  Close
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.panelList} contentContainerStyle={styles.panelContent} showsVerticalScrollIndicator={false}>
              {!subscribed && <SubscriptionGate />}

              {/* The panel carries the errand history inside it
                  (Anthony, 2026-12-21): the user's own past errands
                  sit under a History subheading within this same
                  section — no separate Errand History button or
                  page. */}
              <View style={styles.openSection}>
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
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  mapArea: { flex: 1, position: 'relative' },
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
  emptyChip: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: theme.colors.background.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  emptyText: { textAlign: 'center' },
  listPanel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.background.modal,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 10,
  },
  panelHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border.medium,
    marginTop: 8,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  panelList: { flex: 1 },
  panelContent: { padding: 16, gap: 16 },
  openSection: { gap: 16 },
  historyTitle: { marginTop: 8 },
  errandCard: { ...cardStyle, gap: 6 },
  errandCardSelected: { borderWidth: 2, borderColor: theme.colors.primary },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeLabel: { fontWeight: '700' },
  cardTitle: { fontWeight: '700' },
  openButton: { marginTop: 6 },
  trustNote: { textAlign: 'center', paddingHorizontal: 8 },
});
