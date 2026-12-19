import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ErrandDetailScreen } from '../features/errands/screens/ErrandDetailScreen';

export default function ErrandDetailRoute() {
  return (
    <MarketplaceStackScreen title='Errand detail'>
      <ErrandDetailScreen />
    </MarketplaceStackScreen>
  );
}
