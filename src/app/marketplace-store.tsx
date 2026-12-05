import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { StoreScreen } from '../features/marketplace/screens/StoreScreen';

export default function MarketplaceStoreRoute() {
  return (
    <MarketplaceStackScreen title='Store'>
      <StoreScreen />
    </MarketplaceStackScreen>
  );
}
