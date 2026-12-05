import { useRouter } from 'expo-router';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { useCartStore } from '../cart.store';
import { formatNaira } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';

export const CartScreen: React.FC = () => {
  const router = useRouter();
  const { items, storeName, setQuantity, removeItem, clear, goodsTotal } = useCartStore();
  const { config, loadConfig, placeOrder, isLoading } = useMarketplaceStore();
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [addressError, setAddressError] = useState('');

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const goods = goodsTotal();
  const serviceFee = items.length > 0 ? config.service_fee_naira : 0;
  const deliveryFee = items.length > 0 ? config.delivery_fee_naira : 0;
  const total = goods + serviceFee + deliveryFee;

  const handleCheckout = async () => {
    if (!deliveryAddress.trim()) {
      setAddressError('Enter the delivery address');
      return;
    }
    setAddressError('');
    try {
      const order = await placeOrder({
        items: items.map((i) => ({ listing_id: i.listing._id, quantity: i.quantity })),
        delivery_address: deliveryAddress.trim(),
      });
      clear();
      if (order.payment_link) {
        Alert.alert('Pay into escrow', `Pay ${formatNaira(order.total_amount)} into the Paytrume escrow hold. The store is only notified after your payment is confirmed, and is only paid after you confirm delivery.`, [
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
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.centered}>
        <Text variant='h3'>Your cart is empty</Text>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
          Browse the marketplace and add items from a store.
        </Text>
        <Button title='Browse marketplace' onPress={() => router.push('/(tabs)/marketplace')} style={styles.browseButton} />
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
                Delivery fee
              </Text>
              <Text variant='body'>{formatNaira(deliveryFee)}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text variant='body' style={styles.totalLabel}>
              Total to escrow
            </Text>
            <Text variant='body' color={theme.colors.primary} style={styles.totalValue}>
              {formatNaira(total)}
            </Text>
          </View>
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.feeNote}>
            No hidden charges after this. The store pays a {config.commission_percent}% commission out of its own release — it does not change what you pay.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title={isLoading ? 'Creating order...' : `Pay ${formatNaira(total)} into escrow`} onPress={handleCheckout} loading={isLoading} disabled={isLoading} />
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
