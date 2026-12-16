import React from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { humanizeId, page, StateView, useLoad } from '../components/Shared';
import { fetchMyProviderProfile, fetchServicesConfig } from '../services-community.api';
import { pilotSummaryCopy, SERVICE_PRICE_MODEL_OPTIONS } from '../services-community.helpers';
import type { VerificationStatus } from '../services-community.types';

const LABELS: Record<VerificationStatus, string> = {
  'not-submitted': 'Not submitted',
  pending: 'Waiting for Paytrume review',
  verified: 'Verified',
  rejected: 'Needs another try',
};

/**
 * Provider status: profile, ID + live selfie verification state, and
 * certificates, exactly as GET /providers/mine states them (no document
 * URLs ever reach the app).
 *
 * Seams, failed closed (see APPLY.md): private upload storage does not
 * exist yet (config.upload_intents_enabled is false), so this screen does
 * NOT capture or upload an ID, selfie or certificate — ID files must
 * never go through the public listing-photo helper, and a camera photo
 * alone is not a liveness proof. The profile creation/editing form is
 * also not built yet, although PUT /providers/mine exists on the backend.
 * Nothing here claims verification the server has not granted.
 */
export const ProviderOnboardingScreen: React.FC = () => {
  const load = useLoad(async () => ({ config: await fetchServicesConfig(), profile: await fetchMyProviderProfile() }), []);
  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const { config, profile } = load.state.data;
  const pilotCopy = pilotSummaryCopy(config);

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='body' color={theme.colors.text.secondary}>
        Home-trade providers verify a photo ID and a live selfie before going live. A trade certificate badge appears only if you hold one and Paytrume verifies it.
      </Text>
      {pilotCopy ? <View style={page.note}><Text variant='small'>{pilotCopy}</Text></View> : null}
      <View style={page.card}>
        <Text variant='h3'>How pricing will work</Text>
        {SERVICE_PRICE_MODEL_OPTIONS.map((o) => <Text key={o.id} variant='small' color={theme.colors.text.secondary}>{o.label} — {o.note}</Text>)}
      </View>
      {!profile ? (
        <View style={page.note}>
          <Text variant='small'>You do not have a provider profile yet. Profile creation in the app is not open yet — it will open here once Paytrume switches it on.</Text>
        </View>
      ) : (
        <>
          <View style={page.card}>
            <Text variant='h3'>{profile.display_name ?? 'Your provider profile'}</Text>
            <Text variant='small' color={theme.colors.text.tertiary}>
              {profile.trades.map(humanizeId).join(' · ')}{profile.service_areas.length ? ` · Serves ${profile.service_areas.join(', ')}` : ''}
            </Text>
            <Text variant='small' color={theme.colors.text.tertiary}>
              {profile.offerings.length} offering{profile.offerings.length === 1 ? '' : 's'} · {profile.jobs_completed} jobs completed
            </Text>
          </View>
          <View style={page.card}>
            <Text variant='h3'>Photo ID and live selfie</Text>
            <Text variant='body' color={profile.verification.status === 'verified' ? theme.colors.primaryDark : theme.colors.text.secondary}>
              {LABELS[profile.verification.status]}
            </Text>
            <Text variant='small' color={theme.colors.text.tertiary}>
              Photo ID {profile.verification.has_id_document ? 'on file' : 'not on file'} · Live selfie {profile.verification.has_live_selfie ? 'on file' : 'not on file'}
            </Text>
            {profile.verification.status === 'rejected' && profile.verification.rejection_reason ? (
              <Text variant='small'>{profile.verification.rejection_reason}</Text>
            ) : null}
          </View>
          <View style={page.card}>
            <Text variant='h3'>Trade certificates (optional)</Text>
            {profile.certificates.length === 0 ? (
              <Text variant='body' color={theme.colors.text.secondary}>None submitted. No certificate badge is shown.</Text>
            ) : (
              profile.certificates.map((c) => (
                <Text key={c.id} variant='small'>{c.title} — {c.status === 'verified' ? 'verified, badge shown' : c.status}</Text>
              ))
            )}
          </View>
          <View style={page.note}>
            <Text variant='small'>
              {profile.is_live
                ? 'You are live in Services.'
                : profile.verification.status === 'verified'
                  ? 'Verified — Paytrume can switch your profile live.'
                  : 'Not live yet. Customers cannot book you until ID and live selfie are verified.'}
            </Text>
          </View>
        </>
      )}
      {!config.upload_intents_enabled ? (
        <View style={page.note}>
          <Text variant='small'>
            Secure document upload is not open yet, so ID, selfie and certificate submission is switched off here. Never send identity documents through posts or messages.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
};
