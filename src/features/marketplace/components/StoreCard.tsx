import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { labelForCategory } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import type { MarketplaceStore } from '../marketplace.types';

interface Props {
  store: MarketplaceStore;
  onPress: (store: MarketplaceStore) => void;
}

export const StoreCard: React.FC<Props> = ({ store, onPress }) => {
  const config = useMarketplaceStore((s) => s.config);
  const area = [store.address?.streetAddress, store.address?.city].filter(Boolean).join(', ');
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(store)} activeOpacity={0.8}>
      <View style={styles.avatar}>
        <Text variant='h3' color={theme.colors.primary}>
          {store.store_name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant='body' style={styles.name} numberOfLines={1}>
          {store.store_name}
        </Text>
        <Text variant='small' color={theme.colors.text.tertiary} numberOfLines={1}>
          {labelForCategory(config, store.category)}
          {area ? ` • ${area}` : ''}
        </Text>
      </View>
      <ChevronRight size={20} color={theme.colors.text.tertiary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.background.card,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${theme.colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontWeight: '600',
  },
});
