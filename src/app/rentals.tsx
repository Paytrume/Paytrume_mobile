import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalBrowseScreen } from '../features/rentals/screens/RentalBrowseScreen';

export default function RentalsRoute() {
  return (
    <MarketplaceStackScreen title='Rentals — browse'>
      <RentalBrowseScreen />
    </MarketplaceStackScreen>
  );
}
