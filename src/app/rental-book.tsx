import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalBookingScreen } from '../features/rentals/screens/RentalBookingScreen';

export default function RentalBookRoute() {
  return (
    <MarketplaceStackScreen title='Book — cordless drill'>
      <RentalBookingScreen />
    </MarketplaceStackScreen>
  );
}
