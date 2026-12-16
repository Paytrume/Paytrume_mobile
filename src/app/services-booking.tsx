import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { BookingDetailScreen } from '../features/services-community/screens/BookingDetailScreen';

export default function ServicesBookingRoute() {
  return (
    <MarketplaceStackScreen title='Booking details'>
      <BookingDetailScreen />
    </MarketplaceStackScreen>
  );
}
