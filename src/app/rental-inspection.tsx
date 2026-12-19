import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { RentalInspectionScreen } from '../features/rentals/screens/RentalInspectionScreen';

export default function RentalInspectionRoute() {
  return (
    <MarketplaceStackScreen title={"Inspection — owner's check"}>
      <RentalInspectionScreen />
    </MarketplaceStackScreen>
  );
}
