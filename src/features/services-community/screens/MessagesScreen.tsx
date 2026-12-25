import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { page, StateView, useLoad } from '../components/Shared';
import { fetchConversation, fetchConversations, sendMessage } from '../services-community.api';
import { containsContactDetails, CONTACT_WARNING } from '../services-community.helpers';

/** In-app messages only: conversation list, or one person when user_id is set. A conversation is the pair of users — no thread is created. */
export const MessagesScreen: React.FC = () => {
  const router = useRouter();
  const { user_id, name } = useLocalSearchParams<{ user_id?: string; name?: string }>();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useLoad(async () => (user_id ? { messages: await fetchConversation(user_id), conversations: [] } : { messages: [], conversations: await fetchConversations() }), [user_id]);
  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const { messages, conversations } = load.state.data;

  if (!user_id) {
    return (
      <ScrollView style={page.container} contentContainerStyle={page.content}>
        {conversations.length === 0 ? (
          <StateView state={{ kind: 'ready', data: null }} onRetry={load.reload} empty='No messages yet. Message a provider or craftsman from their profile or post.' />
        ) : (
          conversations.map((t) => (
            <TouchableOpacity key={t.user_id} style={page.card} onPress={() => router.push({ pathname: '/community-messages', params: { user_id: t.user_id, name: t.user.display_name } })}>
              <Text variant='h3'>{t.user.display_name}{t.unread_count ? ` (${t.unread_count} new)` : ''}</Text>
              {t.last_message ? <Text variant='small' color={theme.colors.text.tertiary}>{t.last_message}</Text> : null}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    );
  }
  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      {name ? <Text variant='h3'>{name}</Text> : null}
      <Text variant='small' color={theme.colors.text.tertiary}>Keep the conversation and payment inside Paytrume. Never pay outside escrow.</Text>
      {messages.length === 0 ? <Text variant='body' color={theme.colors.text.secondary}>No messages yet. Say what you need.</Text> : messages.map((m) => (
        <View key={m.id} style={[page.card, m.is_mine && { backgroundColor: theme.colors.primaryWithOpacity['10'], borderColor: theme.colors.primaryLight }]}>
          <Text variant='body'>{m.text}</Text>
        </View>
      ))}
      <Input label='Message' value={body} onChangeText={setBody} multiline />
      <Button title='Send' loading={busy} disabled={!body.trim()} onPress={async () => {
        if (containsContactDetails(body)) return Alert.alert('Keep contact in app', CONTACT_WARNING);
        setBusy(true);
        try { await sendMessage(user_id, body.trim()); setBody(''); load.reload(); }
        catch (error) { Alert.alert('Could not send', getApiErrorMessage(error, 'Please try again.')); } finally { setBusy(false); }
      }} />
    </ScrollView>
  );
};
