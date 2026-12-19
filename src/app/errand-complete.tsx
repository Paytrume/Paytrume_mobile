import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ErrandCompleteScreen } from '../features/errands/screens/ErrandCompleteScreen';

export default function ErrandCompleteRoute() {
  return (
    <MarketplaceStackScreen title='Complete and release'>
      <ErrandCompleteScreen />
    </MarketplaceStackScreen>
  );
}
