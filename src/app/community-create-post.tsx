import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { CreatePostScreen } from '../features/services-community/screens/CreatePostScreen';

export default function CommunityCreatePostRoute() {
  return (
    <MarketplaceStackScreen title='Post your work'>
      <CreatePostScreen />
    </MarketplaceStackScreen>
  );
}
