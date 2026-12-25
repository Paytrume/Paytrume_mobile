import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { page, StateView, useLoad } from '../components/Shared';
import { createBooking, fetchOfferingByListing, fetchProvider, fetchServicesConfig } from '../services-community.api';
import { BOOKING_NOT_OPEN_COPY, bookingGate, containsContactDetails, CONTACT_WARNING, formatNaira, hourlyBookingCheck, offeringPriceLabel, validHourlyCapNaira } from '../services-community.helpers';

/**
 * Fixed / hourly booking or quote request. Entry: provider_id+offering_id,
 * or listing_id from a Shop service listing (resolved by the server).
 * The server prices the booking, snapshots the services commission and
 * Paystack fee, and returns any payment link — the app charges nothing.
 */
export const BookingCreateScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ provider_id?: string; offering_id?: string; listing_id?: string }>();
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [when, setWhen] = useState('');
  const [hours, setHours] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useLoad(async () => {
    const config = await fetchServicesConfig();
    if (params.listing_id) return { config, ...(await fetchOfferingByListing(params.listing_id)) };
    const provider = await fetchProvider(params.provider_id ?? '');
    const offering = provider.offerings.find((o) => o.id === params.offering_id);
    if (!offering) throw new Error('Offering not found');
    return { config, provider, offering };
  }, [params.provider_id, params.offering_id, params.listing_id]);

  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const { config, provider, offering } = load.state.data;
  const gate = bookingGate(config);
  if (!gate.open) {
    return <View style={[page.container, page.content]}><StateView state={{ kind: 'ready', data: null }} onRetry={load.reload} empty={BOOKING_NOT_OPEN_COPY} /></View>;
  }
  if (offering.price_model === 'hourly' && !validHourlyCapNaira(offering)) {
    return <View style={[page.container, page.content]}><StateView state={{ kind: 'ready', data: null }} onRetry={load.reload} empty='Hourly booking is not open for this service yet. An agreed cap must be set before escrow funds, so the held amount is never open-ended.' /></View>;
  }
  const parsedHours = Number(hours);
  const hourly = offering.price_model === 'hourly' ? hourlyBookingCheck(offering, parsedHours) : null;
  const estimate = hourly?.estimateNaira ?? null;
  const valid = description.trim().length >= 10 && address.trim().length > 0 && (offering.price_model !== 'hourly' || hourly?.ok === true);

  const submit = async () => {
    if (containsContactDetails(description)) return Alert.alert('Keep contact in app', CONTACT_WARNING);
    setBusy(true);
    try {
      const booking = await createBooking({
        provider_id: provider.id,
        offering_id: offering.id,
        description: description.trim(),
        job_location: address.trim(),
        job_area: area.trim() || undefined,
        preferred_time_note: when.trim() || undefined,
        estimated_hours: offering.price_model === 'hourly' ? parsedHours : undefined,
      });
      router.replace({ pathname: '/services-booking', params: { id: booking.id } });
    } catch (error) {
      Alert.alert('Could not create booking', getApiErrorMessage(error, 'Nothing was charged. Please check the details and try again.'));
    } finally { setBusy(false); }
  };

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='h2'>{offering.title}</Text>
      <Text variant='body' color={theme.colors.text.secondary}>{provider.display_name} · {offeringPriceLabel(offering)}</Text>
      <View style={page.note}>
        <Text variant='small'>
          {offering.price_model === 'quote'
            ? 'The provider sends a quote first. You review it before paying anything into escrow.'
            : 'You pay into Paytrume escrow first. The provider starts only once the money is held, and a release is recorded after you confirm the work.'}
          {` ${gate.pilot.area} pilot. Paytrume services commission is ${gate.commissionPercent}% (confirmed by the Paytrume server; the exact amounts, including the non-refundable Paystack processing fee, are shown by the server on the booking before you pay). Home-trade auto-release is ${gate.pilot.autoReleaseHours.home_trades} hours after completion proof if you neither confirm nor dispute, with reminders first; a dispute freezes the clock.`}
        </Text>
      </View>
      <Input label='What work do you need?' value={description} onChangeText={setDescription} multiline numberOfLines={4} placeholder='Describe the job, sizes, and anything the provider should bring' />
      {offering.price_model === 'hourly' ? (
        <>
          <Input label='Hours needed' value={hours} onChangeText={setHours} keyboardType='decimal-pad' placeholder='e.g. 3' />
          <Text variant='small' color={theme.colors.text.secondary}>Agreed cap {hourly?.capNaira ? formatNaira(hourly.capNaira) : ''}. The estimate cannot go over the cap, and the held amount is never open-ended.</Text>
          {estimate != null ? <Text variant='small' color={theme.colors.text.secondary}>Work estimate {formatNaira(estimate)} before fees. The server total on the booking is the amount that counts.</Text> : null}
          {hourly && !hourly.ok && hourly.reason === 'estimate-over-cap' ? <Text variant='small' color={theme.colors.primaryDark}>That estimate is over the agreed cap. Reduce the hours or ask the provider for a quote first — the app will not trim the amount or fund escrow over the cap.</Text> : null}
        </>
      ) : null}
      <Input label='Service address' value={address} onChangeText={setAddress} placeholder='Where the work happens (the provider sees the exact location only once the job is funded)' />
      <Input label='Area' value={area} onChangeText={setArea} placeholder='e.g. Lagos Island' />
      <Input label='Preferred time' value={when} onChangeText={setWhen} placeholder='e.g. Saturday morning' />
      <Button title={offering.price_model === 'quote' ? 'Request quote' : 'Create booking'} onPress={submit} loading={busy} disabled={!valid} />
    </ScrollView>
  );
};
