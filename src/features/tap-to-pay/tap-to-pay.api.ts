import { isAxiosError } from 'axios';
import { api } from '@/services/api';
import type { TapToPayPaymentIntent } from './tap-to-pay.types';

/**
 * Backend calls for Tap to Pay (see the backend change set:
 * tap-to-pay-backend-changeset — POST /stripe/terminal/connection-token and
 * POST /stripe/tap-to-pay/payment-intent). The axios instance already carries
 * the seller's Authorization header via the logger interceptor.
 */

export class TapToPayNotConfiguredError extends Error {
  constructor() {
    super('Tap to Pay is not configured on the server');
    this.name = 'TapToPayNotConfiguredError';
  }
}

const rethrow = (error: unknown): never => {
  if (isAxiosError(error) && error.response?.status === 503) {
    throw new TapToPayNotConfiguredError();
  }
  throw error;
};

/** Token provider for StripeTerminalProvider — must resolve to the secret string. */
export const fetchConnectionToken = async (): Promise<string> => {
  try {
    const response = await api.post('/stripe/terminal/connection-token');
    const secret = response.data?.data?.secret;
    if (!secret) {
      throw new Error('Connection token missing from server response');
    }
    return secret;
  } catch (error) {
    return rethrow(error);
  }
};

/** Creates the card-present PaymentIntent bound to an existing pending transaction. */
export const createTapToPayPaymentIntent = async (transactionId: string): Promise<TapToPayPaymentIntent> => {
  try {
    const response = await api.post('/stripe/tap-to-pay/payment-intent', { transaction_id: transactionId });
    return response.data?.data as TapToPayPaymentIntent;
  } catch (error) {
    return rethrow(error);
  }
};
