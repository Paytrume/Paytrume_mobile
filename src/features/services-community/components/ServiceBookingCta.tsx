import { useRouter } from 'expo-router';
import React from 'react';
import type { ViewStyle } from 'react-native';
import { Button } from '@/components/ui/Button';
import { fetchOfferingByListing, fetchServicesConfig, isNotFound } from '../services-community.api';
import { bookingGate, validHourlyCapNaira } from '../services-community.helpers';
import { useLoad } from './Shared';

/**
 * Drop-in replacement for ListingDetailScreen's disabled
 * "Booking opens soon" service button (see APPLY.md). Fail-closed:
 * loading, not-configured, an unset services commission, or a listing
 * the server says is NOT linked to a verified provider's offering
 * (404 — the wide listing category is never guessed into a home trade)
 * all keep an honest disabled button. Products are untouched.
 */
export const ServiceBookingCta: React.FC<{ listingId: string; priceModel?: string; style?: ViewStyle }> = ({ listingId, priceModel, style }) => {
  const router = useRouter();
  const load = useLoad(async () => {
    const config = await fetchServicesConfig();
    if (!bookingGate(config).open) return { config, linked: false, notLinked: false, serverPriceModel: undefined as string | undefined, hourlyCapMissing: false };
    try {
      const { offering } = await fetchOfferingByListing(listingId);
      const hourlyCapMissing = offering.price_model === 'hourly' && !validHourlyCapNaira(offering);
      return { config, linked: !hourlyCapMissing, notLinked: false, serverPriceModel: offering.price_model as string | undefined, hourlyCapMissing };
    } catch (e) {
      if (isNotFound(e)) return { config, linked: false, notLinked: true, serverPriceModel: undefined as string | undefined, hourlyCapMissing: false };
      throw e;
    }
  }, [listingId]);
  const open = load.state.kind === 'ready' && load.state.data.linked;
  const notLinked = load.state.kind === 'ready' && load.state.data.notLinked;
  const hourlyCapMissing = load.state.kind === 'ready' && load.state.data.hourlyCapMissing;
  // Server offering wins over the listing hint; quote is the trades default.
  const model = load.state.kind === 'ready' ? load.state.data.serverPriceModel ?? priceModel ?? 'quote' : priceModel ?? 'quote';
  return (
    <Button
      title={load.state.kind === 'loading' ? 'Checking booking…' : open ? (model === 'quote' ? 'Request a quote' : 'Book this service') : hourlyCapMissing ? 'Hourly cap not set yet' : notLinked ? 'Booking not linked yet' : 'Booking not open yet'}
      disabled={!open}
      style={style}
      onPress={() => router.push({ pathname: '/services-book', params: { listing_id: listingId } })}
    />
  );
};
