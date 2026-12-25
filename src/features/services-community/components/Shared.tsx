import { BadgeCheck, Heart, MessageCircle, Play, ShieldCheck } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { reportContent, ServicesNotConfiguredError } from '../services-community.api';
import { certificateBadgeLabels, foundingBadgeLabel, isSafeServerLink, moderationNote } from '../services-community.helpers';
import type { CommunityPost, PublicCertificate, ServiceProvider } from '../services-community.types';

/**
 * Paytrume colors via existing tokens: primary #D4672B (the one bright
 * orange, Anthony 2026-12-25), primaryLight #E38B5C, primaryDark
 * #B34A1A, background.modal #F6F2EE (warm page),
 * text.primary #090814. No new palette, no emoji icons (Lucide, as in the app).
 */
export const page = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.modal },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: theme.colors.white, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border.light, padding: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  note: { borderWidth: 1, borderColor: theme.colors.primary, borderStyle: 'dashed', borderRadius: 12, padding: 12, backgroundColor: theme.colors.primaryWithOpacity['10'] },
  chip: { borderWidth: 1, borderColor: theme.colors.primaryLight, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: theme.colors.white },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primaryDark },
});

export type LoadState<T> = { kind: 'loading' } | { kind: 'not-configured' } | { kind: 'error'; message: string } | { kind: 'ready'; data: T };

/** Small loader with honest not-configured / error states and retry. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]): { state: LoadState<T>; reload: () => void; setData: (data: T) => void } {
  const [state, setState] = useState<LoadState<T>>({ kind: 'loading' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let active = true;
    setState({ kind: 'loading' });
    fn()
      .then((data) => active && setState({ kind: 'ready', data }))
      .catch((e) => active && setState(e instanceof ServicesNotConfiguredError ? { kind: 'not-configured' } : { kind: 'error', message: getApiErrorMessage(e, 'Something went wrong loading this. Please try again.') }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { state, reload: useCallback(() => setTick((t) => t + 1), []), setData: (data: T) => setState({ kind: 'ready', data }) };
}

export const StateView: React.FC<{ state: LoadState<unknown>; onRetry: () => void; empty?: string }> = ({ state, onRetry, empty }) => {
  if (state.kind === 'loading') return <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 40 }} />;
  const copy =
    state.kind === 'not-configured'
      ? 'This part of Paytrume is not available yet. Nothing is broken on your phone — it has not been switched on.'
      : state.kind === 'error'
        ? state.message
        : empty;
  if (!copy) return null;
  return (
    <View style={[page.card, { marginTop: 24, alignItems: 'center', gap: 12 }]}>
      <Text variant='body' color={theme.colors.text.secondary} style={{ textAlign: 'center' }}>{copy}</Text>
      {state.kind !== 'ready' ? <Button title='Try again' onPress={onRetry} variant='secondary' /> : null}
    </View>
  );
};

export const humanizeId = (id: string): string => id.replace(/-/g, ' ');

/** ID badge from the server flag; certificate badges only for the
 *  admin-verified certificates the server chose to send. */
export const TrustBadges: React.FC<{ identityVerified: boolean; certificates?: PublicCertificate[]; foundingBadge?: boolean }> = ({ identityVerified, certificates, foundingBadge }) => {
  const certs = certificateBadgeLabels(certificates);
  const founding = foundingBadgeLabel({ founding_badge: foundingBadge });
  if (!identityVerified && certs.length === 0 && !founding) return null;
  return (
    <View style={page.row}>
      {identityVerified ? (
        <View style={page.row}><ShieldCheck size={15} color={theme.colors.primaryDark} /><Text variant='small' color={theme.colors.primaryDark}>ID verified</Text></View>
      ) : null}
      {founding ? (
        <View style={page.row}><BadgeCheck size={15} color={theme.colors.primaryDark} /><Text variant='small' color={theme.colors.primaryDark}>{founding}</Text></View>
      ) : null}
      {certs.map((label) => (
        <View key={label} style={page.row}><BadgeCheck size={15} color={theme.colors.primaryDark} /><Text variant='small' color={theme.colors.primaryDark}>{label}</Text></View>
      ))}
    </View>
  );
};
export const ProviderCard: React.FC<{ provider: ServiceProvider; onPress: () => void }> = ({ provider, onPress }) => (
  <TouchableOpacity style={page.card} onPress={onPress}>
    <Text variant='h3'>{provider.display_name ?? 'Paytrume provider'}</Text>
    <Text variant='small' color={theme.colors.text.tertiary}>{provider.trades.map(humanizeId).join(' · ')}</Text>
    {provider.service_areas.length ? <Text variant='small' color={theme.colors.text.tertiary}>Serves {provider.service_areas.join(', ')}</Text> : null}
    <TrustBadges identityVerified={provider.identity_verified} certificates={provider.certificates} foundingBadge={provider.founding_badge} />
    {/* No ratings model exists yet, so no rating is shown or implied. */}
    <Text variant='small' color={theme.colors.text.tertiary}>{provider.jobs_completed} job{provider.jobs_completed === 1 ? '' : 's'} completed</Text>
  </TouchableOpacity>
);
/** Report flow shared by posts and profiles (cross-platform; Alert.prompt is iOS-only). */
export const ReportButton: React.FC<{ targetType: 'post' | 'comment' | 'user'; targetId: string }> = ({ targetType, targetId }) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!reason.trim()) return;
    setBusy(true);
    try {
      await reportContent({ target_kind: targetType, target_id: targetId, reason: reason.trim() });
      setOpen(false); setReason('');
      Alert.alert('Report sent', 'Thank you. Paytrume will review it.');
    } catch (error) { Alert.alert('Could not send report', getApiErrorMessage(error, 'Please try again.')); } finally { setBusy(false); }
  };
  return (
    <>
      <Button title='Report' variant='secondary' onPress={() => setOpen(true)} />
      <Modal visible={open} transparent animationType='slide' onRequestClose={() => setOpen(false)}>
        <View style={styles.modalWrap}>
          <View style={page.card}>
            <Text variant='h3'>Report</Text>
            <Text variant='small' color={theme.colors.text.secondary}>Tell Paytrume what is wrong. The other person is not told who reported them.</Text>
            <TextInput value={reason} onChangeText={setReason} multiline placeholder='What happened?' style={styles.input} />
            <Button title='Send report' onPress={send} loading={busy} disabled={!reason.trim()} />
            <Button title='Cancel' variant='secondary' onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
};

export const PostCard: React.FC<{ post: CommunityPost; onPress?: () => void; onAuthor?: () => void; onLike?: () => void }> = ({ post, onPress, onAuthor, onLike }) => {
  const media = post.media[0];
  const note = moderationNote(post);
  return (
    <View style={page.card}>
      <TouchableOpacity style={page.row} onPress={onAuthor} disabled={!onAuthor}>
        {post.author.avatar_url ? <Image source={{ uri: post.author.avatar_url }} style={styles.avatar} /> : <View style={[styles.avatar, styles.placeholder]} />}
        <View style={{ flex: 1 }}>
          <Text variant='body' style={{ fontWeight: '700' }}>{post.author.display_name}</Text>
          <TrustBadges identityVerified={post.author.identity_verified} certificates={post.author.certificates} />
        </View>
        <Text variant='small' color={theme.colors.primaryDark}>{humanizeId(post.craft)}</Text>
      </TouchableOpacity>
      {note ? <Text variant='small' color={theme.colors.primaryDark}>{note}</Text> : null}
      <TouchableOpacity onPress={onPress} disabled={!onPress}>
        {post.text ? <Text variant='body'>{post.text}</Text> : null}
      </TouchableOpacity>
      {media?.kind === 'photo' ? <Image source={{ uri: media.url }} style={styles.media} resizeMode='cover' /> : null}
      {media?.kind === 'video' ? (
        <TouchableOpacity
          style={styles.video}
          onPress={() => (isSafeServerLink(media.url) ? Linking.openURL(media.url) : Alert.alert('Video unavailable', 'This video cannot be played right now.'))}
        >
          <View style={styles.play}><Play size={26} color={theme.colors.white} /></View>
          <Text variant='small' color={theme.colors.white}>Short video</Text>
        </TouchableOpacity>
      ) : null}
      <View style={page.row}>
        <TouchableOpacity style={page.row} onPress={onLike} disabled={!onLike}>
          <Heart size={18} color={post.liked_by_me ? theme.colors.primaryDark : theme.colors.text.tertiary} fill={post.liked_by_me ? theme.colors.primary : 'none'} />
          <Text variant='small'>{post.like_count}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={page.row} onPress={onPress} disabled={!onPress}>
          <MessageCircle size={18} color={theme.colors.text.tertiary} /><Text variant='small'>{post.comment_count}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: { width: 44, height: 44, borderRadius: 22 },
  placeholder: { backgroundColor: theme.colors.primaryWithOpacity['20'] },
  media: { width: '100%', height: 240, borderRadius: 10 },
  // Staged seam: no video player library is installed yet (see APPLY.md).
  // Server https link for now (no poster/duration in the contract); swap in expo-video before launch.
  video: { width: '100%', height: 240, borderRadius: 10, overflow: 'hidden', backgroundColor: theme.colors.text.primary, alignItems: 'center', justifyContent: 'center', gap: 8 },
  modalWrap: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(9,8,20,0.45)' },
  input: { borderWidth: 1, borderColor: theme.colors.border.medium, borderRadius: 8, padding: 12, minHeight: 90, textAlignVertical: 'top', color: theme.colors.text.primary },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center' },
});
