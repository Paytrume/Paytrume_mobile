import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalReturnScreen } from '../features/rentals/screens/RentalReturnScreen';

export default function RentalReturnRoute() {
  return (
    <MarketplaceStackScreen title='Return — hand it back'>
      <RentalReturnScreen />
    </MarketplaceStackScreen>
  );
}
