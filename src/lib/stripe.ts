import Stripe from 'stripe';

let _stripe: Stripe | null = null;

export function getStripe() {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2026-03-25.dahlia',
    });
  }
  return _stripe;
}

export const PAYWALL_PRICE_MXN = 50000; // $500.00 MXN in centavos
export const FREE_MESSAGE_LIMIT = 3;
