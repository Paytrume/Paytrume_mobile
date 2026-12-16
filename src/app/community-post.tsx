import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { PostDetailScreen } from '../features/services-community/screens/PostDetailScreen';

export default function CommunityPostRoute() {
  return (
    <MarketplaceStackScreen title='Post'>
      <PostDetailScreen />
    </MarketplaceStackScreen>
  );
}
