import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { SellerMarketplaceScreen } from '../features/marketplace/screens/SellerMarketplaceScreen';

export default function MarketplaceSellerRoute() {
  return (
    <MarketplaceStackScreen title='Sell on Paytrume'>
      <SellerMarketplaceScreen />
    </MarketplaceStackScreen>
  );
}
