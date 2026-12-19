import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalReleaseScreen } from '../features/rentals/screens/RentalReleaseScreen';

export default function RentalReleaseRoute() {
  return (
    <MarketplaceStackScreen title='Deposit — release decision'>
      <RentalReleaseScreen />
    </MarketplaceStackScreen>
  );
}
