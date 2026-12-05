import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { formatNaira } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceOrder } from '../marketplace.types';

export const MyOrdersScreen: React.FC = () => {
  const router = useRouter();
  const { myOrders, isLoading, error, notConfigured, loadMyOrders } = useMarketplaceStore();

  useFocusEffect(
    useCallback(() => {
      loadMyOrders();
    }, [loadMyOrders]),
  );

  const renderItem = ({ item }: { item: MarketplaceOrder }) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push({ pathname: '/marketplace-order', params: { id: item._id } })} activeOpacity={0.8}>
      <View style={styles.cardHeader}>
        <Text variant='body' style={styles.storeName} numberOfLines={1}>
          {item.store_name ?? 'Marketplace order'}
        </Text>
        <OrderStatusBadge status={item.status} />
      </View>
      <Text variant='small' color={theme.colors.text.tertiary} numberOfLines={1}>
        {item.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
      </Text>
      <View style={styles.cardFooter}>
        <Text variant='small' color={theme.colors.text.tertiary}>
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
        </Text>
        <Text variant='body' color={theme.colors.primary} style={styles.total}>
          {formatNaira(item.total_amount)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (isLoading && myOrders.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={myOrders}
      keyExtractor={(item) => item._id}
      renderItem={renderItem}
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadMyOrders} tintColor={theme.colors.primary} />}
      ListEmptyComponent={
        <View style={styles.centered}>
          <Text variant='h3'>No orders yet</Text>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
            {notConfigured ? 'The marketplace is being set up for the Lagos pilot.' : error ?? 'When you order from a marketplace store, your orders and their escrow status will show here.'}
          </Text>
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 6,
    backgroundColor: theme.colors.background.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  storeName: {
    fontWeight: '600',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  total: {
    fontWeight: '700',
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
});
