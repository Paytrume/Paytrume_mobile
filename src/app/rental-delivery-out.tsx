import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalDeliveryOutScreen } from '../features/rentals/screens/RentalDeliveryOutScreen';

export default function RentalDeliveryOutRoute() {
  return (
    <MarketplaceStackScreen title='Delivery out — handover'>
      <RentalDeliveryOutScreen />
    </MarketplaceStackScreen>
  );
}
