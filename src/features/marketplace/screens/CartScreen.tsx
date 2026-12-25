import { useRouter } from 'expo-router';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { useCartStore } from '../cart.store';
import { checkoutDisplayTotals, deliveryPricingChanged, deliveryPricingLabel, deliveryPricingNote } from '../delivery-pricing';
import { quoteDeliveryFee } from '../marketplace.api';
import { formatNaira } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { DeliveryFeeQuote } from '../marketplace.types';

export const CartScreen: React.FC = () => {
  const router = useRouter();
  const { items, storeId, storeName, setQuantity, removeItem, clear, goodsTotal } = useCartStore();
  const { config, loadConfig, placeOrder, isLoading } = useMarketplaceStore();
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [addressError, setAddressError] = useState('');
  // Optional delivery coordinates: with them (and store coordinates on
  // the server) the delivery fee is priced by road distance;
  // without them the server's flat fee applies. The server is the
  // source of truth either way — the quote below is its own computation.
  const [deliveryLat, setDeliveryLat] = useState('');
  const [deliveryLng, setDeliveryLng] = useState('');
  const [quote, setQuote] = useState<DeliveryFeeQuote | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const parsedCoords = (() => {
    const latitude = Number(deliveryLat);
    const longitude = Number(deliveryLng);
    return deliveryLat.trim() && deliveryLng.trim() && Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
  })();

  useEffect(() => {
    if (!storeId || items.length === 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await quoteDeliveryFee({
          store_id: storeId,
          delivery_latitude: parsedCoords?.latitude,
          delivery_longitude: parsedCoords?.longitude,
          goods_total: goodsTotal(),
        });
        if (!cancelled) setQuote(result);
      } catch {
        if (!cancelled) setQuote(null);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, items, deliveryLat, deliveryLng]);

  const goods = goodsTotal();
  const serviceFee = items.length > 0 ? config.service_fee_naira : 0;
  // Delivery, MOWA's 10% delivery service fee on top of it (inside the
  // escrow hold; the driver keeps 100% of the delivery fee), and the
  // buyer-carried Paystack fee on top of the hold. The server's quote
  // values win; local estimates only fill the gap before a quote lands.
  // See checkoutDisplayTotals for the exact rules.
  const { deliveryFee, mowaServiceFee, escrowTotal, paystackFee, total } = checkoutDisplayTotals({
    config,
    goods,
    serviceFee,
    quote,
    hasItems: items.length > 0,
  });

  const handleCheckout = async () => {
    if (!deliveryAddress.trim()) {
      setAddressError('Enter the delivery address');
      return;
    }
    setAddressError('');
    if (!storeId) {
      Alert.alert('Checkout unavailable', 'This cart is not linked to a store. Please add the items again.');
      return;
    }
    setIsCheckingOut(true);
    try {
      // Re-quote immediately before checkout: the amount the buyer just
      // reviewed must still be the backend's amount. When coordinates
      // were supplied, only road distance may proceed — a straight-line
      // or flat fallback is surfaced and stopped here, never silently
      // charged as though it were the road route.
      let freshQuote: DeliveryFeeQuote;
      try {
        freshQuote = await quoteDeliveryFee({
          store_id: storeId,
          delivery_latitude: parsedCoords?.latitude,
          delivery_longitude: parsedCoords?.longitude,
          goods_total: goods,
        });
      } catch (error) {
        Alert.alert('Delivery pricing not confirmed', getApiErrorMessage(error, 'The server could not confirm the delivery fee, so checkout has not proceeded. Please try again shortly.'));
        return;
      }
      setQuote(freshQuote);
      if (parsedCoords && freshQuote.delivery_fee_basis !== 'mowa-road-distance') {
        Alert.alert(
          'Road pricing unavailable',
          `The server quoted ${deliveryPricingLabel(freshQuote.delivery_fee_basis, freshQuote.distance_km)}, not road distance. Checkout has not proceeded with these coordinates. Please try again shortly.`,
        );
        return;
      }
      const pricingChanged = deliveryPricingChanged(freshQuote, quote, { deliveryFee, mowaServiceFee, paystackFee });
      if (pricingChanged) {
        Alert.alert('Delivery pricing updated', 'The server delivery pricing changed just now. Please review the updated total before checking out.');
        return;
      }

      const order = await placeOrder({
        items: items.map((i) => ({ listing_id: i.listing._id, quantity: i.quantity })),
        delivery_address: deliveryAddress.trim(),
        delivery_latitude: parsedCoords?.latitude,
        delivery_longitude: parsedCoords?.longitude,
      });
      clear();
      if (parsedCoords && order.delivery_fee_basis !== 'mowa-road-distance') {
        // The router can still drop out between quote and order creation.
        // The unpaid order exists, but its payment page is not opened.
        Alert.alert(
          'Payment not opened',
          `Road pricing changed while the order was being created: the server recorded ${deliveryPricingLabel(order.delivery_fee_basis, order.delivery_distance_km)}. This order has not been paid.`,
          [{ text: 'View order', onPress: () => router.replace({ pathname: '/marketplace-order', params: { id: order._id } }) }],
        );
        return;
      }
      if (order.payment_link) {
        const amountToPay = order.total_amount + (order.paystack_fee_naira ?? 0);
        Alert.alert('Pay into escrow', `Pay ${formatNaira(amountToPay)}${order.paystack_fee_naira ? ` — ${formatNaira(order.total_amount)} goes into the Paytrume escrow hold and ${formatNaira(order.paystack_fee_naira)} is the Paystack processing fee` : ''}. The store is only notified after your payment is confirmed, and is only paid after you confirm delivery.`, [
          {
            text: 'Pay now',
            onPress: async () => {
              const supported = await Linking.canOpenURL(order.payment_link!);
              if (supported) {
                await Linking.openURL(order.payment_link!);
              } else {
                Alert.alert('Error', 'Unable to open the payment page');
              }
              router.replace({ pathname: '/marketplace-order', params: { id: order._id } });
            },
          },
          {
            text: 'Pay later',
            onPress: () => router.replace({ pathname: '/marketplace-order', params: { id: order._id } }),
          },
        ]);
      } else {
        router.replace({ pathname: '/marketplace-order', params: { id: order._id } });
      }
    } catch (error) {
      Alert.alert('Checkout failed', error instanceof Error ? error.message : 'Something went wrong while creating your order.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.centered}>
        <Text variant='h3'>Your cart is empty</Text>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
          Browse the marketplace and add items from a store.
        </Text>
        <Button title='Browse the Shop' onPress={() => router.push('/(tabs)/marketplace')} style={styles.browseButton} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {storeName ? (
          <Text variant='h3' style={styles.storeName}>
            {storeName}
          </Text>
        ) : null}

        {items.map(({ listing, quantity }) => (
          <View key={listing._id} style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <Text variant='body' style={styles.itemName} numberOfLines={1}>
                {listing.name}
              </Text>
              <Text variant='small' color={theme.colors.text.tertiary}>
                {formatNaira(listing.price)} each
              </Text>
            </View>
            <View style={styles.qtyRow}>
              <TouchableOpacity style={styles.qtyButton} onPress={() => setQuantity(listing._id, quantity - 1)}>
                <Minus size={16} color={theme.colors.text.primary} />
              </TouchableOpacity>
              <Text variant='body' style={styles.qtyValue}>
                {quantity}
              </Text>
              <TouchableOpacity style={styles.qtyButton} onPress={() => setQuantity(listing._id, quantity + 1)}>
                <Plus size={16} color={theme.colors.text.primary} />
              </TouchableOpacity>
            </View>
            <Text variant='body' style={styles.itemTotal}>
              {formatNaira(listing.price * quantity)}
            </Text>
            <TouchableOpacity onPress={() => removeItem(listing._id)} style={styles.removeButton}>
              <Trash2 size={18} color={theme.colors.state.error} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.addressBlock}>
          <Input
            label='Delivery address'
            value={deliveryAddress}
            onChangeText={(text) => {
              setDeliveryAddress(text);
              setAddressError('');
            }}
            placeholder={`Street, area, ${config.city}`}
            error={addressError}
            touched={!!addressError}
          />
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.coordsNote}>
            Optional: add your delivery location coordinates to price delivery by road distance. Without them, a flat delivery fee applies.
          </Text>
          <View style={styles.coordsRow}>
            <View style={styles.coordsField}>
              <Input label='Latitude' value={deliveryLat} onChangeText={setDeliveryLat} placeholder='e.g. 6.5244' keyboardType='numeric' />
            </View>
            <View style={styles.coordsField}>
              <Input label='Longitude' value={deliveryLng} onChangeText={setDeliveryLng} placeholder='e.g. 3.3792' keyboardType='numeric' />
            </View>
          </View>
        </View>

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text variant='body' color={theme.colors.text.secondary}>
              Items
            </Text>
            <Text variant='body'>{formatNaira(goods)}</Text>
          </View>
          {serviceFee > 0 && (
            <View style={styles.totalRow}>
              <Text variant='body' color={theme.colors.text.secondary}>
                Service fee
              </Text>
              <Text variant='body'>{formatNaira(serviceFee)}</Text>
            </View>
          )}
          {deliveryFee > 0 && (
            <View style={styles.totalRow}>
              <Text variant='body' color={theme.colors.text.secondary}>
                Delivery fee (you pay)
              </Text>
              <Text variant='body'>{formatNaira(deliveryFee)}</Text>
            </View>
          )}
          {mowaServiceFee > 0 && (
            <View style={styles.totalRow}>
              <Text variant='body' color={theme.colors.text.secondary}>
                MOWA delivery service fee (10%)
              </Text>
              <Text variant='body'>{formatNaira(mowaServiceFee)}</Text>
            </View>
          )}
          {paystackFee > 0 && (
            <View style={styles.totalRow}>
              <Text variant='body' color={theme.colors.text.secondary}>
                Paystack processing fee
              </Text>
              <Text variant='body'>{formatNaira(paystackFee)}</Text>
            </View>
          )}
          {items.length > 0 && (
            <Text variant='small' color={theme.colors.text.tertiary}>
              {deliveryPricingNote(quote)}
            </Text>
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text variant='body' style={styles.totalLabel}>
              Total to pay
            </Text>
            <Text variant='body' color={theme.colors.primary} style={styles.totalValue}>
              {formatNaira(total)}
            </Text>
          </View>
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.feeNote}>
            {formatNaira(escrowTotal)} of this goes into the escrow hold{paystackFee > 0 ? `; the ${formatNaira(paystackFee)} Paystack processing fee is charged on top and does not enter the hold` : ''}. No hidden charges after this. The store pays a {config.commission_percent}% commission out of its own release — it does not change what you pay. If this order is cancelled before pickup, your refund covers the items{mowaServiceFee > 0 ? ', delivery and the MOWA delivery service fee' : ' and delivery'}{paystackFee > 0 ? ' — the Paystack processing fee is not refundable' : ''}.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title={isLoading || isCheckingOut ? 'Confirming checkout...' : `Pay ${formatNaira(total)}`} onPress={handleCheckout} loading={isLoading || isCheckingOut} disabled={isLoading || isCheckingOut} />
      </View>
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
    gap: 14,
  },
  storeName: {
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 12,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontWeight: '600',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    fontWeight: '700',
    minWidth: 18,
    textAlign: 'center',
  },
  itemTotal: {
    fontWeight: '700',
    minWidth: 76,
    textAlign: 'right',
  },
  removeButton: {
    padding: 4,
  },
  addressBlock: {
    marginTop: 6,
    gap: 8,
  },
  coordsNote: {
    lineHeight: 17,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  coordsField: {
    flex: 1,
  },
  totals: {
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 16,
    gap: 10,
    backgroundColor: theme.colors.background.secondary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border.medium,
  },
  totalLabel: {
    fontWeight: '700',
  },
  totalValue: {
    fontWeight: '700',
  },
  feeNote: {
    lineHeight: 18,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.background.primary,
    padding: 16,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  centeredBody: {
    textAlign: 'center',
    lineHeight: 22,
  },
  browseButton: {
    marginTop: 8,
    minWidth: 200,
  },
});
