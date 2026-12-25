import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { theme } from '@/theme';
import { getApiErrorMessage } from '@/utils/api-error';
import { page, StateView, useLoad } from '../components/Shared';
import {
  acceptQuote, cancelBooking, customerConfirmFinal, customerConfirmStage, declineQuote, disputeBooking,
  fetchBooking, providerStageDone, providerStartWork, providerWorkDone, sendQuote, verifyBookingPayment,
} from '../services-community.api';
import { autoReleaseCopy, BOOKING_STATUS_LABELS, canDispute, cancellationCopy, commissionHolidayCopy, escrowLabel, formatNaira, isSafeServerLink, PAYSTACK_FEE_COPY, quoteTotalNaira } from '../services-community.helpers';
import type { ServiceBooking } from '../services-community.types';

/**
 * Booking detail for both roles: quote review/accept, escrow funding via
 * the server-returned payment link only, stages, confirmations, dispute,
 * and cancellation. Every action is a server call whose returned booking
 * replaces the screen state — the app never assumes money moved.
 */
export const BookingDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useLoad(() => fetchBooking(id ?? ''), [id]);
  const [busy, setBusy] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [stages, setStages] = useState<{ title: string; amount: string }[]>([{ title: 'Complete the work', amount: '' }]);
  const [quoteNote, setQuoteNote] = useState('');

  if (load.state.kind !== 'ready') return <View style={[page.container, page.content]}><StateView state={load.state} onRetry={load.reload} /></View>;
  const b: ServiceBooking = load.state.data;
  const run = async (fn: () => Promise<ServiceBooking>, fail: string) => {
    setBusy(true);
    try { load.setData(await fn()); } catch (error) { Alert.alert(fail, getApiErrorMessage(error, 'Nothing was changed. Please try again.')); } finally { setBusy(false); }
  };
  const parsedStages = stages.map((s) => ({ title: s.title, amount_naira: Number(s.amount) }));
  const quoteTotal = quoteTotalNaira(parsedStages);
  const closed = ['complete', 'cancelled', 'refunded', 'quote-declined'].includes(b.status);
  const autoRelease = autoReleaseCopy(b);
  const holiday = commissionHolidayCopy(b);

  return (
    <ScrollView style={page.container} contentContainerStyle={page.content}>
      <Text variant='h2'>{b.title}</Text>
      <Text variant='body' color={theme.colors.primaryDark} style={{ fontWeight: '700' }}>{BOOKING_STATUS_LABELS[b.status]}</Text>
      <Text variant='small' color={theme.colors.text.tertiary}>
        {b.role === 'customer' ? `Provider: ${b.provider?.display_name ?? 'Paytrume provider'}` : `Customer: ${b.customer_display_name ?? 'Paytrume customer'}`}
        {b.job_area ? ` · ${b.job_area}` : ''}{b.preferred_time_note ? ` · ${b.preferred_time_note}` : ''}{b.estimated_hours ? ` · ${b.estimated_hours} hours` : ''}
      </Text>
      {b.description ? <Text variant='body'>{b.description}</Text> : null}
      {b.job_location ? <Text variant='small' color={theme.colors.text.secondary}>Job location: {b.job_location}</Text> : null}
      {b.quote && b.status === 'quoted' ? (
        <View style={page.card}>
          <Text variant='h3'>Quote{b.quote.amount_naira != null ? ` — ${formatNaira(b.quote.amount_naira)}` : ''}</Text>
          {b.quote.stages.map((st, i) => <Text key={i} variant='small'>{st.title} — {formatNaira(st.amount_naira)}</Text>)}
          {b.quote.message ? <Text variant='small' color={theme.colors.text.secondary}>{b.quote.message}</Text> : null}
          <Text variant='small' color={theme.colors.text.tertiary}>Accepting fixes the commission and the non-refundable Paystack fee on the server; the exact total is shown before you pay.</Text>
        </View>
      ) : null}
      {b.dispute_reason && b.status === 'disputed' ? <View style={page.note}><Text variant='small'>Dispute: {b.dispute_reason}. The escrow hold stays frozen until Paytrume resolves it.</Text></View> : null}

      <View style={page.card}>
        <Text variant='h3'>Money</Text>
        <Text variant='small'>Escrow: {escrowLabel(b)}</Text>
        {b.job_amount_naira != null ? <Text variant='body'>Work amount: {formatNaira(b.job_amount_naira)}</Text> : <Text variant='body'>No amount fixed yet.</Text>}
        {b.price_model === 'hourly' && b.hourly_cap_naira != null ? <Text variant='small' color={theme.colors.text.secondary}>Agreed hourly cap (server-snapshotted): {formatNaira(b.hourly_cap_naira)}</Text> : null}
        {holiday ? <Text variant='small' color={theme.colors.primaryDark}>{holiday}</Text> : null}
        {autoRelease ? <Text variant='small' color={theme.colors.text.secondary}>{autoRelease}</Text> : null}
        {b.commission_percent != null && b.commission_amount_naira != null ? (
          <Text variant='small' color={theme.colors.text.secondary}>Paytrume services commission ({b.commission_percent}%): {formatNaira(b.commission_amount_naira)}</Text>
        ) : null}
        {b.provider_amount_naira != null ? <Text variant='small' color={theme.colors.text.secondary}>Provider amount on release: {formatNaira(b.provider_amount_naira)}</Text> : null}
        {b.paystack_fee_naira != null ? <Text variant='small' color={theme.colors.text.secondary}>{PAYSTACK_FEE_COPY}: {formatNaira(b.paystack_fee_naira)}</Text> : null}
        {b.charged_amount_naira != null ? <Text variant='body' style={{ fontWeight: '700' }}>Total to pay: {formatNaira(b.charged_amount_naira)}</Text> : null}
        {b.releases.map((r) => (
          <Text key={r.id} variant='small' color={theme.colors.text.secondary}>Release recorded, pending payout: {formatNaira(r.provider_amount_naira)} to the provider</Text>
        ))}
        <Text variant='small' color={theme.colors.text.tertiary}>A recorded release is pending payout, not an instant bank transfer.</Text>
      </View>

      {b.stages.length ? (
        <>
          <Text variant='h3'>Stages</Text>
          {b.stages.map((s) => (
            <View key={s.id} style={page.card}>
              <Text variant='body' style={{ fontWeight: '600' }}>{s.title} — {formatNaira(s.amount_naira)}</Text>
              <Text variant='small' color={theme.colors.text.tertiary}>{s.status.replace(/-/g, ' ')}</Text>
              {b.role === 'provider' && b.status === 'in-progress' && s.status === 'pending' ? (
                <Button title='Mark stage done' loading={busy} onPress={() => run(() => providerStageDone(b.id, s.id), 'Could not mark stage done')} />
              ) : null}
              {b.role === 'customer' && s.status === 'marked-done' && b.status === 'in-progress' ? (
                <Button title='Confirm this stage' loading={busy} onPress={() => Alert.alert('Confirm stage?', 'Confirm only if this stage is done well. This records a release of this stage amount, minus commission, pending payout to the provider.', [
                  { text: 'Not yet', style: 'cancel' },
                  { text: 'Confirm', onPress: () => run(() => customerConfirmStage(b.id, s.id), 'Could not confirm stage') },
                ])} />
              ) : null}
            </View>
          ))}
        </>
      ) : null}

      {b.role === 'provider' && (b.status === 'quote-requested' || b.status === 'quoted') ? (
        <View style={page.card}>
          <Text variant='h3'>{b.status === 'quoted' ? 'Send a new quote' : 'Send a quote'}</Text>
          <Text variant='small' color={theme.colors.text.secondary}>One stage for a simple job, or split bigger work into stages. The customer reviews the total before paying into escrow.</Text>
          {stages.map((s, i) => (
            <View key={i} style={{ gap: 4 }}>
              <Input label={`Stage ${i + 1}`} value={s.title} onChangeText={(title) => setStages(stages.map((x, j) => (j === i ? { ...x, title } : x)))} />
              <Input label='Amount in naira' value={s.amount} keyboardType='numeric' onChangeText={(amount) => setStages(stages.map((x, j) => (j === i ? { ...x, amount } : x)))} />
            </View>
          ))}
          <View style={page.row}>
            {stages.length < 6 ? <Button title='Add stage' variant='secondary' onPress={() => setStages([...stages, { title: '', amount: '' }])} /> : null}
            {stages.length > 1 ? <Button title='Remove last stage' variant='secondary' onPress={() => setStages(stages.slice(0, -1))} /> : null}
          </View>
          <Input label='Quote note (optional)' value={quoteNote} onChangeText={setQuoteNote} multiline />
          <Button title={quoteTotal ? `Send quote — ${formatNaira(quoteTotal)}` : 'Send quote'} disabled={quoteTotal == null} loading={busy}
            onPress={() => quoteTotal != null && run(() => sendQuote(b.id, { amount_naira: quoteTotal, stages: parsedStages, message: quoteNote.trim() || undefined }), 'Could not send quote')} />
        </View>
      ) : null}

      {b.role === 'customer' && b.status === 'quoted' ? (
        <View style={page.row}>
          <Button title='Accept quote' loading={busy} onPress={() => run(() => acceptQuote(b.id), 'Could not accept quote')} />
          <Button title='Decline' variant='secondary' loading={busy} onPress={() => run(() => declineQuote(b.id), 'Could not decline quote')} />
        </View>
      ) : null}

      {b.role === 'customer' && b.status === 'awaiting-payment' ? (
        isSafeServerLink(b.payment_link) ? (
          <Button title='Pay into escrow' onPress={async () => {
            const ok = await Linking.canOpenURL(b.payment_link as string).catch(() => false);
            if (ok) await Linking.openURL(b.payment_link as string);
            else Alert.alert('Payment page unavailable', 'Please try again in a moment. Nothing was charged by the app.');
          }} />
        ) : (
          <View style={page.note}><Text variant='small'>The payment page is not ready yet. Pull this booking up again shortly — do not pay the provider directly.</Text></View>
        )
      ) : null}
      {b.status === 'awaiting-payment' ? <Button title='Refresh payment status' variant='secondary' loading={busy} onPress={() => run(() => verifyBookingPayment(b.id), 'Could not check payment')} /> : null}

      {b.role === 'provider' && b.status === 'payment-in-escrow' ? (
        <Button title='Start work' loading={busy} onPress={() => run(() => providerStartWork(b.id), 'Could not start work')} />
      ) : null}
      {b.role === 'provider' && b.status === 'in-progress' ? (
        <Button title='Mark work done' loading={busy} onPress={() => run(() => providerWorkDone(b.id), 'Could not mark work done — every stage must be confirmed first')} />
      ) : null}
      {b.role === 'customer' && b.status === 'awaiting-final-confirmation' ? (
        <Button title='Confirm work is done' loading={busy} onPress={() => Alert.alert('Confirm final?', 'Confirm only if the work is done well. This records a release of the remaining escrow, minus commission, pending payout to the provider.', [
          { text: 'Not yet', style: 'cancel' },
          { text: 'Confirm', onPress: () => run(() => customerConfirmFinal(b.id), 'Could not confirm') },
        ])} />
      ) : null}

      {!closed && b.status !== 'disputed' && (canDispute(b.status) || b.role === 'customer') ? (
        <>
          {!canDispute(b.status) ? null : showDispute ? (
            <View style={page.card}>
              <Text variant='h3'>Open a dispute</Text>
              <Text variant='small' color={theme.colors.text.secondary}>The escrow hold freezes while Paytrume reviews the booking, stages, and messages.</Text>
              <Input label='What went wrong?' value={disputeReason} onChangeText={setDisputeReason} multiline numberOfLines={4} />
              <Button title='Send dispute' loading={busy} disabled={disputeReason.trim().length < 10} onPress={() => run(() => disputeBooking(b.id, disputeReason.trim()), 'Could not open dispute')} />
            </View>
          ) : (
            <Button title='Open a dispute' variant='secondary' onPress={() => setShowDispute(true)} />
          )}
          {b.role === 'customer' && b.status !== 'admin-review' ? <Button title='Cancel booking' variant='secondary' loading={busy} onPress={() => Alert.alert('Cancel this booking?', cancellationCopy(b), [
            { text: 'Keep booking', style: 'cancel' },
            { text: 'Cancel booking', style: 'destructive', onPress: () => run(() => cancelBooking(b.id), 'Could not cancel') },
          ])} /> : null}
        </>
      ) : null}
    </ScrollView>
  );
};
