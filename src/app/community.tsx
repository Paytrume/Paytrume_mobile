import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { CommunityFeedScreen } from '../features/services-community/screens/CommunityFeedScreen';

export default function CommunityRoute() {
  return (
    <MarketplaceStackScreen title='Craftsman community'>
      <CommunityFeedScreen />
    </MarketplaceStackScreen>
  );
}
