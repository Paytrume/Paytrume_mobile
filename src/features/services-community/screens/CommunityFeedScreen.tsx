import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { page, PostCard, StateView, useLoad } from '../components/Shared';
import { fetchCommunityFeed, fetchServicesConfig, setPostLiked } from '../services-community.api';
import { communityOpen, visiblePosts } from '../services-community.helpers';

/**
 * Craftsman community inside Paytrume only. No outside social-media
 * feeds, stories, or video feeds; no sample posts. Empty means empty.
 */
export const CommunityFeedScreen: React.FC = () => {
  const router = useRouter();
  const [craft, setCraft] = useState<string | undefined>();
  const load = useLoad(async () => {
    const config = await fetchServicesConfig();
    return { config, posts: communityOpen(config) ? visiblePosts(await fetchCommunityFeed(craft ? { craft } : {})) : [] };
  }, [craft]);

  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const { config, posts } = load.state.data;
  if (!communityOpen(config)) {
    return <View style={[page.container, page.content]}><StateView state={{ kind: 'ready', data: null }} onRetry={load.reload} empty='The craftsman community is not available yet.' /></View>;
  }
  const like = async (postId: string, liked: boolean) => {
    try {
      const result = await setPostLiked(postId, liked);
      load.setData({ config, posts: posts.map((p) => (p.id === postId ? { ...p, ...result } : p)) });
    } catch (error) { Alert.alert('Could not update like', getApiErrorMessage(error, 'Please try again.')); }
  };

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='body' color={theme.colors.text.secondary}>Cooks, carpenters, furniture makers, and home trades showing real work — inside Paytrume, with escrow when you buy or book.</Text>
      <View style={page.row}>
        <Button title='Post your work' onPress={() => router.push('/community-create-post')} />
        <Button title='Messages' variant='secondary' onPress={() => router.push('/community-messages')} />
      </View>
      <View style={page.row}>
        <TouchableOpacity style={[page.chip, !craft && page.chipActive]} onPress={() => setCraft(undefined)}>
          <Text variant='small' color={!craft ? theme.colors.white : theme.colors.text.primary}>All</Text>
        </TouchableOpacity>
        {config.community_crafts.map((t) => (
          <TouchableOpacity key={t.id} style={[page.chip, craft === t.id && page.chipActive]} onPress={() => setCraft(t.id)}>
            <Text variant='small' color={craft === t.id ? theme.colors.white : theme.colors.text.primary}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {posts.length === 0 ? (
        <StateView state={{ kind: 'ready', data: null }} onRetry={load.reload} empty='No posts here yet. When cooks and craftspeople post their work, it will show here.' />
      ) : (
        posts.map((p) => (
          <PostCard
            key={p.id}
            post={p}
            onPress={() => router.push({ pathname: '/community-post', params: { id: p.id } })}
            onAuthor={p.author.provider_id ? () => router.push({ pathname: '/services-provider', params: { id: p.author.provider_id as string } }) : undefined}
            onLike={() => like(p.id, !p.liked_by_me)}
          />
        ))
      )}
    </ScrollView>
  );
};
