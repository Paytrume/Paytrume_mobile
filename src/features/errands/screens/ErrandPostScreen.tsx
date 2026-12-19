import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { canUseErrands } from '../access';
import { ERRAND_TYPES, PILOT_AREA_CENTER } from '../errands.config';
import { useErrandsStore } from '../errands.store';
import type { Errand, ErrandTypeId } from '../errands.types';
import { SubscriptionGate } from '../components/ErrandUi';

/**
 * Post an errand.
 *
 * The requester picks the type, describes the task, and — per type —
 * attaches the shopping list or the inspection questions. For shopping,
 * the requester also prepays an estimated goods amount into Paytrume
 * (decided 2026-12-19, sketch Option A); the goods money stays separate
 * from the errand fee, the receipt is mandatory, and any leftover comes
 * back on completion.
 *
 * The time limit is set HERE, by the requester, at posting time
 * (decided 2026-12-19): how long the errand runs and how long the
 * confirmation window lasts before auto-release. The runner never sets
 * it.
 *
 * The Paytrume card is a LATER PHASE ONLY: nothing here issues a card,
 * shows card numbers, or builds a card flow. For now the prepaid goods
 * money is held by Paytrume the same way the fee is.
 *
 * STAGED: posting saves to local state only. No backend endpoint is
 * called (errands endpoints do not exist yet) and no money moves.
 */
export const ErrandPostScreen: React.FC = () => {
  const router = useRouter();
  const plan = useErrandsStore((s) => s.plan);
  const postErrand = useErrandsStore((s) => s.postErrand);
  const subscribed = canUseErrands(plan);

  const [type, setType] = useState<ErrandTypeId>('shopping');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [areaLabel, setAreaLabel] = useState('');
  const [shoppingListText, setShoppingListText] = useState('');
  const [goodsEstimateText, setGoodsEstimateText] = useState('');
  const [inspectionSubject, setInspectionSubject] = useState('');
  const [questionsText, setQuestionsText] = useState('');
  const [needsOperationalVideo, setNeedsOperationalVideo] = useState(false);
  const [runWindowHours, setRunWindowHours] = useState('6');
  const [confirmationWindowHours, setConfirmationWindowHours] = useState('24');
  const [needsDelivery, setNeedsDelivery] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lines = (text: string): string[] =>
    text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

  const handlePost = () => {
    if (!subscribed) {
      setError('Errands are subscription-only. Choose a plan above to review the flow.');
      return;
    }
    if (title.trim().length === 0 || description.trim().length === 0) {
      setError('Give the errand a title and a plain description of what needs doing.');
      return;
    }
    const runHours = parseInt(runWindowHours, 10);
    const confirmHours = parseInt(confirmationWindowHours, 10);
    if (!Number.isFinite(runHours) || runHours <= 0 || !Number.isFinite(confirmHours) || confirmHours <= 0) {
      setError('Set the run window and the confirmation window in hours — you set the time limit, not the runner.');
      return;
    }
    const goodsEstimate = goodsEstimateText.trim() === '' ? null : parseInt(goodsEstimateText.replace(/[^0-9]/g, ''), 10);
    if (type === 'shopping' && (goodsEstimate === null || !Number.isFinite(goodsEstimate) || goodsEstimate <= 0)) {
      setError('For a shopping errand, add the estimated goods amount you will prepay into Paytrume.');
      return;
    }

    const errand: Errand = {
      id: `errand-${Date.now()}`,
      type,
      title: title.trim(),
      description: description.trim(),
      areaLabel: areaLabel.trim() === '' ? 'Lagos Island' : areaLabel.trim(),
      // Staged: new posts pin at the pilot-area centre until live
      // location and server-side errands land.
      coordinate: PILOT_AREA_CENTER,
      isExample: false,
      requesterLabel: 'You · posted just now',
      shoppingList: type === 'shopping' ? lines(shoppingListText) : undefined,
      inspectionSubject: type === 'inspection' ? inspectionSubject.trim() : undefined,
      inspectionQuestions: type === 'inspection' ? lines(questionsText) : undefined,
      inspectionNeedsOperationalVideo: type === 'inspection' ? needsOperationalVideo : undefined,
      goodsEstimateNaira: type === 'shopping' ? goodsEstimate : null,
      quotedFeeNaira: null,
      runWindowHours: runHours,
      confirmationWindowHours: confirmHours,
      needsDelivery,
      status: 'open',
      postedByMe: true,
    };
    postErrand(errand);
    router.replace('/errand-detail');
  };

  const windowChips = (value: string, setValue: (v: string) => void) => (
    <View style={styles.chipRow}>
      {['4', '6', '12', '24', '48'].map((h) => {
        const active = value === h;
        return (
          <TouchableOpacity key={h} style={[styles.chip, active ? styles.chipActive : styles.chipInactive]} onPress={() => setValue(h)}>
            <Text variant='small' color={active ? theme.colors.white : theme.colors.text.primary}>
              {h}h
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!subscribed && <SubscriptionGate />}

      <Text variant='body' color={theme.colors.text.secondary}>
        Describe the task in plain words. A runner picks it up, quotes a fee, and nothing is charged until you accept the quote.
      </Text>

      <View style={styles.chipRow}>
        {ERRAND_TYPES.map((t) => {
          const active = type === t.id;
          return (
            <TouchableOpacity key={t.id} style={[styles.chip, active ? styles.chipActive : styles.chipInactive]} onPress={() => setType(t.id)}>
              <Text variant='small' color={active ? theme.colors.white : theme.colors.text.primary}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Input label='Title' value={title} onChangeText={setTitle} placeholder='e.g. Weekly groceries from the market' />
      <Input
        label='What needs doing'
        value={description}
        onChangeText={setDescription}
        placeholder='Describe the task plainly — where, what, and anything the runner must know'
        multiline
        numberOfLines={4}
        textAlignVertical='top'
      />
      <Input label='Location or area' value={areaLabel} onChangeText={setAreaLabel} placeholder='e.g. Marina, Lagos Island' />

      {type === 'shopping' && (
        <>
          <Text variant='body' style={styles.fieldLabel}>
            Shopping list — one item per line, with quantities
          </Text>
          <TextInput
            style={styles.textArea}
            value={shoppingListText}
            onChangeText={setShoppingListText}
            placeholder={'Rice — 5kg bag\nTomatoes — 1 paint bucket'}
            placeholderTextColor={theme.colors.text.tertiary}
            multiline
            numberOfLines={5}
            textAlignVertical='top'
          />
          <Input
            label='Estimated goods money you will prepay (₦)'
            value={goodsEstimateText}
            onChangeText={setGoodsEstimateText}
            placeholder='e.g. 45000'
            keyboardType='numeric'
          />
          <Text variant='small' color={theme.colors.text.secondary}>
            You prepay this estimate into Paytrume, separate from the errand fee. The receipt proves the actual spend and any leftover comes
            back to you on completion.
            {goodsEstimateText.trim() !== '' && Number.isFinite(parseInt(goodsEstimateText, 10))
              ? ` Estimate: ${formatNaira(parseInt(goodsEstimateText.replace(/[^0-9]/g, ''), 10) || 0)}.`
              : ''}
          </Text>
        </>
      )}

      {type === 'inspection' && (
        <>
          <Input label='What is being inspected' value={inspectionSubject} onChangeText={setInspectionSubject} placeholder='e.g. Used 2.5kVA generator' />
          <Text variant='body' style={styles.fieldLabel}>
            Your questions — one per line. The runner answers each one with notes, backed by video and pictures
          </Text>
          <TextInput
            style={styles.textArea}
            value={questionsText}
            onChangeText={setQuestionsText}
            placeholder={'Does it start on the first pull?\nAny oil leaks or smoke?'}
            placeholderTextColor={theme.colors.text.tertiary}
            multiline
            numberOfLines={4}
            textAlignVertical='top'
          />
          <TouchableOpacity style={styles.toggleRow} onPress={() => setNeedsOperationalVideo(!needsOperationalVideo)} accessibilityRole='switch' accessibilityState={{ checked: needsOperationalVideo }}>
            <View style={[styles.toggleBox, needsOperationalVideo && styles.toggleBoxOn]} />
            <Text variant='body' style={styles.toggleLabel}>
              It is an electronic or similar device — an operational video (showing it working) is required
            </Text>
          </TouchableOpacity>
        </>
      )}

      <Text variant='body' style={styles.fieldLabel}>
        Run window — how long the errand may take (you set this, not the runner)
      </Text>
      {windowChips(runWindowHours, setRunWindowHours)}
      <Input label='Run window (hours)' value={runWindowHours} onChangeText={setRunWindowHours} keyboardType='numeric' />

      <Text variant='body' style={styles.fieldLabel}>
        Confirmation window — how long you have to confirm after proof, before the fee auto-releases
      </Text>
      {windowChips(confirmationWindowHours, setConfirmationWindowHours)}
      <Input label='Confirmation window (hours)' value={confirmationWindowHours} onChangeText={setConfirmationWindowHours} keyboardType='numeric' />

      <TouchableOpacity style={styles.toggleRow} onPress={() => setNeedsDelivery(!needsDelivery)} accessibilityRole='switch' accessibilityState={{ checked: needsDelivery }}>
        <View style={[styles.toggleBox, needsDelivery && styles.toggleBoxOn]} />
        <Text variant='body' style={styles.toggleLabel}>
          The result needs delivering to me — MOWA handles the delivery and I pay for it
        </Text>
      </TouchableOpacity>

      {error !== null && (
        <Text variant='body' color={theme.colors.state.error}>
          {error}
        </Text>
      )}

      <Button title='Post errand' onPress={handlePost} />
      <Text variant='small' color={theme.colors.text.tertiary} style={styles.caption}>
        Posting moves no money. The fee is only held after you accept a runner's quote.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  chipActive: { backgroundColor: theme.colors.primary },
  chipInactive: { backgroundColor: theme.colors.background.tertiary },
  fieldLabel: { fontWeight: '600', marginTop: 4 },
  textArea: {
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: theme.colors.text.primary,
    backgroundColor: theme.colors.background.primary,
    minHeight: 110,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 },
  toggleBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.colors.border.medium,
    backgroundColor: theme.colors.background.tertiary,
    marginTop: 2,
  },
  toggleBoxOn: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  toggleLabel: { flex: 1 },
  caption: { textAlign: 'center' },
});
