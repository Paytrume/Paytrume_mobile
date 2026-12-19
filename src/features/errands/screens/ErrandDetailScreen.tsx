import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatNaira } from '../../marketplace/marketplace.config';
import { theme } from '@/theme';
import { canUseErrands } from '../access';
import { errandTypeLabel } from '../errands.config';
import { useErrandsStore, useSelectedErrand } from '../errands.store';
import { errandFeeSplit, ERRAND_COMMISSION_PERCENT } from '../pricing';
import { cardStyle, ErrandStatusChip, InfoRow, SubscriptionGate } from '../components/ErrandUi';

/**
 * Errand detail — the accepted-errand screen.
 *
 * One screen carries the errand from open to funded, in the sketch's
 * order: a runner picks it up (first-come for simple errands), quotes a
 * fee (quote-first, same default as Services), and the requester
 * accepts — only then is the hold taken: the accepted fee plus, for
 * shopping, the prepaid goods money, kept separate. The hold is never
 * open-ended because the accepted quote fixes the fee first.
 *
 * Paytrume's commission is 20% of the errand fee, taken from the
 * runner's payment at release (decided 2026-12-19) — the split is
 * shown here from the shared pricing helper so what the runner will
 * receive is never a surprise. If the errand needs delivery, MOWA
 * handles it and the poster pays.
 *
 * STAGED: accept, quote and fund are local state changes only. No
 * backend endpoint is called (none exists yet) and no money moves.
 */
export const ErrandDetailScreen: React.FC = () => {
  const router = useRouter();
  const errand = useSelectedErrand();
  const plan = useErrandsStore((s) => s.plan);
  const acceptErrand = useErrandsStore((s) => s.acceptErrand);
  const setQuote = useErrandsStore((s) => s.setQuote);
  const fundErrand = useErrandsStore((s) => s.fundErrand);
  const [quoteText, setQuoteText] = useState('');
  const [error, setError] = useState<string | null>(null);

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

  const subscribed = canUseErrands(plan);
  const split = errand.quotedFeeNaira !== null ? errandFeeSplit(errand.quotedFeeNaira) : null;

  const handleAccept = () => {
    if (!subscribed) {
      setError('Running errands is subscription-only. Choose a plan below to review the flow.');
      return;
    }
    setError(null);
    acceptErrand(errand.id);
  };

  const handleQuote = () => {
    const fee = parseInt(quoteText.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(fee) || fee <= 0) {
      setError('Enter the fee you are quoting for this errand.');
      return;
    }
    setError(null);
    setQuote(errand.id, fee);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text variant='small' color={theme.colors.primary} style={styles.typeLabel}>
          {errandTypeLabel(errand.type)}
          {errand.isExample ? ' · example' : ''}
        </Text>
        <ErrandStatusChip status={errand.status} />
      </View>
      <Text variant='h2'>{errand.title}</Text>
      <Text variant='body' color={theme.colors.text.secondary}>
        {errand.description}
      </Text>
      <Text variant='small' color={theme.colors.text.secondary}>
        {errand.requesterLabel}
      </Text>

      <View style={cardStyle}>
        <InfoRow label='Area' value={errand.areaLabel} />
        <InfoRow label='Run window (set by the requester)' value={`${errand.runWindowHours} hours`} />
        <InfoRow label='Confirmation window (set by the requester)' value={`${errand.confirmationWindowHours} hours`} />
        <InfoRow
          label='Delivery'
          value={errand.needsDelivery ? 'Via MOWA — the poster pays' : 'No delivery needed'}
        />
        {errand.goodsEstimateNaira !== null && (
          <InfoRow label='Goods money prepaid by the requester' value={formatNaira(errand.goodsEstimateNaira)} />
        )}
      </View>

      {errand.shoppingList && errand.shoppingList.length > 0 && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            Shopping list
          </Text>
          {errand.shoppingList.map((item) => (
            <Text key={item} variant='body' color={theme.colors.text.secondary}>
              • {item}
            </Text>
          ))}
        </View>
      )}

      {errand.type === 'inspection' && (
        <View style={cardStyle}>
          <Text variant='h3' style={styles.cardTitle}>
            Inspection
          </Text>
          {errand.inspectionSubject && <InfoRow label='What' value={errand.inspectionSubject} />}
          {errand.inspectionNeedsOperationalVideo && (
            <Text variant='body' color={theme.colors.text.secondary}>
              This is an electronic or similar device: the report must include an operational video showing it working.
            </Text>
          )}
          {errand.inspectionQuestions && errand.inspectionQuestions.length > 0 && (
            <>
              <Text variant='body' style={styles.questionsLabel}>
                The report must answer:
              </Text>
              {errand.inspectionQuestions.map((q, i) => (
                <Text key={i} variant='body' color={theme.colors.text.secondary}>
                  {i + 1}. {q}
                </Text>
              ))}
            </>
          )}
        </View>
      )}

      {errand.status === 'open' && (
        <>
          {!subscribed && <SubscriptionGate />}
          {error !== null && (
            <Text variant='body' color={theme.colors.state.error}>
              {error}
            </Text>
          )}
          <Button title='Pick up this errand' onPress={handleAccept} />
          <Text variant='small' color={theme.colors.text.tertiary} style={styles.caption}>
            Picking an errand up takes it off the open list and off the map.
          </Text>
        </>
      )}

      {errand.status === 'accepted' && (
        <>
          <View style={cardStyle}>
            <Text variant='h3' style={styles.cardTitle}>
              Quote first
            </Text>
            <Text variant='body' color={theme.colors.text.secondary}>
              The runner quotes the fee before any money moves. The requester accepts, declines, or the errand goes back to the open list.
            </Text>
            {errand.quotedFeeNaira === null ? (
              <>
                <Input label='Your fee quote (₦)' value={quoteText} onChangeText={setQuoteText} placeholder='e.g. 5000' keyboardType='numeric' />
                {error !== null && (
                  <Text variant='body' color={theme.colors.state.error}>
                    {error}
                  </Text>
                )}
                <Button title='Send quote' onPress={handleQuote} style={styles.cardButton} />
              </>
            ) : (
              <>
                <InfoRow label='Quoted errand fee' value={formatNaira(errand.quotedFeeNaira)} />
                {split && (
                  <>
                    <InfoRow label={`Paytrume commission (${ERRAND_COMMISSION_PERCENT}% of the fee, from the runner's payment)`} value={formatNaira(split.commissionNaira)} />
                    <InfoRow label='Runner receives on release' value={formatNaira(split.runnerNetNaira)} emphasised />
                  </>
                )}
                {errand.goodsEstimateNaira !== null && (
                  <InfoRow label='Plus goods money held (the requester’s, not earnings)' value={formatNaira(errand.goodsEstimateNaira)} />
                )}
                <InfoRow label='Paystack fee' value='Shown as its own line' />
                <Button
                  title='Accept quote and hold in escrow'
                  onPress={() => fundErrand(errand.id)}
                  style={styles.cardButton}
                />
                <Text variant='small' color={theme.colors.text.tertiary}>
                  Review only: accepting holds nothing real — the escrow endpoints land with the errands backend. No money moves.
                </Text>
              </>
            )}
          </View>
        </>
      )}

      {errand.status === 'funded' && (
        <>
          <Text variant='body' color={theme.colors.text.secondary}>
            The fee{errand.goodsEstimateNaira !== null ? ' and the goods money are' : ' is'} held in Paytrume escrow. Nothing reaches the runner
            until the proof is in and the requester confirms.
          </Text>
          <Button title='Start the errand' onPress={() => router.push('/errand-run')} />
        </>
      )}

      {errand.status === 'running' && <Button title='Continue the errand' onPress={() => router.push('/errand-run')} />}

      {errand.status === 'awaiting_confirmation' && (
        <Button title='Review proof and release' onPress={() => router.push('/errand-complete')} />
      )}

      {errand.status === 'completed' && (
        <Text variant='body' color={theme.colors.text.secondary}>
          This errand is complete and the fee has been released.
        </Text>
      )}

      {errand.status === 'disputed' && (
        <Text variant='body' color={theme.colors.state.error}>
          A problem was raised on this errand. The fee stays frozen until it is settled.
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
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeLabel: { fontWeight: '700' },
  cardTitle: { fontWeight: '700', marginBottom: 8 },
  questionsLabel: { fontWeight: '600', marginTop: 10, marginBottom: 4 },
  cardButton: { marginTop: 12 },
  caption: { textAlign: 'center' },
});
