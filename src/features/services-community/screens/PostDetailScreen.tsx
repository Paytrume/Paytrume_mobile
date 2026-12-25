import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { page, PostCard, ReportButton, StateView, useLoad } from '../components/Shared';
import { addPostComment, fetchCommunityPost, fetchPostComments, setBlocked, setFollowing, setPostLiked } from '../services-community.api';
import { containsContactDetails, CONTACT_WARNING } from '../services-community.helpers';

/** One post: comments, like, follow, in-app message, report/block, Shop/Services link. */
export const PostDetailScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useLoad(async () => ({ post: await fetchCommunityPost(id ?? ''), comments: await fetchPostComments(id ?? '') }), [id]);
  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const { post, comments } = load.state.data;
  const act = async (fn: () => Promise<void>, fail: string) => {
    setBusy(true);
    try { await fn(); } catch (error) { Alert.alert(fail, getApiErrorMessage(error, 'Please try again.')); } finally { setBusy(false); }
  };

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <PostCard post={post} onLike={() => act(async () => load.setData({ post: { ...post, ...(await setPostLiked(post.id, !post.liked_by_me)) }, comments }), 'Could not update like')} />
      {post.listing_id ? <Button title='See it in Shop' onPress={() => router.push({ pathname: '/marketplace-listing', params: { id: post.listing_id as string } })} /> : null}
      {post.author.provider_id ? (
        <Button title='See provider' variant='secondary' onPress={() => router.push({ pathname: '/services-provider', params: { id: post.author.provider_id as string } })} />
      ) : null}
      {!post.is_mine ? (
        <View style={page.row}>
          <Button title='Message in app' onPress={() => router.push({ pathname: '/community-messages', params: { user_id: post.author.id, name: post.author.display_name } })} />
          <Button title={post.author.is_following ? 'Unfollow' : 'Follow'} variant='secondary' loading={busy}
            onPress={() => act(async () => { await setFollowing(post.author.id, !post.author.is_following); load.reload(); }, 'Could not update follow')} />
          <ReportButton targetType='post' targetId={post.id} />
          <Button title='Block' variant='secondary' loading={busy} onPress={() => Alert.alert('Block this person?', 'You will stop seeing their posts and messages in Paytrume.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Block', style: 'destructive', onPress: () => act(async () => { await setBlocked(post.author.id, true); router.back(); }, 'Could not block') },
          ])} />
        </View>
      ) : null}

      <Text variant='h3'>Comments</Text>
      {comments.filter((c) => c.status === 'visible' || (c.is_mine && c.status === 'hidden')).length === 0 ? (
        <Text variant='body' color={theme.colors.text.secondary}>No comments yet.</Text>
      ) : (
        comments.filter((c) => c.status === 'visible' || (c.is_mine && c.status === 'hidden')).map((c) => (
          <View key={c.id} style={page.card}>
            <Text variant='small' style={{ fontWeight: '700' }}>{c.author.display_name}{c.is_mine && c.status === 'hidden' ? ' · hidden by moderation' : ''}</Text>
            <Text variant='body'>{c.text}</Text>
            {!c.is_mine ? <ReportButton targetType='comment' targetId={c.id} /> : null}
          </View>
        ))
      )}
      <Input label='Add a comment' value={comment} onChangeText={setComment} multiline placeholder='Keep contact inside Paytrume — no phone numbers or emails' />
      <Button title='Comment' loading={busy} disabled={!comment.trim()} onPress={() => {
        if (containsContactDetails(comment)) return Alert.alert('Keep contact in app', CONTACT_WARNING);
        act(async () => { await addPostComment(post.id, comment.trim()); setComment(''); load.reload(); }, 'Could not comment');
      }} />
    </ScrollView>
  );
};
