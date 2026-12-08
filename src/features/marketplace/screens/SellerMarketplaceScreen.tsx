import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { createListing, createStore, deleteListing, fetchMyListings, fetchMyStore, updateListing } from '../marketplace.api';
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
 * Two-step category picker driven by the server catalogue tree
 * (config.category_tree): pick an industry, then one of its
 * launch-enabled types. Disabled branches never appear — the server
 * only sends them as catalogue information, and it rejects them on
 * write as well.
 */
const CategoryPicker: React.FC<{
  config: MarketplaceConfig;
  value: MarketplaceCategoryId;
  onChange: (id: MarketplaceCategoryId) => void;
}> = ({ config, value, onChange }) => {
  const industries = selectableIndustries(config);
  const [industryId, setIndustryId] = useState<string | undefined>(
    () => industries.find((i) => i.types.some((t) => t.id === value))?.id ?? industries[0]?.id,
  );
  const activeIndustry = industries.find((i) => i.id === industryId) ?? industries[0];
  if (!activeIndustry) return null;
  return (
    <>
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
        Industry
      </Text>
      <View style={styles.chipsRow}>
        {industries.map((industry) => (
          <TouchableOpacity
            key={industry.id}
            style={[styles.chip, activeIndustry.id === industry.id && styles.chipActive]}
            onPress={() => {
              setIndustryId(industry.id);
              if (!industry.types.some((t) => t.id === value)) onChange(industry.types[0].id);
            }}
          >
            <Text variant='small' color={activeIndustry.id === industry.id ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
              {industry.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
        Category type
      </Text>
      <View style={styles.chipsRow}>
        {activeIndustry.types.map((type) => (
          <TouchableOpacity key={type.id} style={[styles.chip, value === type.id && styles.chipActive]} onPress={() => onChange(type.id)}>
            <Text variant='small' color={value === type.id ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
              {type.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
};

export const SellerMarketplaceScreen: React.FC = () => {
  const { config, sellerOrders, loadConfig, loadSellerOrders, doSellerAction, doRetryMowaGig } = useMarketplaceStore();
  const [store, setStore] = useState<MarketplaceStore | null>(null);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notConfigured, setNotConfigured] = useState(false);

  // Create-store form
  const [storeName, setStoreName] = useState('');
  const [storeCategory, setStoreCategory] = useState<MarketplaceCategoryId>('food');
  const [storeDescription, setStoreDescription] = useState('');
  const [storeStreet, setStoreStreet] = useState('');
  const [storeLat, setStoreLat] = useState('');
  const [storeLng, setStoreLng] = useState('');
  const [storeCac, setStoreCac] = useState('');
  const [isCreatingStore, setIsCreatingStore] = useState(false);

  // Create-listing form
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState<MarketplaceCategoryId>('food');
  const [itemPrep, setItemPrep] = useState('');
  const [itemImage, setItemImage] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [isCreatingListing, setIsCreatingListing] = useState(false);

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
    setIsCreatingStore(true);
    try {
      const latitude = Number(storeLat);
      const longitude = Number(storeLng);
      const hasCoords = storeLat.trim() !== '' && storeLng.trim() !== '' && Number.isFinite(latitude) && Number.isFinite(longitude);
      const created = await createStore({
        store_name: storeName.trim(),
        description: storeDescription.trim() || undefined,
        category: storeCategory,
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

  const handleCreateListing = async () => {
    if (!store) return;
    const price = Number(itemPrice.replace(/[^0-9.]/g, ''));
    if (!itemName.trim() || !price || price <= 0) {
      Alert.alert('Item details needed', 'Give the item a name and a price in naira.');
      return;
    }
    setIsCreatingListing(true);
    try {
      const created = await createListing({
        store_id: store._id,
        name: itemName.trim(),
        description: itemDescription.trim() || undefined,
        price,
        image: itemImage.trim() || undefined,
        category: itemCategory,
        prep_time_minutes: itemPrep ? Number(itemPrep) : undefined,
      });
      setListings((prev) => [created, ...prev]);
      setItemName('');
      setItemPrice('');
      setItemPrep('');
      setItemImage('');
      setItemDescription('');
    } catch (error) {
      Alert.alert('Could not add item', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsCreatingListing(false);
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
          Marketplace coming soon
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
          <CategoryPicker config={config} value={storeCategory} onChange={setStoreCategory} />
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
            <Input label='Item name' value={itemName} onChangeText={setItemName} placeholder='e.g. Jollof rice with chicken' />
            <Input label='Price (₦)' value={itemPrice} onChangeText={setItemPrice} placeholder='e.g. 4500' keyboardType='numeric' />
            <CategoryPicker config={config} value={itemCategory} onChange={setItemCategory} />
            <Input label='Preparation time (minutes)' value={itemPrep} onChangeText={setItemPrep} placeholder='e.g. 30' keyboardType='numeric' />
            <Input label='Photo URL' value={itemImage} onChangeText={setItemImage} placeholder='https://...' autoCapitalize='none' />
            <Input label='Description' value={itemDescription} onChangeText={setItemDescription} placeholder='What is in it, portion size, etc.' />
            <Button title={isCreatingListing ? 'Adding...' : 'Add item'} onPress={handleCreateListing} loading={isCreatingListing} disabled={isCreatingListing} />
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
