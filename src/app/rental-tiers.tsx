import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalTiersScreen } from '../features/rentals/screens/RentalTiersScreen';

export default function RentalTiersRoute() {
  return (
    <MarketplaceStackScreen title='Rental plans'>
      <RentalTiersScreen />
    </MarketplaceStackScreen>
  );
}
