import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { raiseDisputeAPI } from '@/services/api';
import { theme } from '@/theme';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { deliveryPricingLabel } from '../delivery-pricing';
import { formatNaira } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceOrderStatus } from '../marketplace.types';

const TIMELINE: { status: MarketplaceOrderStatus; label: string }[] = [
  { status: 'payment-in-escrow', label: 'Payment confirmed in escrow' },
  { status: 'accepted', label: 'Store accepted your order' },
  { status: 'preparing', label: 'Store is preparing your order' },
  { status: 'ready-for-pickup', label: 'Ready for pickup' },
  { status: 'picked-up', label: 'Driver picked up — on the way' },
  { status: 'delivered', label: 'Delivered' },
  { status: 'complete', label: 'Confirmed — funds released to the store' },
];

const TIMELINE_ORDER: MarketplaceOrderStatus[] = ['awaiting-payment', 'payment-in-escrow', 'accepted', 'preparing', 'ready-for-pickup', 'picked-up', 'delivered', 'complete'];

export const OrderDetailScreen: React.FC = () => {
  const params = useLocalSearchParams<{ id: string }>();
  const { selectedOrder: order, isLoading, loadOrder, doVerifyOrderPayment, doConfirmOrder, doCancelOrder } = useMarketplaceStore();
  const [confirmationCode, setConfirmationCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [isDisputing, setIsDisputing] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentVerificationMessage, setPaymentVerificationMessage] = useState('');
  const [paymentVerificationError, setPaymentVerificationError] = useState('');

  const checkPayment = useCallback(
    async (orderId: string) => {
      setIsVerifyingPayment(true);
      setPaymentVerificationError('');
      try {
        const result = await doVerifyOrderPayment(orderId);
        // The returned backend status is the truth: an unpaid order can
        // return successfully while still awaiting payment.
        setPaymentVerificationMessage(
          result.message ||
            (result.order.status === 'awaiting-payment'
              ? 'Paystack has not confirmed a successful payment for this order yet.'
              : 'The backend has recorded this order.'),
        );
      } catch (error) {
        setPaymentVerificationMessage('');
        setPaymentVerificationError(error instanceof Error ? error.message : 'Payment could not be verified. Please try again.');
      } finally {
        setIsVerifyingPayment(false);
      }
    },
    [doVerifyOrderPayment],
  );

  useFocusEffect(
    useCallback(() => {
      if (!params.id) return;
      let cancelled = false;
      void loadOrder(params.id).then((loadedOrder) => {
        if (!cancelled && loadedOrder?.status === 'awaiting-payment') {
          void checkPayment(loadedOrder._id);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [params.id, loadOrder, checkPayment]),
  );

  const awaitingOrderId = order?._id === params.id && order.status === 'awaiting-payment' ? order._id : null;
  useEffect(() => {
    if (!awaitingOrderId) return;
    // Paystack opens outside the app. When the buyer comes back, ask the
    // backend to verify directly instead of waiting only for a webhook.
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void checkPayment(awaitingOrderId);
    });
    return () => subscription.remove();
  }, [awaitingOrderId, checkPayment]);

  if (isLoading && !order) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.centered}>
        <Text variant='body' color={theme.colors.text.secondary}>
          Order not found.
        </Text>
      </View>
    );
  }

  // Absent on orders placed before MOWA's 10% existed — never charged, shown as ₦0 (no line).
  const mowaServiceFee = order.mowa_service_fee ?? 0;
  const currentStep = TIMELINE_ORDER.indexOf(order.status);
  const canCancel = order.status === 'payment-in-escrow';
  const canConfirm = order.status === 'delivered';
  const canDispute = ['payment-in-escrow', 'accepted', 'preparing', 'ready-for-pickup', 'picked-up', 'delivered'].includes(order.status);

  const handlePayNow = async () => {
    if (!order.payment_link) return;
    const supported = await Linking.canOpenURL(order.payment_link);
    if (supported) {
      await Linking.openURL(order.payment_link);
    } else {
      Alert.alert('Error', 'Unable to open the payment page');
    }
  };

  const handleConfirm = async () => {
    if (!confirmationCode.trim()) {
      setCodeError('Enter the confirmation code from your payment email');
      return;
    }
    setCodeError('');
    setIsConfirming(true);
    try {
      await doConfirmOrder(order._id, confirmationCode.trim());
      Alert.alert('Order confirmed', 'The hold has been released to the store. Thank you for shopping with escrow protection.');
    } catch (error) {
      Alert.alert('Confirmation failed', error instanceof Error ? error.message : 'Please check the code and try again.');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancel = () => {
    Alert.alert('Cancel this order?', `The store has not accepted yet, so your refund covers the items${mowaServiceFee > 0 ? ', delivery and the MOWA delivery service fee' : ' and delivery'}, paid back from the escrow hold.${(order.paystack_fee_naira ?? 0) > 0 ? ' The Paystack processing fee is not refundable.' : ''}`, [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          try {
            await doCancelOrder(order._id);
          } catch (error) {
            Alert.alert('Cancel failed', error instanceof Error ? error.message : 'This order can no longer be cancelled.');
          }
        },
      },
    ]);
  };

  const handleDispute = async () => {
    if (!disputeReason.trim()) {
      Alert.alert('Tell us what went wrong', 'Write a short reason so the dispute can be reviewed.');
      return;
    }
    setIsDisputing(true);
    try {
      await raiseDisputeAPI({ product_id: order.escrow_product_id, reason: disputeReason.trim() });
      Alert.alert('Dispute opened', 'The escrow hold is frozen while the dispute is reviewed. No money will be released until it is resolved.');
      loadOrder(order._id);
    } catch (error) {
      Alert.alert('Dispute failed', error instanceof Error ? error.message : 'Something went wrong opening the dispute.');
    } finally {
      setIsDisputing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text variant='h3' style={styles.storeName}>
          {order.store_name ?? 'Shop order'}
        </Text>
        <OrderStatusBadge status={order.status} />
      </View>

      <View style={styles.card}>
        {order.items.map((item) => (
          <View key={item.listing_id} style={styles.itemRow}>
            <Text variant='body' style={styles.itemName}>
              {item.quantity} × {item.name}
            </Text>
            <Text variant='body'>{formatNaira(item.price * item.quantity)}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        {order.service_fee > 0 && (
          <View style={styles.itemRow}>
            <Text variant='small' color={theme.colors.text.secondary}>
              Service fee
            </Text>
            <Text variant='small'>{formatNaira(order.service_fee)}</Text>
          </View>
        )}
        {order.delivery_fee > 0 && (
          <View style={styles.itemRow}>
            <Text variant='small' color={theme.colors.text.secondary}>
              Delivery fee
              {` (${deliveryPricingLabel(order.delivery_fee_basis, order.delivery_distance_km)})`}
            </Text>
            <Text variant='small'>{formatNaira(order.delivery_fee)}</Text>
          </View>
        )}
        {mowaServiceFee > 0 && (
          <View style={styles.itemRow}>
            <Text variant='small' color={theme.colors.text.secondary}>
              MOWA delivery service fee (10%)
            </Text>
            <Text variant='small'>{formatNaira(mowaServiceFee)}</Text>
          </View>
        )}
        {(order.paystack_fee_naira ?? 0) > 0 && (
          <View style={styles.itemRow}>
            <Text variant='small' color={theme.colors.text.secondary}>
              Paystack processing fee
            </Text>
            <Text variant='small'>{formatNaira(order.paystack_fee_naira ?? 0)}</Text>
          </View>
        )}
        {order.mowa?.gig_id ? (
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.address}>
            Delivery by MOWA — gig #{order.mowa.gig_id}
            {order.mowa.status === 'picked-up' ? ' • Picked up, on its way' : order.mowa.status === 'delivered' ? ' • Delivered' : ' • Booked, waiting for the driver to collect from the store'}
          </Text>
        ) : null}
        <View style={styles.itemRow}>
          <Text variant='body' style={styles.totalLabel}>
            {order.status === 'awaiting-payment' ? 'Escrow hold (not paid yet)' : order.status === 'cancelled' || order.status === 'refunded' ? 'Escrow hold' : 'Paid into escrow'}
          </Text>
          <Text variant='body' color={theme.colors.primary} style={styles.totalValue}>
            {formatNaira(order.total_amount)}
          </Text>
        </View>
        {(order.paystack_fee_naira ?? 0) > 0 && (
          <View style={styles.itemRow}>
            <Text variant='small' color={theme.colors.text.secondary}>
              {order.status === 'awaiting-payment' ? 'Total to pay (escrow + processing fee)' : order.status === 'cancelled' || order.status === 'refunded' ? 'Total (escrow + processing fee)' : 'Total you paid (escrow + processing fee)'}
            </Text>
            <Text variant='small'>{formatNaira(order.total_amount + (order.paystack_fee_naira ?? 0))}</Text>
          </View>
        )}
        {order.delivery_address ? (
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.address}>
            Deliver to: {order.delivery_address}
          </Text>
        ) : null}
      </View>

      {order.status === 'awaiting-payment' && (
        <View style={styles.actionCard}>
          <Text variant='body' style={styles.actionTitle}>
            This order is not paid yet
          </Text>
          <Text variant='small' color={theme.colors.text.secondary} style={styles.actionBody}>
            The store will not start preparing until the backend confirms your payment in escrow.
          </Text>
          {order.delivery_fee_basis === 'mowa-haversine-fallback' ? (
            <Text variant='small' color={theme.colors.state.error} style={styles.actionBody}>
              This order was priced with a {deliveryPricingLabel(order.delivery_fee_basis, order.delivery_distance_km)}, not road distance, so its payment page is not opened here.
            </Text>
          ) : order.payment_link ? (
            <Button title='Pay into escrow' onPress={handlePayNow} />
          ) : null}
          <Button
            title={isVerifyingPayment ? 'Checking payment...' : "I've paid — check payment"}
            onPress={() => void checkPayment(order._id)}
            loading={isVerifyingPayment}
            disabled={isVerifyingPayment}
            variant='secondary'
          />
          {paymentVerificationMessage ? (
            <Text variant='small' color={theme.colors.text.secondary} style={styles.actionBody}>
              {paymentVerificationMessage}
            </Text>
          ) : null}
          {paymentVerificationError ? (
            <Text variant='small' color={theme.colors.state.error} style={styles.actionBody}>
              {paymentVerificationError}
            </Text>
          ) : null}
        </View>
      )}

      {order.status === 'admin-review' && (
        <View style={styles.card}>
          <Text variant='h3' style={styles.cardTitle}>Under review</Text>
          <Text variant='small' color={theme.colors.text.secondary}>
            This order is being reviewed by Paytrume. No automatic refund or payment release has happened — we will update this order once the review is done.
          </Text>
        </View>
      )}

      {order.status !== 'cancelled' && order.status !== 'refunded' && order.status !== 'admin-review' && (
        <View style={styles.card}>
          <Text variant='h3' style={styles.cardTitle}>
            Order progress
          </Text>
          {TIMELINE.map((step) => {
            const done = TIMELINE_ORDER.indexOf(step.status) <= currentStep && currentStep > 0;
            return (
              <View key={step.status} style={styles.stepRow}>
                <View style={[styles.stepDot, done && styles.stepDotDone]}>{done ? <Check size={12} color='#fff' /> : null}</View>
                <Text variant='body' color={done ? theme.colors.text.primary : theme.colors.text.tertiary}>
                  {step.label}
                </Text>
              </View>
            );
          })}
          {order.status === 'delivered' && order.auto_release_at ? (
            <Text variant='small' color={theme.colors.text.tertiary} style={styles.autoReleaseNote}>
              If you do not confirm or dispute, the hold releases to the store automatically on {new Date(order.auto_release_at).toLocaleString()}.
            </Text>
          ) : null}
        </View>
      )}

      {canConfirm && (
        <View style={styles.actionCard}>
          <Text variant='body' style={styles.actionTitle}>
            Received your order?
          </Text>
          <Text variant='small' color={theme.colors.text.secondary} style={styles.actionBody}>
            Inspect the goods first. Enter the confirmation code from your payment email to release the hold to the store — only confirm if everything is as ordered.
          </Text>
          <Input label='Confirmation code' value={confirmationCode} onChangeText={setConfirmationCode} placeholder='Code from your email' error={codeError} touched={!!codeError} autoCapitalize='none' autoCorrect={false} />
          <Button title={isConfirming ? 'Releasing...' : 'Confirm & release payment'} onPress={handleConfirm} loading={isConfirming} disabled={isConfirming} style={styles.actionButton} />
        </View>
      )}

      {canDispute && (
        <View style={styles.actionCard}>
          <Text variant='body' style={styles.actionTitle}>
            Something wrong?
          </Text>
          <Text variant='small' color={theme.colors.text.secondary} style={styles.actionBody}>
            Open a dispute and the escrow hold freezes — the store is not paid while the dispute is reviewed.
          </Text>
          <Input label='What went wrong?' value={disputeReason} onChangeText={setDisputeReason} placeholder='e.g. Wrong item delivered' />
          <Button title={isDisputing ? 'Opening...' : 'Open dispute'} onPress={handleDispute} loading={isDisputing} disabled={isDisputing} style={styles.actionButton} />
        </View>
      )}

      {/* Not "full refund": the Paystack processing fee, when charged, is not refundable. */}
      {canCancel && <Button title='Cancel order (escrow refund)' onPress={handleCancel} variant='secondary' />}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  storeName: {
    flex: 1,
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 16,
    gap: 10,
    backgroundColor: theme.colors.background.card,
  },
  cardTitle: {
    marginBottom: 4,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemName: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border.light,
  },
  totalLabel: {
    fontWeight: '700',
  },
  totalValue: {
    fontWeight: '700',
  },
  address: {
    marginTop: 2,
  },
  actionCard: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 16,
    gap: 10,
    backgroundColor: `${theme.colors.primary}10`,
  },
  actionTitle: {
    fontWeight: '700',
  },
  actionBody: {
    lineHeight: 19,
  },
  actionButton: {
    marginTop: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.border.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: theme.colors.state.success,
    borderColor: theme.colors.state.success,
  },
  autoReleaseNote: {
    lineHeight: 18,
    marginTop: 4,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
});
