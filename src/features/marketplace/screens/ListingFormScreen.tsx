import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MultiPhotoUploader } from '@/components/ui/PhotoUploader';
import { theme } from '@/theme';
import { uploadMultipleImagesToCloudinary } from '@/utils/cloudinary';
import { createListing, fetchMyStore } from '../marketplace.api';
import { CategoryPicker } from '../components/CategoryPicker';
import { enabledCategoryTypes } from '../marketplace.config';
import { useMarketplaceStore } from '../marketplace.store';
import { MAX_LISTING_PHOTOS, MIN_LISTING_PHOTOS, type ListingKind, type MarketplaceCategoryId, type MarketplaceStore, type PriceModel } from '../marketplace.types';

const PRICE_MODEL_OPTIONS: { id: PriceModel; label: string; hint: string }[] = [
  { id: 'quote', label: 'Get quotes', hint: 'Customers ask you for a price first — best for most trades.' },
  { id: 'fixed', label: 'Fixed price', hint: 'One set price for the whole job.' },
  { id: 'hourly', label: 'Hourly', hint: 'A set price per hour of work.' },
];

/**
 * Dashboard listing form (Anthony, 2026-12-08) — opened from the home
 * screen's "List a Product" / "List a Service" actions. Both kinds post
 * to the SAME marketplace listing endpoint the seller screen uses; the
 * kind only changes which categories are offered and which price fields
 * apply. The photos (at least five — Anthony, 2026-12-21) go through
 * the existing Cloudinary upload path, which fails closed (a clear
 * error) when uploads are not configured.
 *
 * A listing belongs to the seller's store — with no store yet, the form
 * says so and sends the seller to store creation first.
 */
export const ListingFormScreen: React.FC<{ kind: ListingKind }> = ({ kind }) => {
  const router = useRouter();
  const config = useMarketplaceStore((s) => s.config);
  const loadConfig = useMarketplaceStore((s) => s.loadConfig);
  const isService = kind === 'service';

  const [store, setStore] = useState<MarketplaceStore | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notConfigured, setNotConfigured] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MarketplaceCategoryId>('');
  const [priceModel, setPriceModel] = useState<PriceModel>('quote');
  const [price, setPrice] = useState('');
  const [prep, setPrep] = useState('');
  const [availability, setAvailability] = useState('');
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      loadConfig();
      try {
        const myStore = await fetchMyStore();
        if (!active) return;
        setStore(myStore);
      } catch (error) {
        if (active && error instanceof Error && error.name === 'MarketplaceNotConfiguredError') setNotConfigured(true);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Default the category to the first selectable leaf for this kind once
  // the server config (or the offline fallback) is available.
  useEffect(() => {
    if (!category) {
      const first = enabledCategoryTypes(config).find((t) => (isService ? t.kind === 'service' || t.kind === 'both' : t.kind === 'goods' || t.kind === 'both'));
      if (first) setCategory(first.id);
    }
  }, [config, category, isService]);

  const handleSubmit = async () => {
    if (!store) return;
    if (!name.trim()) {
      Alert.alert(isService ? 'Service name needed' : 'Product name needed', isService ? 'Give the service a name customers will recognise.' : 'Give the product a name buyers will recognise.');
      return;
    }
    // Minimum photos rule (Anthony, 2026-12-21): a listing cannot be
    // published with fewer than five photos. Checked before any upload
    // or submit work runs.
    if (photoUris.length < MIN_LISTING_PHOTOS) {
      Alert.alert('Add at least 5 photos', `Listings need at least ${MIN_LISTING_PHOTOS} photos so buyers can see what they are paying for. You have added ${photoUris.length}.`);
      return;
    }
    if (!category) {
      Alert.alert('Category needed', 'Pick the category that fits best.');
      return;
    }
    const priceNumber = Number(price.replace(/[^0-9.]/g, ''));
    if (isService && priceModel !== 'quote' && (!priceNumber || priceNumber <= 0)) {
      Alert.alert('Price needed', priceModel === 'hourly' ? 'Enter your hourly rate in naira.' : 'Enter the fixed price for this service in naira.');
      return;
    }
    if (!isService && (!priceNumber || priceNumber <= 0)) {
      Alert.alert('Price needed', 'Enter the price in naira.');
      return;
    }
    setIsSubmitting(true);
    try {
      // Every photo goes through the existing Cloudinary upload path.
      // Throws (fail closed) when uploads are not configured — the
      // error is shown to the seller, never silently swallowed.
      const images = await uploadMultipleImagesToCloudinary(photoUris);
      await createListing({
        store_id: store._id,
        name: name.trim(),
        description: description.trim() || undefined,
        kind,
        price_model: isService ? priceModel : 'fixed',
        price: isService && priceModel === 'quote' ? undefined : priceNumber,
        // `image` stays the cover (first photo) for the backend's
        // existing single-image field; `images` carries the full set.
        image: images[0],
        images,
        category,
        prep_time_minutes: !isService && prep ? Number(prep) : undefined,
        availability_note: isService && availability.trim() ? availability.trim() : undefined,
      });
      Alert.alert(
        isService ? 'Service listed' : 'Product listed',
        store.status === 'approved'
          ? 'It is now live on the marketplace.'
          : 'Saved to your store. It goes live on the marketplace once your store is approved.',
        [{ text: 'Done', onPress: () => router.back() }],
      );
    } catch (error) {
      Alert.alert('Could not list', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  if (notConfigured) {
    return (
      <View style={styles.centered}>
        <Text variant='h3' style={styles.centeredTitle}>
          Shop coming soon
        </Text>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
          Listing opens with the {config.city} pilot. Check back shortly.
        </Text>
      </View>
    );
  }

  if (!store) {
    return (
      <View style={styles.centered}>
        <Text variant='h3' style={styles.centeredTitle}>
          Open your store first
        </Text>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.centeredBody}>
          Listings live on your marketplace store. Create your store once, then you can list products and services right from the dashboard.
        </Text>
        <Button title='Create my store' onPress={() => router.push('/marketplace-seller')} style={styles.centeredButton} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant='body' color={theme.colors.text.secondary} style={styles.intro}>
        {isService
          ? 'List work you can be booked for. It appears on the marketplace under your store right away — booking with escrow payment opens with the services launch.'
          : 'List a product on your store in the marketplace. Buyers pay into escrow; you are only asked to prepare an order after the money is held.'}
      </Text>

      <Input label={isService ? 'Service name' : 'Product name'} value={name} onChangeText={setName} placeholder={isService ? 'e.g. Plumbing repairs & installations' : 'e.g. Jollof rice with chicken'} />
      <CategoryPicker config={config} kind={kind} value={category} onChange={setCategory} />

      {isService && (
        <>
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
            How do you charge?
          </Text>
          <View style={styles.chipsRow}>
            {PRICE_MODEL_OPTIONS.map((option) => (
              <TouchableOpacity key={option.id} style={[styles.chip, priceModel === option.id && styles.chipActive]} onPress={() => setPriceModel(option.id)}>
                <Text variant='small' color={priceModel === option.id ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text variant='small' color={theme.colors.text.tertiary}>
            {PRICE_MODEL_OPTIONS.find((o) => o.id === priceModel)?.hint}
          </Text>
        </>
      )}

      {(!isService || priceModel !== 'quote') && (
        <Input
          label={isService ? (priceModel === 'hourly' ? 'Hourly rate (₦)' : 'Price (₦)') : 'Price (₦)'}
          value={price}
          onChangeText={setPrice}
          placeholder='e.g. 4500'
          keyboardType='numeric'
        />
      )}

      {!isService && <Input label='Preparation time (minutes)' value={prep} onChangeText={setPrep} placeholder='e.g. 30' keyboardType='numeric' />}
      {isService && <Input label='Availability (optional)' value={availability} onChangeText={setAvailability} placeholder='e.g. Weekdays, Lagos Island & Lekki' />}
      <Input label='Description' value={description} onChangeText={setDescription} placeholder={isService ? 'What the job covers, what is included, etc.' : 'What it is, portion size, etc.'} />

      <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
        Photos {isService ? '(of your past work)' : ''} — at least {MIN_LISTING_PHOTOS} required
      </Text>
      <MultiPhotoUploader photos={photoUris} onPhotosChange={setPhotoUris} minPhotos={MIN_LISTING_PHOTOS} maxPhotos={MAX_LISTING_PHOTOS} />

      <Button
        title={isSubmitting ? 'Listing...' : isService ? 'List service' : 'List product'}
        onPress={handleSubmit}
        loading={isSubmitting}
        disabled={isSubmitting}
        style={styles.submitButton}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  intro: {
    lineHeight: 21,
  },
  fieldLabel: {
    fontWeight: '600',
    marginBottom: -4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: theme.colors.background.secondary,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontWeight: '600',
  },
  submitButton: {
    marginTop: 8,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  centeredTitle: {
    textAlign: 'center',
  },
  centeredBody: {
    textAlign: 'center',
    lineHeight: 21,
  },
  centeredButton: {
    marginTop: 8,
    alignSelf: 'stretch',
  },
});
