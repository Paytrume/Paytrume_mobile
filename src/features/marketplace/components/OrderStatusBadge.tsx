import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import type { MarketplaceOrderStatus } from '../marketplace.types';

const LABELS: Record<MarketplaceOrderStatus, string> = {
  'awaiting-payment': 'Awaiting payment',
  'payment-in-escrow': 'Paid — in escrow',
  accepted: 'Accepted',
  preparing: 'Preparing',
  'ready-for-pickup': 'Ready for pickup',
  'picked-up': 'On the way',
  delivered: 'Delivered',
  complete: 'Completed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  disputed: 'Disputed',
  'admin-review': 'Under review',
};

const COLORS: Record<MarketplaceOrderStatus, string> = {
  'awaiting-payment': theme.colors.state.warning,
  'payment-in-escrow': theme.colors.state.info,
  accepted: theme.colors.state.info,
  preparing: theme.colors.state.info,
  'ready-for-pickup': theme.colors.primary,
  'picked-up': theme.colors.primary,
  delivered: theme.colors.state.success,
  complete: theme.colors.state.success,
  cancelled: theme.colors.state.error,
  refunded: theme.colors.state.error,
  disputed: theme.colors.state.error,
  'admin-review': theme.colors.state.warning,
};

export const orderStatusLabel = (status: MarketplaceOrderStatus): string => LABELS[status] ?? status;

export const OrderStatusBadge: React.FC<{ status: MarketplaceOrderStatus }> = ({ status }) => {
  const color = COLORS[status] ?? theme.colors.text.tertiary;
  return (
    <View style={[styles.badge, { backgroundColor: `${color}18`, borderColor: color }]}>
      <Text variant='small' color={color} style={styles.label}>
        {orderStatusLabel(status)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: '600',
  },
});
