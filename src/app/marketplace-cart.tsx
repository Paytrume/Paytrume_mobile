import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { CartScreen } from '../features/marketplace/screens/CartScreen';

export default function MarketplaceCartRoute() {
  return (
    <MarketplaceStackScreen title='Cart'>
      <CartScreen />
    </MarketplaceStackScreen>
  );
}
