import { useLocalSearchParams, useRouter } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { fetchListing } from '../marketplace.api';
import { useCartStore } from '../cart.store';
import { formatNaira, labelForCategory, priceLabelForListing } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceListing } from '../marketplace.types';
import { ServiceBookingCta } from '@/features/services-community/components/ServiceBookingCta';

export const ListingDetailScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const config = useMarketplaceStore((s) => s.config);
  const addItem = useCartStore((s) => s.addItem);
  const replaceWithItem = useCartStore((s) => s.replaceWithItem);
  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!params.id) return;
      try {
        const data = await fetchListing(params.id);
        if (active) setListing(data);
      } catch {
        if (active) setListing(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleAddToCart = () => {
    if (!listing) return;
    const result = addItem(listing, quantity);
    if (result === 'different-store') {
      Alert.alert('Start a new cart?', 'Your cart has items from another store. A marketplace order is fulfilled by one store, so adding this item will clear the current cart.', [
        { text: 'Keep my cart', style: 'cancel' },
        {
          text: 'Start new cart',
          onPress: () => {
            replaceWithItem(listing, quantity);
            router.push('/marketplace-cart');
          },
        },
      ]);
      return;
    }
    router.push('/marketplace-cart');
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.centered}>
        <Text variant='body' color={theme.colors.text.secondary}>
          This item is no longer available.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {listing.image ? (
          <Image source={{ uri: listing.image }} style={styles.image} resizeMode='cover' />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text variant='small' color={theme.colors.text.tertiary}>
              No photo
            </Text>
          </View>
        )}
        <Text variant='h2' style={styles.name}>
          {listing.name}
        </Text>
        <Text variant='body' color={theme.colors.primary} style={styles.price}>
          {priceLabelForListing(listing)}
          {listing.kind === 'service' && listing.price_model === 'fixed' ? ' per job' : ''}
        </Text>
        {listing.store_name ? (
          <TouchableOpacity onPress={() => router.push({ pathname: '/marketplace-store', params: { id: listing.store_id } })}>
            <Text variant='body' color={theme.colors.text.link} style={styles.storeLink}>
              {listing.store_name}
            </Text>
          </TouchableOpacity>
        ) : null}
        <Text variant='small' color={theme.colors.text.tertiary}>
          {labelForCategory(config, listing.category)}
          {listing.prep_time_minutes ? ` • Ready in about ${listing.prep_time_minutes} min` : ''}
        </Text>
        {listing.description ? (
          <Text variant='body' color={theme.colors.text.secondary} style={styles.description}>
            {listing.description}
          </Text>
        ) : null}
        {listing.kind === 'service' && listing.availability_note ? (
          <Text variant='body' color={theme.colors.text.secondary} style={styles.description}>
            Availability: {listing.availability_note}
          </Text>
        ) : null}
        <View style={styles.escrowNote}>
          <Text variant='small' color={theme.colors.text.secondary}>
            {listing.kind === 'service'
              ? 'Service booking with Paytrume escrow opens with the services launch: you will pay into escrow first, and the provider is only paid after you confirm the work is done.'
              : 'You pay into Paytrume escrow, not to the store. The store only gets paid after you confirm you received this item and are satisfied.'}
          </Text>
        </View>
      </ScrollView>

      {listing.kind === 'service' ? (
        <View style={styles.footer}>
          <ServiceBookingCta listingId={listing._id} priceModel={listing.price_model} style={styles.addButton} />
        </View>
      ) : (
      <View style={styles.footer}>
        <View style={styles.qtyRow}>
          <TouchableOpacity style={styles.qtyButton} onPress={() => setQuantity(Math.max(1, quantity - 1))}>
            <Minus size={18} color={theme.colors.text.primary} />
          </TouchableOpacity>
          <Text variant='body' style={styles.qtyValue}>
            {quantity}
          </Text>
          <TouchableOpacity style={styles.qtyButton} onPress={() => setQuantity(quantity + 1)}>
            <Plus size={18} color={theme.colors.text.primary} />
          </TouchableOpacity>
        </View>
        <Button title={listing.available ? `Add to cart — ${formatNaira(listing.price * quantity)}` : 'Unavailable'} onPress={handleAddToCart} disabled={!listing.available} style={styles.addButton} />
      </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  content: {
    padding: 20,
    paddingBottom: 120,
    gap: 8,
  },
  image: {
    width: '100%',
    height: 240,
    borderRadius: 12,
    marginBottom: 8,
  },
  imagePlaceholder: {
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 4,
  },
  price: {
    fontWeight: '700',
  },
  storeLink: {
    fontWeight: '600',
  },
  description: {
    lineHeight: 22,
    marginTop: 8,
  },
  escrowNote: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    backgroundColor: `${theme.colors.primary}10`,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.background.primary,
    padding: 16,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    fontWeight: '700',
    minWidth: 20,
    textAlign: 'center',
  },
  addButton: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
});
