import { Check } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';

/** Label/value row used across the rental screens, in the mockups' shape. */
export const InfoRow: React.FC<{ label: string; value: string; emphasised?: boolean; strikethroughValue?: string }> = ({
  label,
  value,
  emphasised,
  strikethroughValue,
}) => (
  <View style={styles.row}>
    <Text variant='body' color={theme.colors.text.secondary} style={styles.rowLabel}>
      {label}
    </Text>
    <Text variant='body' color={theme.colors.text.primary} style={[styles.rowValue, emphasised && styles.rowValueEmphasised]}>
      {strikethroughValue ? <Text style={styles.rowValueStruck}>{strikethroughValue} </Text> : null}
      {value}
    </Text>
  </View>
);

/** Checklist line with a Paytrume-orange tick when done. */
export const ChecklistItem: React.FC<{ label: string; done: boolean }> = ({ label, done }) => (
  <View style={styles.checkRow}>
    <View style={[styles.checkBox, done ? styles.checkBoxDone : styles.checkBoxPending]}>
      {done && <Check size={14} color={theme.colors.white} />}
    </View>
    <Text variant='body' color={done ? theme.colors.text.primary : theme.colors.text.tertiary}>
      {label}
    </Text>
  </View>
);

/**
 * Condition-photo slots (Front / Back / Side / Detail in the mockups).
 *
 * STAGED: tapping a slot marks it captured in local state only. Real
 * capture wires to expo-image-picker plus upload when the rentals backend
 * lands — the flow rule is already enforced by the screens: no photos,
 * no release (the confirm buttons stay disabled until every slot is set).
 */
export const PhotoSlotGrid: React.FC<{
  slots: string[];
  captured: Record<string, boolean>;
  onToggle: (slot: string) => void;
}> = ({ slots, captured, onToggle }) => (
  <View style={styles.photoGrid}>
    {slots.map((slot) => {
      const isSet = !!captured[slot];
      return (
        <TouchableOpacity
          key={slot}
          style={[styles.photoSlot, isSet ? styles.photoSlotSet : styles.photoSlotEmpty]}
          onPress={() => onToggle(slot)}
          accessibilityRole='button'
          accessibilityLabel={`${slot} photo${isSet ? ', added' : ', tap to add'}`}
        >
          <Text variant='small' color={isSet ? theme.colors.white : theme.colors.text.tertiary}>
            {slot}
          </Text>
          {isSet && <Check size={14} color={theme.colors.white} />}
        </TouchableOpacity>
      );
    })}
  </View>
);

/** Shared card container in Paytrume's off-white. */
export const cardStyle = {
  backgroundColor: theme.colors.background.modal, // #F6F2EE
  borderRadius: 12,
  padding: 16,
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 6,
    gap: 12,
  },
  rowLabel: { flexShrink: 1 },
  rowValue: { textAlign: 'right', flexShrink: 1 },
  rowValueEmphasised: { fontWeight: '700' },
  rowValueStruck: { textDecorationLine: 'line-through', color: theme.colors.text.tertiary },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxDone: { backgroundColor: theme.colors.primary },
  checkBoxPending: {
    backgroundColor: theme.colors.background.tertiary,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoSlot: {
    width: '47%',
    minHeight: 72,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 10,
  },
  photoSlotEmpty: {
    backgroundColor: theme.colors.background.tertiary,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
  },
  photoSlotSet: { backgroundColor: theme.colors.primary },
});
