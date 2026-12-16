import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { page, ProviderCard, StateView, useLoad } from '../components/Shared';
import { fetchProviders, fetchServicesConfig } from '../services-community.api';
import { BOOKING_NOT_OPEN_COPY, bookingGate, communityOpen, incentiveSummaryLines, pilotSummaryCopy, visibleTrades } from '../services-community.helpers';

/**
 * Services home: home trades only, exactly the server's active_trades
 * (a trade appears only with a verified live provider). No sample providers,
 * no hard-coded live categories, booking closed until the server sets
 * a services commission.
 */
export const ServicesHomeScreen: React.FC = () => {
  const router = useRouter();
  const [trade, setTrade] = useState<string | undefined>();
  const base = useLoad(async () => { const config = await fetchServicesConfig(); return { config, trades: visibleTrades(config.active_trades) }; }, []);
  const providers = useLoad(() => fetchProviders(trade), [trade]);

  if (base.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={base.state} onRetry={base.reload} /></View>;
  const { config, trades } = base.state.data;
  if (!config.enabled) {
    return (
      <View style={[page.container, page.content]}>
        <StateView state={{ kind: 'ready', data: null }} onRetry={base.reload} empty='Services is not available yet. Home trades will open here once Paytrume switches them on.' />
      </View>
    );
  }
  const gate = bookingGate(config);
  const pilotCopy = pilotSummaryCopy(config);
  const incentives = incentiveSummaryLines(config);

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='body' color={theme.colors.text.secondary}>
        Book verified home trades. You pay into Paytrume escrow first; a release is recorded only after you confirm the work.
      </Text>
      {pilotCopy ? <View style={page.note}><Text variant='small'>{pilotCopy}</Text></View> : null}
      {!gate.open ? <View style={page.note}><Text variant='small'>{BOOKING_NOT_OPEN_COPY}</Text></View> : null}
      {incentives.length ? (
        <View style={page.card}>
          <Text variant='h3'>Pilot incentives</Text>
          {incentives.map((line) => <Text key={line} variant='small' color={theme.colors.text.secondary}>{line}</Text>)}
        </View>
      ) : null}
      <View style={page.row}>
        <Button title='My bookings' variant='secondary' onPress={() => router.push('/services-bookings')} />
        {communityOpen(config) ? <Button title='Craftsman community' variant='secondary' onPress={() => router.push('/community')} /> : null}
        <Button title='Work on Paytrume' variant='secondary' onPress={() => router.push('/services-onboarding')} />
      </View>

      {trades.length === 0 ? (
        <StateView state={{ kind: 'ready', data: null }} onRetry={base.reload} empty='No home trade has verified providers yet. Trades appear here only when real, verified providers are ready.' />
      ) : (
        <>
          <Text variant='h3'>Home trades</Text>
          <View style={page.row}>
            <TouchableOpacity style={[page.chip, !trade && page.chipActive]} onPress={() => setTrade(undefined)}>
              <Text variant='small' color={!trade ? theme.colors.white : theme.colors.text.primary}>All</Text>
            </TouchableOpacity>
            {trades.map((c) => (
              <TouchableOpacity key={c.id} style={[page.chip, trade === c.id && page.chipActive]} onPress={() => setTrade(c.id)}>
                <Text variant='small' color={trade === c.id ? theme.colors.white : theme.colors.text.primary}>{c.label} ({c.verified_provider_count})</Text>
              </TouchableOpacity>
            ))}
          </View>
          {providers.state.kind !== 'ready' ? (
            <StateView state={providers.state} onRetry={providers.reload} />
          ) : providers.state.data.length === 0 ? (
            <StateView state={providers.state} onRetry={providers.reload} empty='No verified providers in this trade yet.' />
          ) : (
            providers.state.data.map((p) => (
              <ProviderCard key={p.id} provider={p} onPress={() => router.push({ pathname: '/services-provider', params: { id: p.id } })} />
            ))
          )}
        </>
      )}
    </ScrollView>
  );
};
