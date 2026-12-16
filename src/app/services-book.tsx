import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { BookingCreateScreen } from '../features/services-community/screens/BookingCreateScreen';

export default function ServicesBookRoute() {
  return (
    <MarketplaceStackScreen title='Book a service'>
      <BookingCreateScreen />
    </MarketplaceStackScreen>
  );
}
