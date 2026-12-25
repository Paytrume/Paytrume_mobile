import { useStripeTerminal } from '@stripe/stripe-terminal-react-native';
import { isAxiosError } from 'axios';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getApiErrorMessage } from '@/utils/api-error';
import { createTapToPayPaymentIntent, TapToPayNotConfiguredError } from './tap-to-pay.api';
import type { TapToPayPhase } from './tap-to-pay.types';

/**
 * Drives one Tap to Pay collection against the Stripe Terminal SDK.
 * Must be used inside <StripeTerminalProvider> (the tap-to-pay route does
 * this). Flow: initialize → pick the account's first Terminal Location →
 * easyConnect this phone as a tapToPay reader → retrieve the PaymentIntent
 * the backend created for the deal → collectPaymentMethod (the tap) →
 * confirmPaymentIntent. The escrow hold itself is created by the backend
 * webhook, so 'approved' here means "Stripe accepted the card" — the
 * transaction flips to payment-in-escrow server-side moments later.
 *
 * Test mode: pass simulated=true (Stripe test cards / simulated reader) —
 * controlled by EXPO_PUBLIC_TAP_TO_PAY_SIMULATED at build time.
 */
export const TAP_TO_PAY_SIMULATED = process.env.EXPO_PUBLIC_TAP_TO_PAY_SIMULATED === 'true';

interface UseTapToPay {
  phase: TapToPayPhase;
  errorMessage: string | null;
  prepare: () => Promise<void>;
  collect: (transactionId: string) => Promise<void>;
  reset: () => void;
}

export const useTapToPay = (): UseTapToPay => {
  const [phase, setPhase] = useState<TapToPayPhase>('confirm');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const preparedRef = useRef(false);

  const { initialize, getLocations, easyConnect, retrievePaymentIntent, collectPaymentMethod, confirmPaymentIntent } = useStripeTerminal({
    onUpdateDiscoveredReaders: () => {},
  });

  const fail = useCallback((error: unknown, fallbackPhase: TapToPayPhase = 'error') => {
    if (error instanceof TapToPayNotConfiguredError) {
      setPhase('not-configured');
      setErrorMessage('Tap to Pay is not configured on the server yet.');
      return;
    }
    const message = isAxiosError(error)
      ? getApiErrorMessage(error, 'Something went wrong with the card reader.')
      : (error as { message?: string })?.message ||
        (error as { error?: { message?: string } })?.error?.message ||
        'Something went wrong with the card reader.';
    setErrorMessage(message);
    setPhase(fallbackPhase);
  }, []);

  const prepare = useCallback(async () => {
    if (preparedRef.current) {
      return;
    }
    setPhase('preparing');
    setErrorMessage(null);
    try {
      const init = await initialize();
      if (init.error) {
        throw init.error;
      }
      const locations = await getLocations({ limit: 1 });
      if (locations.error) {
        throw locations.error;
      }
      const locationId = locations.locations?.[0]?.id;
      if (!locationId) {
        setErrorMessage('No Stripe Terminal Location exists on this Stripe account yet. Create one in the Stripe dashboard (Terminal → Locations), then try again.');
        setPhase('error');
        return;
      }
      const connected = await easyConnect({
        discoveryMethod: 'tapToPay',
        locationId,
        simulated: TAP_TO_PAY_SIMULATED,
        merchantDisplayName: 'Paytrume',
        tosAcceptancePermitted: true,
      });
      if (connected.error) {
        throw connected.error;
      }
      preparedRef.current = true;
      setPhase('ready');
    } catch (error) {
      fail(error);
    }
  }, [initialize, getLocations, easyConnect, fail]);

  const collect = useCallback(
    async (transactionId: string) => {
      try {
        const intent = await createTapToPayPaymentIntent(transactionId);
        const retrieved = await retrievePaymentIntent(intent.client_secret);
        if (retrieved.error || !retrieved.paymentIntent) {
          throw retrieved.error || new Error('Could not load the payment from Stripe.');
        }

        setPhase('waiting-for-tap');
        const collected = await collectPaymentMethod({ paymentIntent: retrieved.paymentIntent });
        if (collected.error || !collected.paymentIntent) {
          // A cancelled tap lands here too — the deal simply stays pending.
          throw collected.error || new Error('The card was not read.');
        }

        setPhase('processing');
        const confirmed = await confirmPaymentIntent({ paymentIntent: collected.paymentIntent });
        if (confirmed.error || !confirmed.paymentIntent) {
          fail(confirmed.error || new Error('Payment was declined.'), 'declined');
          return;
        }
        setPhase(confirmed.paymentIntent.status === 'succeeded' ? 'approved' : 'processing');
      } catch (error) {
        fail(error, error instanceof TapToPayNotConfiguredError ? 'not-configured' : 'declined');
      }
    },
    [retrievePaymentIntent, collectPaymentMethod, confirmPaymentIntent, fail],
  );

  const reset = useCallback(() => {
    setErrorMessage(null);
    setPhase(preparedRef.current ? 'ready' : 'confirm');
  }, []);

  return { phase, errorMessage, prepare, collect, reset };
};

export const tapToPayPlatformHint = Platform.OS === 'ios' ? 'iPhone (Tap to Pay on iPhone)' : 'Android phone with NFC';
