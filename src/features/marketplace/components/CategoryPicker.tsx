import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { selectableIndustriesForKind } from '../marketplace.config';
import type { ListingKind, MarketplaceCategoryId, MarketplaceConfig } from '../marketplace.types';

/**
 * Two-step category picker driven by the server catalogue tree
 * (config.category_tree): pick an industry, then one of its
 * launch-enabled types. The `kind` prop keeps the two dashboard listing
 * forms honest — a product form only offers goods/both leaves, a
 * service form only service/both leaves. (SellerMarketplaceScreen keeps
 * its own unfiltered picker for store creation; this shared one is for
 * listing forms.)
 */
export const CategoryPicker: React.FC<{
  config: MarketplaceConfig;
  kind: ListingKind;
  value: MarketplaceCategoryId;
  onChange: (id: MarketplaceCategoryId) => void;
}> = ({ config, kind, value, onChange }) => {
  const industries = selectableIndustriesForKind(config, kind);
  const [industryId, setIndustryId] = useState<string | undefined>(
    () => industries.find((i) => i.types.some((t) => t.id === value))?.id ?? industries[0]?.id,
  );
  const activeIndustry = industries.find((i) => i.id === industryId) ?? industries[0];
  if (!activeIndustry) return null;
  return (
    <>
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
        Industry
      </Text>
      <View style={styles.chipsRow}>
        {industries.map((industry) => (
          <TouchableOpacity
            key={industry.id}
            style={[styles.chip, activeIndustry.id === industry.id && styles.chipActive]}
            onPress={() => {
              setIndustryId(industry.id);
              if (!industry.types.some((t) => t.id === value)) onChange(industry.types[0].id);
            }}
          >
            <Text variant='small' color={activeIndustry.id === industry.id ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
              {industry.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.fieldLabel}>
        Category type
      </Text>
      <View style={styles.chipsRow}>
        {activeIndustry.types.map((type) => (
          <TouchableOpacity key={type.id} style={[styles.chip, value === type.id && styles.chipActive]} onPress={() => onChange(type.id)}>
            <Text variant='small' color={value === type.id ? '#fff' : theme.colors.text.primary} style={styles.chipText}>
              {type.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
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
});
