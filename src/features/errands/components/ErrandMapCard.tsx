import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { useErrandsStore } from '../errands.store';
import { ErrandMap } from './ErrandMap';

/**
 * The errand map on the dashboard (the welcome screen) — decided
 * 2026-12-19, sketch section 6. Open errands near the user show as
 * pins so people see live activity the moment they open the app;
 * tapping a pin opens that errand. A Post an errand button sits on the
 * card. When nothing is open near the user, the card says so and
 * invites the first post instead of sitting empty.
 */
export const ErrandMapCard: React.FC = () => {
  const router = useRouter();
  const errands = useErrandsStore((s) => s.errands);
  const selectedId = useErrandsStore((s) => s.selectedErrandId);
  const selectErrand = useErrandsStore((s) => s.selectErrand);
  const openErrands = errands.filter((e) => e.status === 'open');

  const openErrand = (id: string) => {
    selectErrand(id);
    router.push('/errand-detail');
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text variant='h3'>Errands near you</Text>
        <TouchableOpacity style={styles.postButton} activeOpacity={0.8} onPress={() => router.push('/errand-post')}>
          <Text variant='small' color={theme.colors.white} style={styles.postButtonText}>
            Post an errand
          </Text>
        </TouchableOpacity>
      </View>

      {openErrands.length > 0 ? (
        <>
          <ErrandMap errands={openErrands} selectedId={selectedId} onSelect={selectErrand} onOpen={openErrand} height={190} />
          <Text variant='small' color={theme.colors.text.secondary} style={styles.caption}>
            Tap a pin to open an errand. Errands are subscription-only — the general subscription covers errands and rentals.
          </Text>
        </>
      ) : (
        <View style={styles.emptyState}>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.emptyText}>
            No errands near you yet — post the first one
          </Text>
          <TouchableOpacity style={styles.emptyButton} activeOpacity={0.8} onPress={() => router.push('/errand-post')}>
            <Text variant='body' color={theme.colors.white} style={styles.postButtonText}>
              Post an errand
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 24,
    marginBottom: 32,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 16,
    backgroundColor: theme.colors.background.primary,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  postButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  postButtonText: { fontWeight: '700' },
  caption: { marginTop: 2 },
  emptyState: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  emptyText: { textAlign: 'center' },
  emptyButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
});
