import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { OrderDetailScreen } from '../features/marketplace/screens/OrderDetailScreen';

export default function MarketplaceOrderRoute() {
  return (
    <MarketplaceStackScreen title='Order details'>
      <OrderDetailScreen />
    </MarketplaceStackScreen>
  );
}
