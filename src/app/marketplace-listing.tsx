import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ListingDetailScreen } from '../features/marketplace/screens/ListingDetailScreen';

export default function MarketplaceListingRoute() {
  return (
    <MarketplaceStackScreen title='Item details'>
      <ListingDetailScreen />
    </MarketplaceStackScreen>
  );
}
