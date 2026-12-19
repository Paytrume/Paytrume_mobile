import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ErrandBrowseScreen } from '../features/errands/screens/ErrandBrowseScreen';

export default function ErrandsRoute() {
  return (
    <MarketplaceStackScreen title='Errands — browse'>
      <ErrandBrowseScreen />
    </MarketplaceStackScreen>
  );
}
