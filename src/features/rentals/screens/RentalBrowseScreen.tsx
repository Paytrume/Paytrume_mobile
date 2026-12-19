import { useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { theme } from '@/theme';
import { depositCardLabel } from '../deposit';
import { EXAMPLE_RENTAL_ITEM, RENTAL_CATEGORIES } from '../rentals.config';
import type { RentalCategoryId } from '../rentals.types';
import { cardStyle } from '../components/RentalUi';

/**
 * Rentals — browse (mockup screen 1 of 7).
 *
 * Renters browse by category; every listing shows the daily price, the
 * available days, the owner's rating and the deposit up front, so the
 * full cost is visible before booking. Both sides must be
 * identity-verified (NIN plus video liveness) before any rental.
 *
 * STAGED: the listing shown is the mockups' example item; live listings
 * arrive with the rentals backend.
 */
export const RentalBrowseScreen: React.FC = () => {
  const router = useRouter();
  const [category, setCategory] = useState<RentalCategoryId>('tools');
  const item = EXAMPLE_RENTAL_ITEM;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.searchBox}>
        <Search size={18} color={theme.colors.text.tertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder='Search drills, chairs, speakers…'
          placeholderTextColor={theme.colors.text.tertiary}
        />
      </View>

      <View style={styles.chips}>
        {RENTAL_CATEGORIES.map((c) => {
          const active = c.id === category;
          return (
            <TouchableOpacity
              key={c.id}
              style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
              onPress={() => setCategory(c.id)}
            >
              <Text variant='small' color={active ? theme.colors.white : theme.colors.text.primary}>
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.itemCard} onPress={() => router.push('/rental-item')} accessibilityRole='button'>
        <View style={styles.photoPlaceholder}>
          <Text variant='small' color={theme.colors.text.tertiary}>
            Item photo
          </Text>
        </View>
        <Text variant='h3' style={styles.itemTitle}>
          {item.title}
        </Text>
        <Text variant='body' color={theme.colors.primary} style={styles.priceLine}>
          ₦{item.dailyPriceNaira.toLocaleString()} / day · example price
        </Text>
        <Text variant='small' color={theme.colors.text.secondary}>
          {depositCardLabel(item)}
        </Text>
        <Text variant='small' color={theme.colors.text.secondary}>
          {item.ownerCardLabel}
        </Text>
      </TouchableOpacity>

      <Button title='See rental plans' onPress={() => router.push('/rental-tiers')} style={styles.plansButton} />

      <Text variant='small' color={theme.colors.text.tertiary} style={styles.trustNote}>
        Both sides must be identity-verified (NIN plus video liveness) before any rental.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 16 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.background.modal,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 16, color: theme.colors.text.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  chipActive: { backgroundColor: theme.colors.primary },
  chipInactive: {
    backgroundColor: theme.colors.background.tertiary,
  },
  itemCard: { ...cardStyle, gap: 6 },
  photoPlaceholder: {
    height: 140,
    borderRadius: 10,
    backgroundColor: theme.colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  itemTitle: { fontWeight: '700' },
  priceLine: { fontWeight: '600' },
  plansButton: { marginTop: 4 },
  trustNote: { textAlign: 'center', paddingHorizontal: 8 },
});
