import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, ScrollView, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { humanizeId, page, PostCard, ReportButton, StateView, TrustBadges, useLoad } from '../components/Shared';
import { fetchCommunityFeed, fetchProvider, fetchServicesConfig, setBlocked, setFollowing } from '../services-community.api';
import { BOOKING_NOT_OPEN_COPY, bookingGate, communityOpen, offeringPriceLabel, sortOfferingsQuoteFirst, validHourlyCapNaira, visiblePosts } from '../services-community.helpers';

/** Provider profile: trust badges as the server states them, offerings, work posts, in-app contact only. */
export const ProviderProfileScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [busy, setBusy] = useState(false);
  const load = useLoad(async () => {
    const config = await fetchServicesConfig();
    const provider = await fetchProvider(id ?? '');
    const posts = communityOpen(config) ? visiblePosts(await fetchCommunityFeed({ author_id: provider.user_id }).catch(() => [])) : [];
    return { config, provider, posts };
  }, [id]);

  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const { config, provider, posts } = load.state.data;
  const gate = bookingGate(config);
  const act = async (fn: () => Promise<void>, fail: string) => {
    setBusy(true);
    try { await fn(); load.reload(); } catch (error) { Alert.alert(fail, getApiErrorMessage(error, 'Please try again.')); } finally { setBusy(false); }
  };

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='h2'>{provider.display_name}</Text>
      <TrustBadges identityVerified={provider.identity_verified} certificates={provider.certificates} foundingBadge={provider.founding_badge} />
      <Text variant='small' color={theme.colors.text.tertiary}>
        {provider.trades.map(humanizeId).join(' · ')}{provider.service_areas.length ? ` · Serves ${provider.service_areas.join(', ')}` : ''}
      </Text>
      <Text variant='small' color={theme.colors.text.tertiary}>
        {provider.jobs_completed} jobs completed
        {provider.follower_count != null ? ` · ${provider.follower_count} followers` : ''}
      </Text>
      {provider.bio ? <Text variant='body'>{provider.bio}</Text> : null}
      {provider.work_photo_urls.length ? (
        <View style={page.row}>{provider.work_photo_urls.map((uri) => <Image key={uri} source={{ uri }} style={{ width: 100, height: 100, borderRadius: 10 }} />)}</View>
      ) : null}

      {!gate.open ? <View style={page.note}><Text variant='small'>{BOOKING_NOT_OPEN_COPY}</Text></View> : null}
      <Text variant='h3'>Services</Text>
      {provider.offerings.length === 0 ? (
        <Text variant='body' color={theme.colors.text.secondary}>No bookable services listed yet.</Text>
      ) : (
        sortOfferingsQuoteFirst(provider.offerings).map((o) => (
          <View key={o.id} style={page.card}>
            <Text variant='h3'>{o.title}</Text>
            <Text variant='body' color={theme.colors.primaryDark} style={{ fontWeight: '700' }}>{offeringPriceLabel(o)}</Text>
            {o.description ? <Text variant='body' color={theme.colors.text.secondary}>{o.description}</Text> : null}
            {o.availability_note ? <Text variant='small' color={theme.colors.text.tertiary}>Availability: {o.availability_note}</Text> : null}
            {o.price_model === 'hourly' && !validHourlyCapNaira(o) ? (
              <Text variant='small' color={theme.colors.text.secondary}>Hourly booking stays closed until an agreed cap is set before escrow, so the held amount is never open-ended.</Text>
            ) : null}
            <Button
              title={!gate.open ? 'Booking not open yet' : o.price_model === 'hourly' && !validHourlyCapNaira(o) ? 'Hourly cap not set yet' : o.price_model === 'quote' ? 'Request a quote' : 'Book this service'}
              disabled={!gate.open || (o.price_model === 'hourly' && !validHourlyCapNaira(o))}
              onPress={() => router.push({ pathname: '/services-book', params: { provider_id: provider.id, offering_id: o.id } })}
            />
          </View>
        ))
      )}

      <Text variant='h3'>Contact</Text>
      <Text variant='small' color={theme.colors.text.secondary}>Messaging stays inside Paytrume. Phone numbers and email addresses are never shown.</Text>
      <View style={page.row}>
        <Button title='Message in app' onPress={() => router.push({ pathname: '/community-messages', params: { user_id: provider.user_id, name: provider.display_name ?? undefined } })} />
        <Button title={provider.is_following ? 'Unfollow' : 'Follow'} variant='secondary' loading={busy} onPress={() => act(() => setFollowing(provider.user_id, !provider.is_following), 'Could not update follow')} />
        <ReportButton targetType='user' targetId={provider.user_id} />
        <Button title={provider.is_blocked ? 'Unblock' : 'Block'} variant='secondary' loading={busy} onPress={() => act(() => setBlocked(provider.user_id, !provider.is_blocked), 'Could not update block')} />
      </View>

      {posts.length ? <><Text variant='h3'>Work posts</Text>{posts.map((p) => <PostCard key={p.id} post={p} onPress={() => router.push({ pathname: '/community-post', params: { id: p.id } })} />)}</> : null}
    </ScrollView>
  );
};
