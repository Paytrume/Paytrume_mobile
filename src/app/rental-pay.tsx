import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalPaymentScreen } from '../features/rentals/screens/RentalPaymentScreen';

export default function RentalPayRoute() {
  return (
    <MarketplaceStackScreen title='Pay — one escrow hold'>
      <RentalPaymentScreen />
    </MarketplaceStackScreen>
  );
}
