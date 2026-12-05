import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';
import type { Transaction } from '@/types/transaction.types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2, CreditCard, Link2, Nfc, XCircle } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Linking, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { isTapToPayConfigured } from '../tap-to-pay.config';
import { tapToPayPlatformHint, useTapToPay } from '../use-tap-to-pay';

/**
 * "Collect in person" — seller collects the deal amount by Tap to Pay.
 * The amount is locked to the transaction; there is no way to type a
 * different one. On approval the money lands in the Paytrume escrow hold
 * (created by the backend webhook) and releases only when the buyer
 * confirms satisfaction — the standard Paytrume promise, in person.
 */
export const CollectInPersonScreen: React.FC = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const configured = isTapToPayConfigured();
  const { phase, errorMessage, prepare, collect, reset } = useTapToPay();

  const transaction: Transaction | null = React.useMemo(() => {
    try {
      return params.transaction ? JSON.parse(params.transaction as string) : null;
    } catch {
      return null;
    }
  }, [params.transaction]);

  const paymentLink = transaction?.escrow_ref?.authorization_url;
  const amount = Number(transaction?.amount ?? 0);
  const currency = transaction?.currency ?? 'USD';

  if (!configured) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <CreditCard size={48} color={theme.colors.text.tertiary} />
          <Text variant='h3' style={styles.title}>
            Tap to Pay is not set up yet
          </Text>
          <Text variant='body' color={theme.colors.text.tertiary} style={styles.message}>
            This build does not have Tap to Pay enabled. You can still collect with the payment link for this deal.
          </Text>
          {paymentLink && (
            <TouchableOpacity style={styles.primaryButton} onPress={() => Linking.openURL(paymentLink)}>
              <Link2 size={18} color={theme.colors.raw.white} />
              <Text variant='body' style={styles.primaryButtonText}>
                Open payment link instead
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (!transaction) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <XCircle size={48} color={theme.colors.state.error} />
          <Text variant='body' style={styles.message}>
            This transaction could not be loaded.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.summaryContainer}>
          <Nfc size={48} color={theme.colors.primary} />
          <Text variant='h1' style={{ textAlign: 'center', margin: 10 }}>
            {currency} {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <Text variant='small' color={theme.colors.text.tertiary} style={{ textAlign: 'center' }}>
            Paid in person — Tap to Pay. The amount is locked to this deal and goes into escrow, not straight to you.
          </Text>
        </View>

        {phase === 'confirm' && (
          <>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={async () => {
                await prepare();
              }}
            >
              <Text variant='body' style={styles.primaryButtonText}>
                Prepare this {tapToPayPlatformHint} to collect
              </Text>
            </TouchableOpacity>
            {paymentLink && (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => Linking.openURL(paymentLink)}>
                <Text variant='body'>Use the payment link instead</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {phase === 'preparing' && (
          <View style={styles.centered}>
            <ActivityIndicator size='large' color={theme.colors.primary} />
            <Text variant='body' style={styles.message}>
              Setting up the reader on this phone…
            </Text>
          </View>
        )}

        {phase === 'ready' && (
          <TouchableOpacity style={styles.primaryButton} onPress={() => collect(transaction._id)}>
            <Nfc size={18} color={theme.colors.raw.white} />
            <Text variant='body' style={styles.primaryButtonText}>
              Ready — start the tap
            </Text>
          </TouchableOpacity>
        )}

        {phase === 'waiting-for-tap' && (
          <View style={styles.centered}>
            <Nfc size={56} color={theme.colors.primary} />
            <Text variant='h3' style={styles.title}>
              Ready — hold the card near the top of this phone
            </Text>
            <Text variant='body' color={theme.colors.text.tertiary} style={styles.message}>
              The buyer can tap a contactless card, or their phone's wallet.
            </Text>
          </View>
        )}

        {phase === 'processing' && (
          <View style={styles.centered}>
            <ActivityIndicator size='large' color={theme.colors.primary} />
            <Text variant='body' style={styles.message}>
              Processing the payment…
            </Text>
          </View>
        )}

        {phase === 'approved' && (
          <View style={styles.centered}>
            <CheckCircle2 size={56} color={theme.colors.state.success} />
            <Text variant='h3' style={styles.title}>
              Payment approved
            </Text>
            <Text variant='body' color={theme.colors.text.tertiary} style={styles.message}>
              The money is going into the Paytrume escrow hold. It releases to you when the buyer confirms they are satisfied.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={() => router.back()}>
              <Text variant='body' style={styles.primaryButtonText}>
                Back to the transaction
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {(phase === 'declined' || phase === 'error' || phase === 'not-configured') && (
          <View style={styles.centered}>
            <XCircle size={56} color={theme.colors.state.error} />
            <Text variant='h3' style={styles.title}>
              {phase === 'declined' ? 'Payment did not go through' : 'Tap to Pay could not complete'}
            </Text>
            {!!errorMessage && (
              <Text variant='body' color={theme.colors.text.tertiary} style={styles.message}>
                {errorMessage}
              </Text>
            )}
            <Text variant='small' color={theme.colors.text.tertiary} style={styles.message}>
              The deal is still awaiting payment — nothing was charged to escrow.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={reset}>
              <Text variant='body' style={styles.primaryButtonText}>
                Try again
              </Text>
            </TouchableOpacity>
            {paymentLink && (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => Linking.openURL(paymentLink)}>
                <Text variant='body'>Fall back to the payment link</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.footer} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { flex: 1, paddingHorizontal: 16, paddingTop: 24 },
  summaryContainer: { alignItems: 'center', marginBottom: 24 },
  centered: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { marginTop: 12, fontWeight: '600', textAlign: 'center' },
  message: { marginTop: 8, textAlign: 'center' },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 12,
    gap: 8,
  },
  primaryButtonText: { color: theme.colors.raw.white, fontWeight: '600' },
  secondaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    marginBottom: 12,
  },
  footer: { height: 24 },
});
