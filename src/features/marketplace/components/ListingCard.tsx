import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { priceLabelForListing } from '../marketplace.config';
import type { MarketplaceListing } from '../marketplace.types';

interface Props {
  listing: MarketplaceListing;
  onPress: (listing: MarketplaceListing) => void;
  /**
   * Product → store drill-in (homepage spec, Dec 8, 2026): when given,
   * tapping the store name on the card opens that store instead of the
   * listing. Omit on screens where the store is already the context.
   */
  onStorePress?: (listing: MarketplaceListing) => void;
}

export const ListingCard: React.FC<Props> = ({ listing, onPress, onStorePress }) => {
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(listing)} activeOpacity={0.8}>
      {listing.image ? (
        <Image source={{ uri: listing.image }} style={styles.image} resizeMode='cover' />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text variant='small' color={theme.colors.text.tertiary}>
            No photo
          </Text>
        </View>
      )}
      <View style={styles.body}>
        {listing.kind === 'service' && (
          <View style={styles.kindBadge}>
            <Text variant='small' color='#fff' style={styles.kindBadgeText}>
              Service
            </Text>
          </View>
        )}
        <Text variant='body' style={styles.name} numberOfLines={1}>
          {listing.name}
        </Text>
        {listing.store_name ? (
          onStorePress ? (
            <TouchableOpacity onPress={() => onStorePress(listing)} hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }} activeOpacity={0.7}>
              <Text variant='small' color={theme.colors.text.link} numberOfLines={1}>
                {listing.store_name}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text variant='small' color={theme.colors.text.tertiary} numberOfLines={1}>
              {listing.store_name}
            </Text>
          )
        ) : null}
        <View style={styles.footer}>
          <Text variant='body' color={theme.colors.primary} style={styles.price}>
            {priceLabelForListing(listing)}
          </Text>
          {!listing.available ? (
            <Text variant='small' color={theme.colors.state.error}>
              Unavailable
            </Text>
          ) : listing.prep_time_minutes ? (
            <Text variant='small' color={theme.colors.text.tertiary}>
              {listing.prep_time_minutes} min
            </Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: theme.colors.background.card,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 12,
    overflow: 'hidden',
    margin: 6,
  },
  image: {
    width: '100%',
    height: 110,
  },
  imagePlaceholder: {
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 12,
    gap: 4,
  },
  name: {
    fontWeight: '600',
  },
  kindBadge: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  kindBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  price: {
    fontWeight: '700',
  },
});
