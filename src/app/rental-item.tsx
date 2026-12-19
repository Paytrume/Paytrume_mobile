import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalItemDetailScreen } from '../features/rentals/screens/RentalItemDetailScreen';

export default function RentalItemRoute() {
  return (
    <MarketplaceStackScreen title='Item detail'>
      <RentalItemDetailScreen />
    </MarketplaceStackScreen>
  );
}
