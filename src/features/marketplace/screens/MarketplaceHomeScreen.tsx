import { useRouter } from 'expo-router';
import { Package, Search, ShoppingCart, Store as StoreIcon } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { AppMenuButton } from '@/components/ui/AppMenu';
import { theme } from '@/theme';
import { useCartStore } from '../cart.store';
import { ListingCard } from '../components/ListingCard';
import { StoreStripCard } from '../components/StoreStripCard';
import { enabledCategories, labelForCategory } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceCategoryId, MarketplaceListing, MarketplaceStore } from '../marketplace.types';
import { MoeTarget, useMoeList } from '@/features/moe/MoeTarget';

export const MarketplaceHomeScreen: React.FC = () => {
  const router = useRouter();
  const { config, stores, listings, isLoading, error, notConfigured, loadConfig, loadBrowse } = useMarketplaceStore();
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const [category, setCategory] = useState<MarketplaceCategoryId | null>(null);
  const [search, setSearch] = useState('');

  const refresh = useCallback(() => {
    loadBrowse({ category: category ?? undefined, search: search.trim() || undefined });
  }, [category, search, loadBrowse]);

  useEffect(() => {
    loadConfig();
    loadBrowse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(refresh, 350);
    return () => clearTimeout(t);
  }, [refresh]);

  const openListing = (listing: MarketplaceListing) => router.push({ pathname: '/marketplace-listing', params: { id: listing._id } });
  const openStore = (store: MarketplaceStore) => router.push({ pathname: '/marketplace-store', params: { id: store._id } });
  const openListingStore = (listing: MarketplaceListing) => router.push({ pathname: '/marketplace-store', params: { id: listing.store_id } });
  // Moe (flag off = no-op): listing rows in data order + list scroll, focused only.
  const listRef = useRef<FlatList<MarketplaceListing>>(null);
  const scrollOffset = useRef(0);
  useMoeList(
    listings.map((l) => ({ id: l._id, onTap: () => openListing(l) })),
    (d) => { scrollOffset.current = Math.max(0, scrollOffset.current + (d === 'down' ? 600 : -600));
      listRef.current?.scrollToOffset({ offset: scrollOffset.current, animated: true }); },
  );

  /**
   * One search, two kinds of result (homepage spec, Dec 8, 2026):
   * products are matched by the server search; stores are matched
   * here by name, category or area so a store name typed into the
   * same box surfaces that store in the strip.
   */
  const searchTerm = search.trim().toLowerCase();
  const visibleStores = useMemo(() => {
    if (!searchTerm) return stores;
    return stores.filter((store) => {
      const haystack = [store.store_name, labelForCategory(config, store.category), store.address?.streetAddress, store.address?.city, store.address?.state]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(searchTerm);
    });
  }, [stores, searchTerm, config]);

  if (notConfigured) {
    return (
      <View style={styles.centered}>
        <StoreIcon size={40} color={theme.colors.text.tertiary} />
        <Text variant='h3' style={styles.centeredTitle}>
          Shop coming soon
        </Text>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
          The Paytrume Shop is being set up for the {config.city} pilot. Check back shortly — your money will stay protected by escrow on every order.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchBox}>
          <Search size={18} color={theme.colors.text.tertiary} />
          <TextInput value={search} onChangeText={setSearch} placeholder='Search products or stores' placeholderTextColor={theme.colors.text.tertiary} style={styles.searchInput} autoCapitalize='none' />
        </View>
        <MoeTarget id='cart' onTap={() => router.push('/marketplace-cart')}><TouchableOpacity style={styles.iconButton} onPress={() => router.push('/marketplace-cart')}>
          <ShoppingCart size={22} color={theme.colors.primary} />
          {cartCount > 0 && (
            <View style={styles.badge}>
              <Text variant='small' color='#fff' style={styles.badgeText}>
                {cartCount}
              </Text>
            </View>
          )}
        </TouchableOpacity></MoeTarget>
        <AppMenuButton />
      </View>

      <View style={styles.quickLinks}>
        <MoeTarget id='my-orders' onTap={() => router.push('/marketplace-orders')}><TouchableOpacity style={styles.quickLink} onPress={() => router.push('/marketplace-orders')}>
          <Package size={16} color={theme.colors.primary} />
          <Text variant='small' color={theme.colors.primary} style={styles.quickLinkText}>
            My orders
          </Text>
        </TouchableOpacity></MoeTarget>
        <MoeTarget id='sell-on-paytrume' onTap={() => router.push('/marketplace-seller')}><TouchableOpacity style={styles.quickLink} onPress={() => router.push('/marketplace-seller')}>
          <StoreIcon size={16} color={theme.colors.primary} />
          <Text variant='small' color={theme.colors.primary} style={styles.quickLinkText}>
            Sell on Paytrume
          </Text>
        </TouchableOpacity></MoeTarget>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={styles.chipsContent}>
        <MoeTarget id='shop-all' onTap={() => setCategory(null)}><TouchableOpacity style={[styles.chip, category === null && styles.chipActive]} onPress={() => setCategory(null)}>
          <Text variant='small' color={category === null ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
            All
          </Text>
        </TouchableOpacity></MoeTarget>
        {enabledCategories(config).map((c) => (
          <TouchableOpacity key={c.id} style={[styles.chip, category === c.id && styles.chipActive]} onPress={() => setCategory(category === c.id ? null : c.id)}>
            <Text variant='small' color={category === c.id ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isLoading && listings.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          onScroll={(e) => { scrollOffset.current = e.nativeEvent.contentOffset.y; }}
          scrollEventThrottle={100}
          data={listings}
          keyExtractor={(item) => item._id}
          numColumns={2}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={theme.colors.primary} />}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              {error ? (
                <Text variant='small' color={theme.colors.state.error} style={styles.errorText}>
                  {error}
                </Text>
              ) : null}
              {visibleStores.length > 0 && (
                <View style={styles.section}>
                  <Text variant='h3' style={styles.sectionTitle}>
                    {searchTerm ? 'Stores matching your search' : `Stores near you — ${config.city}`}
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripContent}>
                    {visibleStores.map((store) => (
                      <StoreStripCard key={store._id} store={store} onPress={openStore} />
                    ))}
                  </ScrollView>
                </View>
              )}
              <Text variant='h3' style={styles.sectionTitle}>
                {searchTerm ? 'Products matching your search' : category ? labelForCategory(config, category) : 'All items'}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
                {searchTerm
                  ? 'No products match your search. Try a different product name — or check the stores above.'
                  : 'No items listed yet. Pilot stores are being onboarded — check back soon.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => <ListingCard listing={item} onPress={openListing} onStorePress={openListingStore} />}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: theme.colors.background.secondary,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.text.primary,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background.secondary,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  quickLinks: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  quickLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickLinkText: {
    fontWeight: '600',
  },
  chipsRow: {
    maxHeight: 52,
    marginTop: 8,
  },
  chipsContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: theme.colors.background.secondary,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 10,
    paddingBottom: 24,
  },
  section: {
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  stripContent: {
    paddingRight: 6,
  },
  sectionTitle: {
    marginVertical: 12,
    paddingHorizontal: 6,
  },
  errorText: {
    paddingHorizontal: 6,
    marginTop: 8,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  centeredTitle: {
    textAlign: 'center',
  },
  centeredBody: {
    textAlign: 'center',
    lineHeight: 22,
  },
});
