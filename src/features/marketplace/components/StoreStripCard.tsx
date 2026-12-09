import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { labelForCategory } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceStore } from '../marketplace.types';

interface Props {
  store: MarketplaceStore;
  onPress: (store: MarketplaceStore) => void;
}

/**
 * Compact storefront card for the homepage "Stores near you" strip
 * (homepage spec, Dec 8, 2026): one row of tappable storefronts for
 * store-first shoppers, sitting above the product-led feed.
 */
export const StoreStripCard: React.FC<Props> = ({ store, onPress }) => {
  const config = useMarketplaceStore((s) => s.config);
  const area = [store.address?.city, store.address?.state].filter(Boolean).join(', ');
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(store)} activeOpacity={0.8}>
      {store.logo ? (
        <Image source={{ uri: store.logo }} style={styles.avatarImage} resizeMode='cover' />
      ) : (
        <View style={styles.avatar}>
          <Text variant='h3' color={theme.colors.primary}>
            {store.store_name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <Text variant='body' style={styles.name} numberOfLines={1}>
        {store.store_name}
      </Text>
      <Text variant='small' color={theme.colors.text.tertiary} numberOfLines={1}>
        {labelForCategory(config, store.category)}
      </Text>
      {area ? (
        <Text variant='small' color={theme.colors.text.tertiary} numberOfLines={1}>
          {area}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 148,
    backgroundColor: theme.colors.background.card,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 12,
    marginRight: 10,
    gap: 3,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${theme.colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 6,
  },
  name: {
    fontWeight: '600',
  },
});
