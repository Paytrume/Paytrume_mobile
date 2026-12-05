/** States of one in-person collection, in the order a seller walks them. */
export type TapToPayPhase =
  | 'confirm' // amount confirmation sheet (amount locked to the deal)
  | 'preparing' // initializing SDK / discovering this phone as reader
  | 'ready' // reader connected, waiting for the seller to start the tap
  | 'waiting-for-tap' // collectPaymentMethod running — buyer holds card/phone near
  | 'processing' // confirmPaymentIntent running
  | 'approved' // Stripe accepted; escrow hold lands via the backend webhook
  | 'declined' // card declined / payment failed — deal stays pending
  | 'error' // SDK/device error (no NFC, permissions, network)
  | 'not-configured'; // feature flag off, no publishable key, or backend 503

export interface TapToPayPaymentIntent {
  payment_intent_id: string;
  client_secret: string;
  amount: number;
  currency: string;
}

export interface TapToPayResult {
  paymentIntentId: string;
  status: string;
}
