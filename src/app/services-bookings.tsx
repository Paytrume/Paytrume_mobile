import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { MyBookingsScreen } from '../features/services-community/screens/MyBookingsScreen';

export default function ServicesBookingsRoute() {
  return (
    <MarketplaceStackScreen title='My bookings'>
      <MyBookingsScreen />
    </MarketplaceStackScreen>
  );
}
