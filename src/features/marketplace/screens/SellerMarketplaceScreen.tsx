import { useFocusEffect, useRouter } from 'expo-router';
import { Check, ChevronDown, ChevronRight, Plus } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { createStore, deleteListing, fetchMyListings, fetchMyStore, updateListing } from '../marketplace.api';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { formatNaira, labelForCategory, priceLabelForListing, selectableIndustries } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceCategoryId, MarketplaceConfig, MarketplaceListing, MarketplaceOrder, MarketplaceStore } from '../marketplace.types';
import type { SellerOrderAction } from '../marketplace.api';

const NEXT_ACTION: Partial<Record<MarketplaceOrder['status'], { action: SellerOrderAction; label: string }>> = {
  'payment-in-escrow': { action: 'accept', label: 'Accept order' },
  accepted: { action: 'prepare', label: 'Start preparing' },
  preparing: { action: 'ready', label: 'Mark ready for pickup' },
  'ready-for-pickup': { action: 'picked-up', label: 'Hand to driver (picked up)' },
  'picked-up': { action: 'delivered', label: 'Mark delivered' },
};

/**
 * Expandable multi-select category picker driven by the server
 * catalogue tree (config.category_tree) — Anthony, 2026-12-25.
 *
 * The old picker forced exactly one category: pick an industry and
 * its first type was auto-assigned, with no way to add the others.
 * Now every industry is an expandable section and the seller adds
 * every type that matches what they sell, across as many industries
 * as apply. The first added type is the store's main category (the
 * backend's single `category` field today); the full selection rides
 * along as `categories` so nothing the seller picked is dropped.
 * Disabled branches never appear — the server only sends them as
 * catalogue information, and it rejects them on write as well.
 */
const CategoryPicker: React.FC<{
  config: MarketplaceConfig;
  values: MarketplaceCategoryId[];
  onChange: (ids: MarketplaceCategoryId[]) => void;
}> = ({ config, values, onChange }) => {
  const industries = selectableIndustries(config);
  const [expandedIds, setExpandedIds] = useState<string[]>(() => {
    const withSelection = industries.filter((i) => i.types.some((t) => values.includes(t.id))).map((i) => i.id);
    return withSelection.length > 0 ? withSelection : industries[0] ? [industries[0].id] : [];
  });

  const toggleIndustry = (id: string) => setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleType = (id: MarketplaceCategoryId) => onChange(values.includes(id) ? values.filter((x) => x !== id) : [...values, id]);

  if (industries.length === 0) return null;
  return (
    <>
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
        Industries & categories
      </Text>
      <Text variant='small' color={theme.colors.text.secondary}>
        Expand an industry and add every category that matches what you sell. You can add categories from more than one industry.
      </Text>
      {industries.map((industry) => {
        const isOpen = expandedIds.includes(industry.id);
        const addedHere = industry.types.filter((t) => values.includes(t.id)).length;
        return (
          <View key={industry.id} style={styles.industryBlock}>
            <TouchableOpacity style={styles.industryHeader} onPress={() => toggleIndustry(industry.id)} accessibilityRole='button' accessibilityState={{ expanded: isOpen }}>
              <Text variant='body' style={styles.industryLabel}>
                {industry.label}
              </Text>
              {addedHere > 0 && (
                <Text variant='small' color={theme.colors.primary} style={styles.chipText}>
                  {addedHere} added
                </Text>
              )}
              {isOpen ? <ChevronDown size={18} color={theme.colors.text.secondary} /> : <ChevronRight size={18} color={theme.colors.text.secondary} />}
            </TouchableOpacity>
            {isOpen && (
              <View style={styles.chipsRow}>
                {industry.types.map((type) => {
                  const selected = values.includes(type.id);
                  return (
                    <TouchableOpacity
                      key={type.id}
                      style={[styles.chip, styles.chipToggle, selected && styles.chipActive]}
                      onPress={() => toggleType(type.id)}
                      accessibilityRole='checkbox'
                      accessibilityState={{ checked: selected }}
                    >
                      {selected ? <Check size={14} color='#fff' /> : <Plus size={14} color={theme.colors.text.primary} />}
                      <Text variant='small' color={selected ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
      {values.length > 0 && (
        <Text variant='small' color={theme.colors.text.tertiary}>
          Main category: {labelForCategory(config, values[0])}
          {values.length > 1 ? ` · plus ${values.length - 1} more` : ''}
        </Text>
      )}
    </>
  );
};

export const SellerMarketplaceScreen: React.FC = () => {
  const router = useRouter();
  const { config, sellerOrders, loadConfig, loadSellerOrders, doSellerAction, doRetryMowaGig } = useMarketplaceStore();
  const [store, setStore] = useState<MarketplaceStore | null>(null);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notConfigured, setNotConfigured] = useState(false);

  // Create-store form
  const [storeName, setStoreName] = useState('');
  const [storeCategories, setStoreCategories] = useState<MarketplaceCategoryId[]>(['food']);
  const [storeDescription, setStoreDescription] = useState('');
  const [storeStreet, setStoreStreet] = useState('');
  const [storeLat, setStoreLat] = useState('');
  const [storeLng, setStoreLng] = useState('');
  const [storeCac, setStoreCac] = useState('');
  const [isCreatingStore, setIsCreatingStore] = useState(false);

  const refresh = useCallback(async () => {
    loadConfig();
    try {
      const [myStore, myListings] = await Promise.all([fetchMyStore(), fetchMyListings()]);
      setStore(myStore);
      setListings(myListings);
      setNotConfigured(false);
      if (myStore) {
        loadSellerOrders();
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'MarketplaceNotConfiguredError') {
        setNotConfigured(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, [loadSellerOrders, loadConfig]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const handleCreateStore = async () => {
    if (!storeName.trim()) {
      Alert.alert('Store name needed', 'Give your store a name buyers will recognise.');
      return;
    }
    if (storeCategories.length === 0) {
      Alert.alert('Choose a category', 'Add at least one category that matches what you sell.');
      return;
    }
    setIsCreatingStore(true);
    try {
      const latitude = Number(storeLat);
      const longitude = Number(storeLng);
      const hasCoords = storeLat.trim() !== '' && storeLng.trim() !== '' && Number.isFinite(latitude) && Number.isFinite(longitude);
      const created = await createStore({
        store_name: storeName.trim(),
        description: storeDescription.trim() || undefined,
        category: storeCategories[0],
        categories: storeCategories,
        streetAddress: storeStreet.trim() || undefined,
        city: config.city,
        state: 'Lagos',
        cac_number: storeCac.trim() || undefined,
        latitude: hasCoords ? latitude : undefined,
        longitude: hasCoords ? longitude : undefined,
      });
      setStore(created);
      Alert.alert('Store submitted', 'Your store is pending approval. Once approved, you can publish listings and receive orders — every order is paid into escrow before you prepare anything.');
    } catch (error) {
      Alert.alert('Could not create store', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsCreatingStore(false);
    }
  };

  const handleToggleListing = async (listing: MarketplaceListing) => {
    try {
      const updated = await updateListing(listing._id, { available: !listing.available });
      setListings((prev) => prev.map((l) => (l._id === listing._id ? updated : l)));
    } catch (error) {
      Alert.alert('Update failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const handleDeleteListing = (listing: MarketplaceListing) => {
    Alert.alert('Remove this item?', listing.name, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteListing(listing._id);
            setListings((prev) => prev.filter((l) => l._id !== listing._id));
          } catch (error) {
            Alert.alert('Remove failed', error instanceof Error ? error.message : 'Please try again.');
          }
        },
      },
    ]);
  };

  const handleOrderAction = async (order: MarketplaceOrder) => {
    const next = NEXT_ACTION[order.status];
    if (!next) return;
    try {
      await doSellerAction(order._id, next.action);
    } catch (error) {
      Alert.alert('Action failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const handleRetryMowaGig = async (order: MarketplaceOrder) => {
    try {
      const updated = await doRetryMowaGig(order._id);
      if (updated.mowa?.gig_id) {
        Alert.alert('Delivery booked', `A MOWA driver can now pick up this order (gig #${updated.mowa.gig_id}). Keep the package ready at the store.`);
      } else {
        Alert.alert('Still booking', 'The delivery booking did not complete yet. It will keep retrying automatically — you can also try again here.');
      }
    } catch (error) {
      Alert.alert('Retry failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  if (notConfigured) {
    return (
      <View style={styles.centered}>
        <Text variant='h3' style={styles.centeredTitle}>
          Shop coming soon
        </Text>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
          Seller onboarding opens with the {config.city} pilot. Stores will be approved one by one before they can list.
        </Text>
      </View>
    );
  }

  const completedOrders = sellerOrders.filter((o) => o.status === 'complete');
  const totalSales = completedOrders.reduce((sum, o) => sum + o.seller_amount, 0);
  const inEscrow = sellerOrders
    .filter((o) => ['payment-in-escrow', 'accepted', 'preparing', 'ready-for-pickup', 'picked-up', 'delivered'].includes(o.status))
    .reduce((sum, o) => sum + o.seller_amount, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!store ? (
        <View style={styles.card}>
          <Text variant='h3'>Open your store</Text>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.bodyText}>
            List your items on the Paytrume marketplace. You never prepare an order on a promise — you are only notified after the buyer has paid into escrow.
          </Text>
          <Input label='Store name' value={storeName} onChangeText={setStoreName} placeholder='e.g. Mama Nkechi Kitchen' />
          <CategoryPicker config={config} values={storeCategories} onChange={setStoreCategories} />
          <Input label='What do you sell?' value={storeDescription} onChangeText={setStoreDescription} placeholder='Short description of your store' />
          <Input label='Store address' value={storeStreet} onChangeText={setStoreStreet} placeholder={`Street, area, ${config.city}`} />
          <Text variant='small' color={theme.colors.text.tertiary}>
            Optional: your store's location coordinates let delivery be priced by the real distance to each buyer. Without them, a flat pilot delivery fee applies.
          </Text>
          <Input label='Store latitude (optional)' value={storeLat} onChangeText={setStoreLat} placeholder='e.g. 6.5244' keyboardType='numeric' />
          <Input label='Store longitude (optional)' value={storeLng} onChangeText={setStoreLng} placeholder='e.g. 3.3792' keyboardType='numeric' />
          <Input label='CAC registration number (if any)' value={storeCac} onChangeText={setStoreCac} placeholder='RC number' />
          <Button title={isCreatingStore ? 'Submitting...' : 'Submit store for approval'} onPress={handleCreateStore} loading={isCreatingStore} disabled={isCreatingStore} />
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text variant='h3' style={styles.flex1}>
                {store.store_name}
              </Text>
              <Text variant='small' color={store.status === 'approved' ? theme.colors.state.success : theme.colors.state.warning} style={styles.statusText}>
                {store.status === 'approved' ? 'Approved' : store.status === 'pending' ? 'Pending approval' : 'Suspended'}
              </Text>
            </View>
            <Text variant='small' color={theme.colors.text.tertiary}>
              {labelForCategory(config, store.category)} • Commission {config.commission_percent}% is taken from your release, never added to the buyer's price.
            </Text>
            {store.status !== 'approved' && (
              <Text variant='small' color={theme.colors.text.secondary} style={styles.bodyText}>
                Your store is being reviewed. Listings can be prepared, but they only go live once the store is approved.
              </Text>
            )}
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text variant='h3'>{formatNaira(totalSales)}</Text>
                <Text variant='small' color={theme.colors.text.tertiary}>
                  Released to you ({completedOrders.length} orders)
                </Text>
              </View>
              <View style={styles.stat}>
                <Text variant='h3'>{formatNaira(inEscrow)}</Text>
                <Text variant='small' color={theme.colors.text.tertiary}>
                  In escrow now
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text variant='h3' style={styles.cardTitle}>
              Orders to fulfil
            </Text>
            {sellerOrders.length === 0 ? (
              <Text variant='body' color={theme.colors.text.secondary}>
                No marketplace orders yet. You will be notified when a paid order lands — remember, an order only reaches you after the buyer's money is in escrow.
              </Text>
            ) : (
              sellerOrders.map((order) => {
                const next = NEXT_ACTION[order.status];
                return (
                  <View key={order._id} style={styles.orderRow}>
                    <View style={styles.rowBetween}>
                      <Text variant='body' style={styles.flex1} numberOfLines={1}>
                        {order.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
                      </Text>
                      <OrderStatusBadge status={order.status} />
                    </View>
                    <Text variant='small' color={theme.colors.text.tertiary}>
                      You receive {formatNaira(order.seller_amount)} on release • Buyer paid {formatNaira(order.total_amount)} into escrow
                      {order.delivery_address ? ` • Deliver to: ${order.delivery_address}` : ''}
                    </Text>
                    {order.mowa?.status === 'created' || order.mowa?.status === 'picked-up' || order.mowa?.status === 'delivered' ? (
                      <Text variant='small' color={theme.colors.state.success}>
                        MOWA delivery booked (gig #{order.mowa.gig_id}) — keep the packed package ready for the driver.
                      </Text>
                    ) : null}
                    {order.mowa?.status === 'pending' ? (
                      <Text variant='small' color={theme.colors.text.tertiary}>
                        Booking MOWA delivery…
                      </Text>
                    ) : null}
                    {order.mowa?.status === 'failed' ? (
                      <>
                        <Text variant='small' color={theme.colors.state.error}>
                          MOWA delivery booking failed{order.mowa.last_error ? `: ${order.mowa.last_error}` : ''}. It retries automatically — the order itself is safe and still ready.
                        </Text>
                        <Button title='Retry delivery booking' onPress={() => handleRetryMowaGig(order)} style={styles.orderButton} />
                      </>
                    ) : null}
                    {next ? <Button title={next.label} onPress={() => handleOrderAction(order)} style={styles.orderButton} /> : null}
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.card}>
            <Text variant='h3' style={styles.cardTitle}>
              Your items ({listings.length})
            </Text>
            {listings.map((listing) => (
              <View key={listing._id} style={styles.listingRow}>
                <View style={styles.flex1}>
                  <Text variant='body' style={styles.listingName} numberOfLines={1}>
                    {listing.name}
                  </Text>
                  <Text variant='small' color={theme.colors.text.tertiary}>
                    {listing.kind === 'service' ? 'Service • ' : ''}
                    {priceLabelForListing(listing)} • {labelForCategory(config, listing.category)}
                  </Text>
                </View>
                <Switch value={listing.available} onValueChange={() => handleToggleListing(listing)} trackColor={{ true: theme.colors.primary }} />
                <TouchableOpacity onPress={() => handleDeleteListing(listing)}>
                  <Text variant='small' color={theme.colors.state.error}>
                    Remove
                  </Text>
                </TouchableOpacity>
              </View>
            ))}

            <View style={styles.divider} />
            <Text variant='body' style={styles.addTitle}>
              Add an item
            </Text>
            <Text variant='small' color={theme.colors.text.secondary} style={styles.bodyText}>
              New listings are created in the listing form, where every item needs at least five photos so buyers can see it from every angle.
            </Text>
            <Button title='Add a product' onPress={() => router.push({ pathname: '/create-listing', params: { kind: 'product' } })} />
            <Button title='Add a service' onPress={() => router.push({ pathname: '/create-listing', params: { kind: 'service' } })} />
          </View>
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    backgroundColor: theme.colors.background.card,
  },
  cardTitle: {
    marginBottom: 2,
  },
  bodyText: {
    lineHeight: 21,
  },
  fieldLabel: {
    fontWeight: '600',
    marginBottom: -4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: theme.colors.background.secondary,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  industryBlock: {
    gap: 8,
  },
  industryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  industryLabel: {
    flex: 1,
    fontWeight: '700',
  },
  chipText: {
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
  statusText: {
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  orderRow: {
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  orderButton: {
    marginTop: 2,
  },
  listingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  listingName: {
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border.light,
  },
  addTitle: {
    fontWeight: '700',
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
