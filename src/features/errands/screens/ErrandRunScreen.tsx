import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { useErrandsStore, useSelectedErrand } from '../errands.store';
import { emptyProof } from '../errands.types';
import { startRunnerTracking } from '../runner-tracking';
import { cardStyle, ChecklistItem, InfoRow, PhotoSlotGrid, VideoSlot } from '../components/ErrandUi';

/**
 * Running the errand — with proof.
 *
 * Proof is part of the flow, not paperwork: no proof, no completion —
 * the "Mark errand done" button stays disabled until every required
 * piece for the errand type is captured:
 *
 * - Shopping: the receipt photo (mandatory — it proves what was spent
 *   and what was bought) plus a photo of the items, and the actual
 *   spend read off the receipt, so the leftover goods money can come
 *   back to the requester.
 * - Pickup: a photo of the item at collection, and a condition
 *   close-up.
 * - Inspection: video and pictures, plus notes answering each of the
 *   requester's questions. For electronics or similar devices an
 *   operational video showing the device working is also required
 *   (decided 2026-12-19).
 *
 * If the errand produces something that must reach the requester, the
 * delivery leg runs as a MOWA gig, paid for by the poster — shown
 * here, never charged here.
 *
 * STAGED: capture slots toggle local state only (see ErrandUi) until
 * real capture and upload land with the errands backend.
 */
export const ErrandRunScreen: React.FC = () => {
  const router = useRouter();
  const errand = useSelectedErrand();
  const startErrand = useErrandsStore((s) => s.startErrand);
  const submitProof = useErrandsStore((s) => s.submitProof);
  const proof = useErrandsStore((s) => (errand ? s.proofByErrand[errand.id] ?? emptyProof() : emptyProof()));
  const updateProof = useErrandsStore((s) => s.updateProof);

  useEffect(() => {
    if (errand && errand.status === 'funded') {
      startErrand(errand.id);
    }
  }, [errand, startErrand]);

  // Live runner tracking (2026-12-21, modelled on MOWA's live-gig
  // rule): while this errand is running, the phone's GPS is watched
  // and the latest fix kept on record for the errand (see
  // runner-tracking.ts). If location is denied or unavailable, the
  // errand PAUSES — the warning below shows and the errand cannot be
  // marked done — until location is back, exactly like MOWA's gig
  // pause. Tracking stops the moment the errand leaves `running`:
  // the cleanup removes the watch, and nothing is collected before
  // the errand starts, after it ends, or in the background.
  const [locationOff, setLocationOff] = useState(false);
  const [locationRetry, setLocationRetry] = useState(0);
  const runningErrandId = errand && errand.status === 'running' ? errand.id : null;
  useEffect(() => {
    if (!runningErrandId) return;
    let cancelled = false;
    let subscription: { remove: () => void } | null = null;
    void startRunnerTracking(runningErrandId, () => {
      if (!cancelled) setLocationOff(true);
    }).then((sub) => {
      if (cancelled) {
        sub?.remove();
        return;
      }
      subscription = sub;
      if (sub) setLocationOff(false);
    });
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [runningErrandId, locationRetry]);

  if (!errand) {
    return (
      <View style={styles.emptyContainer}>
        <Text variant='body' color={theme.colors.text.secondary}>
          No errand selected. Pick one from the errands browse or the dashboard map.
        </Text>
        <Button title='Browse errands' onPress={() => router.replace('/errands')} style={styles.emptyButton} />
      </View>
    );
  }

  const togglePhoto = (slot: string) => updateProof(errand.id, { photoSlots: { ...proof.photoSlots, [slot]: !proof.photoSlots[slot] } });

  const photoSlotsForType: string[] =
    errand.type === 'shopping'
      ? ['Items bought']
      : errand.type === 'pickup'
        ? ['Item at collection', 'Condition close-up']
        : errand.type === 'inspection'
          ? ['Item — front', 'Item — detail']
          : ['Proof photo'];

  const photosDone = photoSlotsForType.every((slot) => proof.photoSlots[slot]);
  const receiptDone = errand.type !== 'shopping' || proof.receiptCaptured;
  const spendDone =
    errand.type !== 'shopping' || (proof.actualGoodsSpendNaira !== null && proof.actualGoodsSpendNaira >= 0);
  const videoDone = errand.type !== 'inspection' || proof.inspectionVideoCaptured;
  const operationalDone = !errand.inspectionNeedsOperationalVideo || proof.operationalVideoCaptured;
  const questions = errand.inspectionQuestions ?? [];
  const notesDone =
    errand.type !== 'inspection' || questions.every((_, i) => (proof.notesByQuestion[i] ?? '').trim().length > 0);
  const proofComplete = photosDone && receiptDone && spendDone && videoDone && operationalDone && notesDone;

  const handleDone = () => {
    submitProof(errand.id);
    router.push('/errand-complete');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant='h3'>{errand.title}</Text>
      <Text variant='body' color={theme.colors.text.secondary}>
        Run window: {errand.runWindowHours} hours, set by the requester. Capture the proof as you go — the errand cannot be marked done
        without it.
      </Text>

      {locationOff && errand.status === 'running' && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            This errand is paused — location is off
          </Text>
          <Text variant='body' color={theme.colors.text.secondary}>
            While you run an errand, Paytrume follows your location so the person who posted it can see it is on its way. Turn location
            on and allow Paytrume to use it, then tap below. The errand resumes when location is back — and location is only collected
            while the errand is running.
          </Text>
          <Button title='Turn location on' onPress={() => setLocationRetry((n) => n + 1)} style={styles.emptyButton} />
        </View>
      )}

      {errand.type === 'shopping' && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            Receipt — mandatory
          </Text>
          <Text variant='body' color={theme.colors.text.secondary}>
            Photograph the receipt and the items. The receipt proves what was spent; any leftover from the prepaid{' '}
            {errand.goodsEstimateNaira !== null ? formatNaira(errand.goodsEstimateNaira) : 'goods money'} comes back to the requester.
          </Text>
          <View style={styles.slotBlock}>
            <PhotoSlotGrid slots={['Receipt']} captured={{ Receipt: proof.receiptCaptured }} onToggle={() => updateProof(errand.id, { receiptCaptured: !proof.receiptCaptured })} />
          </View>
          <Input
            label='Actual spend from the receipt (₦)'
            value={proof.actualGoodsSpendNaira === null ? '' : String(proof.actualGoodsSpendNaira)}
            onChangeText={(text) => {
              const value = parseInt(text.replace(/[^0-9]/g, ''), 10);
              updateProof(errand.id, { actualGoodsSpendNaira: Number.isFinite(value) ? value : null });
            }}
            placeholder='e.g. 41500'
            keyboardType='numeric'
          />
          <View style={styles.slotBlock}>
            <PhotoSlotGrid slots={photoSlotsForType} captured={proof.photoSlots} onToggle={togglePhoto} />
          </View>
        </View>
      )}

      {errand.type === 'pickup' && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            At collection
          </Text>
          <Text variant='body' color={theme.colors.text.secondary}>
            Photograph the item as it is handed over, so there is a record of what was collected and its condition.
          </Text>
          <View style={styles.slotBlock}>
            <PhotoSlotGrid slots={photoSlotsForType} captured={proof.photoSlots} onToggle={togglePhoto} />
          </View>
        </View>
      )}

      {errand.type === 'inspection' && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            Inspection report
          </Text>
          {errand.inspectionSubject && <InfoRow label='What' value={errand.inspectionSubject} />}
          <View style={styles.slotBlock}>
            <VideoSlot
              label='Inspection video'
              hint='Walk around the item on video'
              captured={proof.inspectionVideoCaptured}
              onToggle={() => updateProof(errand.id, { inspectionVideoCaptured: !proof.inspectionVideoCaptured })}
            />
          </View>
          {errand.inspectionNeedsOperationalVideo && (
            <View style={styles.slotBlock}>
              <VideoSlot
                label='Operational video — required'
                hint='Show the device switched on and working'
                captured={proof.operationalVideoCaptured}
                onToggle={() => updateProof(errand.id, { operationalVideoCaptured: !proof.operationalVideoCaptured })}
              />
            </View>
          )}
          <View style={styles.slotBlock}>
            <PhotoSlotGrid slots={photoSlotsForType} captured={proof.photoSlots} onToggle={togglePhoto} />
          </View>
          {questions.map((question, i) => (
            <Input
              key={i}
              label={`${i + 1}. ${question}`}
              value={proof.notesByQuestion[i] ?? ''}
              onChangeText={(text) => updateProof(errand.id, { notesByQuestion: { ...proof.notesByQuestion, [i]: text } })}
              placeholder='Your note on this question'
              multiline
              numberOfLines={2}
              textAlignVertical='top'
            />
          ))}
        </View>
      )}

      {errand.type === 'other' && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            Proof
          </Text>
          <View style={styles.slotBlock}>
            <PhotoSlotGrid slots={photoSlotsForType} captured={proof.photoSlots} onToggle={togglePhoto} />
          </View>
          <Input
            label='Completion note'
            value={proof.completionNote}
            onChangeText={(text) => updateProof(errand.id, { completionNote: text })}
            placeholder='What was done'
            multiline
            numberOfLines={2}
            textAlignVertical='top'
          />
        </View>
      )}

      {errand.needsDelivery && (
        <View style={cardStyle}>
          <Text variant='body' color={theme.colors.text.secondary}>
            Delivery back to the requester runs through MOWA, like a Shop order. The poster pays the delivery fee — it is never taken from
            your errand fee.
          </Text>
        </View>
      )}

      <View style={cardStyle}>
        <Text variant='h3' style={styles.cardTitle}>
          Proof checklist
        </Text>
        {errand.type === 'shopping' && <ChecklistItem label='Receipt photographed' done={proof.receiptCaptured} />}
        {errand.type === 'shopping' && <ChecklistItem label='Actual spend entered from the receipt' done={spendDone} />}
        <ChecklistItem label={errand.type === 'inspection' ? 'Pictures taken' : 'Photos captured'} done={photosDone} />
        {errand.type === 'inspection' && <ChecklistItem label='Inspection video recorded' done={proof.inspectionVideoCaptured} />}
        {errand.inspectionNeedsOperationalVideo && (
          <ChecklistItem label='Operational video recorded (device working)' done={proof.operationalVideoCaptured} />
        )}
        {errand.type === 'inspection' && <ChecklistItem label='Notes answer every requester question' done={notesDone} />}
      </View>

      <Button title='Mark errand done' onPress={handleDone} disabled={!proofComplete || locationOff} />
      {!proofComplete && (
        <Text variant='small' color={theme.colors.text.tertiary} style={styles.caption}>
          No proof, no completion — finish the checklist above first.
        </Text>
      )}
      {proofComplete && locationOff && (
        <Text variant='small' color={theme.colors.text.tertiary} style={styles.caption}>
          This errand is paused while location is off — turn location back on to finish it.
        </Text>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 16, gap: 14 },
  emptyContainer: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: theme.colors.background.primary },
  emptyButton: { marginTop: 8 },
  cardTitle: { fontWeight: '700', marginBottom: 8 },
  slotBlock: { marginVertical: 10 },
  caption: { textAlign: 'center' },
});
