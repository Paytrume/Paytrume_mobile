import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { page, StateView, useLoad } from '../components/Shared';
import { fetchMyBookings } from '../services-community.api';
import { BOOKING_STATUS_LABELS, formatNaira } from '../services-community.helpers';

/** Customer and provider bookings in one list; role comes from the server. */
export const MyBookingsScreen: React.FC = () => {
  const router = useRouter();
  const load = useLoad(fetchMyBookings, []);
  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      {load.state.data.length === 0 ? (
        <StateView state={load.state} onRetry={load.reload} empty='No bookings yet. Bookings you make, and jobs booked with you, will appear here.' />
      ) : (
        load.state.data.map((b) => (
          <TouchableOpacity key={b.id} style={page.card} onPress={() => router.push({ pathname: '/services-booking', params: { id: b.id } })}>
            <Text variant='h3'>{b.title}</Text>
            <Text variant='small' color={theme.colors.primaryDark}>{BOOKING_STATUS_LABELS[b.status]}</Text>
            <Text variant='small' color={theme.colors.text.tertiary}>
              {b.role === 'customer' ? `Provider: ${b.provider?.display_name ?? 'Paytrume provider'}` : 'Job booked with you'}
              {b.job_amount_naira != null ? ` · ${formatNaira(b.job_amount_naira)}` : b.quote?.amount_naira != null ? ` · Quoted ${formatNaira(b.quote.amount_naira)}` : ' · Amount not agreed yet'}
            </Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
};
