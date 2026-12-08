import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { MarketplaceStackScreen } from '../features/marketplace/components/MarketplaceStackScreen';
import { ListingFormScreen } from '../features/marketplace/screens/ListingFormScreen';
import type { ListingKind } from '../features/marketplace/marketplace.types';

/**
 * Dashboard listing route — /create-listing?kind=product|service.
 * Opened from the home screen's "List a Product" / "List a Service"
 * actions; anything other than kind=service is the product form.
 */
export default function CreateListingRoute() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind: ListingKind = params.kind === 'service' ? 'service' : 'product';
  return (
    <MarketplaceStackScreen title={kind === 'service' ? 'List a Service' : 'List a Product'}>
      <ListingFormScreen kind={kind} />
    </MarketplaceStackScreen>
  );
}
