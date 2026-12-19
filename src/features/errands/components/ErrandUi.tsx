import { Check, Video } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import { generalSubscriptionLabel, type ErrandAccessPlan } from '../access';
import { useErrandsStore } from '../errands.store';
import type { ErrandStatus } from '../errands.types';

/** Label/value row used across the errand screens (same shape as rentals). */
export const InfoRow: React.FC<{ label: string; value: string; emphasised?: boolean }> = ({ label, value, emphasised }) => (
  <View style={styles.row}>
    <Text variant='body' color={theme.colors.text.secondary} style={styles.rowLabel}>
      {label}
    </Text>
    <Text variant='body' color={theme.colors.text.primary} style={[styles.rowValue, emphasised && styles.rowValueEmphasised]}>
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
 * Proof-photo slots.
 *
 * STAGED: tapping a slot marks it captured in local state only. Real
 * capture wires to expo-image-picker plus upload when the errands
 * backend lands — the flow rule is already enforced by the screens:
 * no proof, no completion (the done buttons stay disabled until every
 * required slot is set).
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

/**
 * Video proof slot (inspection video / operational video). Same staged
 * capture rule as PhotoSlotGrid: tapping toggles the local captured
 * state until real capture and upload land with the backend.
 */
export const VideoSlot: React.FC<{ label: string; hint: string; captured: boolean; onToggle: () => void }> = ({ label, hint, captured, onToggle }) => (
  <TouchableOpacity
    style={[styles.videoSlot, captured ? styles.photoSlotSet : styles.photoSlotEmpty]}
    onPress={onToggle}
    accessibilityRole='button'
    accessibilityLabel={`${label}${captured ? ', recorded' : ', tap to record'}`}
  >
    <Video size={20} color={captured ? theme.colors.white : theme.colors.text.tertiary} />
    <View style={styles.videoText}>
      <Text variant='body' color={captured ? theme.colors.white : theme.colors.text.primary}>
        {label}
      </Text>
      <Text variant='small' color={captured ? theme.colors.white : theme.colors.text.tertiary}>
        {captured ? 'Recorded' : hint}
      </Text>
    </View>
    {captured && <Check size={16} color={theme.colors.white} />}
  </TouchableOpacity>
);

const STATUS_LABELS: Record<ErrandStatus, string> = {
  open: 'OPEN',
  accepted: 'ACCEPTED',
  funded: 'IN ESCROW',
  running: 'RUNNING',
  awaiting_confirmation: 'AWAITING CONFIRMATION',
  completed: 'COMPLETED',
  disputed: 'DISPUTED',
};

/** Small status pill in Paytrume orange (never MOWA green). */
export const ErrandStatusChip: React.FC<{ status: ErrandStatus }> = ({ status }) => (
  <View style={styles.chip}>
    <Text variant='small' color={theme.colors.primary} style={styles.chipText}>
      {STATUS_LABELS[status]}
    </Text>
  </View>
);

/**
 * Subscription gate + plan picker.
 *
 * Errands are subscription-only on both sides (see access.ts). Until
 * the subscription backend lands, the plan stands in for the user's
 * general subscription status — the same staged pattern the rentals
 * build uses — so the gate can be exercised on a phone during review.
 * Choosing a plan here moves NO money.
 */
export const SubscriptionGate: React.FC = () => {
  const plan = useErrandsStore((s) => s.plan);
  const setPlan = useErrandsStore((s) => s.setPlan);
  const options: { id: ErrandAccessPlan; label: string }[] = [
    { id: 'none', label: 'No subscription' },
    { id: 'basic', label: 'Basic' },
    { id: 'higher', label: 'Higher tier' },
  ];
  return (
    <View style={cardStyle}>
      <Text variant='h3' style={styles.gateTitle}>
        Errands are subscription-only
      </Text>
      <Text variant='body' color={theme.colors.text.secondary}>
        The requester and the runner must both hold the general Paytrume subscription. {generalSubscriptionLabel()}. There is no separate
        errands subscription.
      </Text>
      <View style={styles.planRow}>
        {options.map((option) => {
          const active = plan === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              style={[styles.planChip, active ? styles.planChipActive : styles.planChipInactive]}
              onPress={() => setPlan(option.id)}
            >
              <Text variant='small' color={active ? theme.colors.white : theme.colors.text.primary}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text variant='small' color={theme.colors.text.tertiary}>
        Review only: this picker stands in for your subscription status until the subscription backend lands. It moves no money.
      </Text>
    </View>
  );
};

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
  videoSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 10,
    padding: 14,
  },
  videoText: { flex: 1, gap: 2 },
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primaryWithOpacity['15'],
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontWeight: '700', fontSize: 11 },
  gateTitle: { fontWeight: '700', marginBottom: 6 },
  planRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 8 },
  planChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  planChipActive: { backgroundColor: theme.colors.primary },
  planChipInactive: { backgroundColor: theme.colors.background.tertiary },
});
