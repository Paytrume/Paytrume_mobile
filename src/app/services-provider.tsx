import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ProviderProfileScreen } from '../features/services-community/screens/ProviderProfileScreen';

export default function ServicesProviderRoute() {
  return (
    <MarketplaceStackScreen title='Provider'>
      <ProviderProfileScreen />
    </MarketplaceStackScreen>
  );
}
