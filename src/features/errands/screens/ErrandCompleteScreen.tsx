import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { useErrandsStore, useSelectedErrand } from '../errands.store';
import { emptyProof } from '../errands.types';
import { errandFeeSplit, goodsLeftoverNaira, ERRAND_COMMISSION_PERCENT } from '../pricing';
import { cardStyle, ChecklistItem, InfoRow } from '../components/ErrandUi';

/**
 * Completion and payment release.
 *
 * The requester checks the proof — receipt and photos, or the
 * inspection video, pictures and notes — and either confirms, which
 * releases the fee, or raises a problem, which opens a dispute and
 * freezes the fee until it is settled (a dispute freezes the clock
 * immediately, the rule everywhere in Paytrume).
 *
 * On release, from the shared pricing helpers:
 * - the runner receives the fee minus Paytrume's 20% commission
 *   (commission comes out of the runner's payment, decided
 *   2026-12-19; never out of the goods money);
 * - for shopping, the leftover goods money (prepaid estimate minus the
 *   receipt's actual spend) returns to the requester.
 *
 * If the requester does nothing inside the confirmation window — set
 * by the requester at posting time — the fee auto-releases, following
 * the Services auto-release pattern: silence means it went fine.
 *
 * NO REAL MONEY MOVEMENT: confirming here changes local state only.
 * The escrow release endpoints land with the errands backend; nothing
 * here calls Paystack, Stripe or any payment API.
 */
export const ErrandCompleteScreen: React.FC = () => {
  const router = useRouter();
  const errand = useSelectedErrand();
  const confirmRelease = useErrandsStore((s) => s.confirmRelease);
  const raiseDispute = useErrandsStore((s) => s.raiseDispute);
  const proof = useErrandsStore((s) => (errand ? s.proofByErrand[errand.id] ?? emptyProof() : emptyProof()));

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

  const split = errand.quotedFeeNaira !== null ? errandFeeSplit(errand.quotedFeeNaira) : null;
  const leftover = goodsLeftoverNaira(errand, proof.actualGoodsSpendNaira);
  const photoCount = Object.values(proof.photoSlots).filter(Boolean).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant='h3'>{errand.title}</Text>

      <View style={cardStyle}>
        <Text variant='h3' style={styles.cardTitle}>
          Proof from the runner
        </Text>
        {errand.type === 'shopping' && <ChecklistItem label='Receipt photographed' done={proof.receiptCaptured} />}
        {errand.type === 'shopping' && proof.actualGoodsSpendNaira !== null && (
          <InfoRow label='Actual spend (from the receipt)' value={formatNaira(proof.actualGoodsSpendNaira)} />
        )}
        <ChecklistItem label={`Photos captured (${photoCount})`} done={photoCount > 0} />
        {errand.type === 'inspection' && <ChecklistItem label='Inspection video' done={proof.inspectionVideoCaptured} />}
        {errand.inspectionNeedsOperationalVideo && (
          <ChecklistItem label='Operational video (device working)' done={proof.operationalVideoCaptured} />
        )}
        {errand.type === 'inspection' &&
          (errand.inspectionQuestions ?? []).map((question, i) => (
            <View key={i} style={styles.noteBlock}>
              <Text variant='body' style={styles.noteQuestion}>
                {i + 1}. {question}
              </Text>
              <Text variant='body' color={theme.colors.text.secondary}>
                {proof.notesByQuestion[i]?.trim() ? proof.notesByQuestion[i] : 'No note recorded'}
              </Text>
            </View>
          ))}
        {errand.type === 'other' && proof.completionNote.trim().length > 0 && (
          <Text variant='body' color={theme.colors.text.secondary}>
            {proof.completionNote}
          </Text>
        )}
      </View>

      {split && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            Release breakdown
          </Text>
          <InfoRow label='Errand fee (held in escrow)' value={formatNaira(split.feeNaira)} />
          <InfoRow label={`Paytrume commission (${ERRAND_COMMISSION_PERCENT}% of the fee, from the runner's payment)`} value={formatNaira(split.commissionNaira)} />
          <InfoRow label='Runner receives' value={formatNaira(split.runnerNetNaira)} emphasised />
          {errand.goodsEstimateNaira !== null && (
            <>
              <InfoRow label='Goods money prepaid' value={formatNaira(errand.goodsEstimateNaira)} />
              {leftover !== null && <InfoRow label='Leftover goods money back to the requester' value={formatNaira(leftover)} emphasised />}
            </>
          )}
          {errand.needsDelivery && <InfoRow label='Delivery (MOWA)' value='Paid by the poster' />}
        </View>
      )}

      {errand.status === 'awaiting_confirmation' && (
        <>
          <Text variant='body' color={theme.colors.text.secondary}>
            If the requester does nothing within the confirmation window ({errand.confirmationWindowHours} hours, set at posting), the fee
            auto-releases. Raising a problem freezes everything until it is settled.
          </Text>
          <Button
            title='Confirm and release the fee'
            onPress={() => confirmRelease(errand.id)}
          />
          <Button title='Raise a problem' variant='secondary' onPress={() => raiseDispute(errand.id)} style={styles.disputeButton} />
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.caption}>
            Review only: confirming changes state on this device. No money moves until the escrow endpoints land.
          </Text>
        </>
      )}

      {errand.status === 'completed' && (
        <View style={cardStyle}>
          <Text variant='body'>
            Confirmed. The runner receives {split ? formatNaira(split.runnerNetNaira) : 'the fee minus commission'}
            {leftover !== null ? `, and ${formatNaira(leftover)} of leftover goods money goes back to the requester` : ''}.
          </Text>
          <Button title='Back to errands' onPress={() => router.replace('/errands')} style={styles.cardButton} />
        </View>
      )}

      {errand.status === 'disputed' && (
        <View style={cardStyle}>
          <Text variant='body' color={theme.colors.state.error}>
            A problem was raised. The fee stays frozen and the confirmation clock is stopped until Paytrume support settles it from the
            proof record — receipts, photos and notes.
          </Text>
          <Button title='Back to errands' onPress={() => router.replace('/errands')} style={styles.cardButton} />
        </View>
      )}

      {(errand.status === 'open' || errand.status === 'accepted' || errand.status === 'funded' || errand.status === 'running') && (
        <Text variant='body' color={theme.colors.text.secondary}>
          This errand is not ready for release yet — the proof comes first, then confirmation.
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
  cardButton: { marginTop: 12 },
  disputeButton: { marginTop: 10 },
  caption: { textAlign: 'center' },
  noteBlock: { paddingVertical: 6, gap: 2 },
  noteQuestion: { fontWeight: '600' },
});
