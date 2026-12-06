import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { ListingCard } from '../components/ListingCard';
import { labelForCategory } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceListing } from '../marketplace.types';

export const StoreScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { config, selectedStore, storeListings, isLoading, loadStore } = useMarketplaceStore();

  useEffect(() => {
    if (params.id) {
      loadStore(params.id);
    }
  }, [params.id, loadStore]);

  const openListing = (listing: MarketplaceListing) => router.push({ pathname: '/marketplace-listing', params: { id: listing._id } });

  if (isLoading && !selectedStore) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  if (!selectedStore) {
    return (
      <View style={styles.centered}>
        <Text variant='body' color={theme.colors.text.secondary}>
          Store not found.
        </Text>
      </View>
    );
  }

  const area = [selectedStore.address?.streetAddress, selectedStore.address?.city, selectedStore.address?.state].filter(Boolean).join(', ');

  return (
    <FlatList
      data={storeListings}
      keyExtractor={(item) => item._id}
      numColumns={2}
      style={styles.container}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text variant='h2'>{selectedStore.store_name}</Text>
          <Text variant='small' color={theme.colors.primary} style={styles.category}>
            {labelForCategory(config, selectedStore.category)}
            {area ? ` • ${area}` : ''}
          </Text>
          {selectedStore.description ? (
            <Text variant='body' color={theme.colors.text.secondary} style={styles.description}>
              {selectedStore.description}
            </Text>
          ) : null}
          <View style={styles.escrowNote}>
            <Text variant='small' color={theme.colors.text.secondary}>
              Every order from this store is paid into Paytrume escrow. The store is only paid after you confirm delivery.
            </Text>
          </View>
          <Text variant='h3' style={styles.sectionTitle}>
            Items
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.centered}>
          <Text variant='body' color={theme.colors.text.secondary}>
            This store has no items listed yet.
          </Text>
        </View>
      }
      renderItem={({ item }) => <ListingCard listing={item} onPress={openListing} />}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  listContent: {
    paddingHorizontal: 10,
    paddingBottom: 24,
  },
  header: {
    paddingHorizontal: 6,
    paddingTop: 16,
    gap: 6,
  },
  category: {
    fontWeight: '600',
  },
  description: {
    lineHeight: 22,
  },
  escrowNote: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    backgroundColor: `${theme.colors.primary}10`,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 6,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
});
