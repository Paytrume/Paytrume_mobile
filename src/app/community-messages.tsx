import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { MessagesScreen } from '../features/services-community/screens/MessagesScreen';

export default function CommunityMessagesRoute() {
  return (
    <MarketplaceStackScreen title='Messages'>
      <MessagesScreen />
    </MarketplaceStackScreen>
  );
}
