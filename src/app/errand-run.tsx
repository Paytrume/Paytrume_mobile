import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ErrandRunScreen } from '../features/errands/screens/ErrandRunScreen';

export default function ErrandRunRoute() {
  return (
    <MarketplaceStackScreen title='Run the errand'>
      <ErrandRunScreen />
    </MarketplaceStackScreen>
  );
}
