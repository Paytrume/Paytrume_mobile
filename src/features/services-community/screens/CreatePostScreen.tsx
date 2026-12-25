import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PhotoUploader } from '@/components/ui/PhotoUploader';
import { theme } from '@/theme';
import { uploadImageToCloudinary } from '@/utils/cloudinary';
import { getApiErrorMessage } from '@/utils/api-error';
import { page, StateView, useLoad } from '../components/Shared';
import { createCommunityPost, fetchServicesConfig } from '../services-community.api';
import { communityOpen, containsContactDetails, CONTACT_WARNING } from '../services-community.helpers';

/**
 * Post your work: text and/or one photo (existing listing-photo upload
 * pattern). Crafts come from the server config. No fake success — the
 * post is created only after the upload returns.
 *
 * Video is an explicit seam, failed closed: there is no private upload
 * storage or upload-intent endpoint yet (config.upload_intents_enabled
 * is false), so the app does not pick or pretend to upload a video.
 * Backend posts can carry a video URL, but restricting media to Paytrume
 * storage with size/length limits and scanning is a launch gate.
 */
export const CreatePostScreen: React.FC = () => {
  const router = useRouter();
  const configLoad = useLoad(fetchServicesConfig, []);
  const [craft, setCraft] = useState<string | undefined>();
  const [text, setText] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (configLoad.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={configLoad.state} onRetry={configLoad.reload} /></View>;
  const config = configLoad.state.data;
  if (!communityOpen(config)) return <View style={[page.container, page.content]}><StateView state={{ kind: 'ready', data: null }} onRetry={configLoad.reload} empty='The craftsman community is not available yet.' /></View>;

  const submit = async () => {
    if (!craft) return;
    if (containsContactDetails(text)) return Alert.alert('Keep contact in app', CONTACT_WARNING);
    setBusy(true);
    try {
      const media = photoUri ? [{ kind: 'photo' as const, url: await uploadImageToCloudinary(photoUri) }] : [];
      const post = await createCommunityPost({ craft, text: text.trim() || undefined, media });
      Alert.alert('Posted', post.status === 'visible' ? 'Your work is live in the community.' : 'Your post was received.');
      router.replace('/community');
    } catch (error) {
      Alert.alert('Could not post', getApiErrorMessage(error, 'The upload or post did not finish. Nothing was published — please try again.'));
    } finally { setBusy(false); }
  };

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='h3'>What are you showing?</Text>
      <View style={page.row}>
        {config.community_crafts.map((t) => (
          <TouchableOpacity key={t.id} style={[page.chip, craft === t.id && page.chipActive]} onPress={() => setCraft(t.id)}>
            <Text variant='small' color={craft === t.id ? theme.colors.white : theme.colors.text.primary}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Input label='Caption' value={text} onChangeText={setText} multiline numberOfLines={4} placeholder='What you made or fixed, materials, area you serve. No phone numbers or emails.' />
      <PhotoUploader onImageSelected={setPhotoUri} onImageRemoved={() => setPhotoUri(null)} />
      {!config.upload_intents_enabled ? (
        <View style={page.note}><Text variant='small'>Short video posting is not open yet. Photos and text work now; video will open here once Paytrume switches it on.</Text></View>
      ) : null}
      <Text variant='small' color={theme.colors.text.tertiary}>Posts can be hidden or removed by moderation. Contact stays in Paytrume messages so escrow protection applies when someone buys or books.</Text>
      <Button title='Post' onPress={submit} loading={busy} disabled={!craft || (text.trim().length < 5 && !photoUri)} />
    </ScrollView>
  );
};
