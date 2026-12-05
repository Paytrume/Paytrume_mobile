import Constants from 'expo-constants';

/**
 * Tap to Pay feature configuration.
 *
 * Fail-closed by design: the feature only lights up when it is explicitly
 * enabled AND a Stripe publishable key is present in the build config.
 * Without either, the "Collect in person" entry stays hidden and the collect
 * screen shows a clear "not configured" state — no dead buttons.
 *
 * Anthony's open decisions map to backend config (fee bearer, tap limits);
 * the mobile side only needs the master switch + publishable key.
 */
const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

export const TAP_TO_PAY_ENABLED = (process.env.EXPO_PUBLIC_TAP_TO_PAY_ENABLED ?? extra.tapToPayEnabled) === 'true';

export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? extra.stripePublishableKey ?? '';

export const isTapToPayConfigured = (): boolean => TAP_TO_PAY_ENABLED && STRIPE_PUBLISHABLE_KEY.length > 0;
