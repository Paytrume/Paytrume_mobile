import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ProviderOnboardingScreen } from '../features/services-community/screens/ProviderOnboardingScreen';

export default function ServicesOnboardingRoute() {
  return (
    <MarketplaceStackScreen title='Work on Paytrume'>
      <ProviderOnboardingScreen />
    </MarketplaceStackScreen>
  );
}
