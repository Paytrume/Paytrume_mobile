import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ErrandPostScreen } from '../features/errands/screens/ErrandPostScreen';

export default function ErrandPostRoute() {
  return (
    <MarketplaceStackScreen title='Post an errand'>
      <ErrandPostScreen />
    </MarketplaceStackScreen>
  );
}
