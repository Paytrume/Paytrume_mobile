import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { MyOrdersScreen } from '../features/marketplace/screens/MyOrdersScreen';

export default function MarketplaceOrdersRoute() {
  return (
    <MarketplaceStackScreen title='My orders'>
      <MyOrdersScreen />
    </MarketplaceStackScreen>
  );
}
