import { NextRequest, NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { createServiceClient } from '@/lib/supabase/server';
import Stripe from 'stripe';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;

    if (userId) {
      const supabase = await createServiceClient();

      // Update profile to paid
      await supabase
        .from('profiles')
        .update({ has_paid: true })
        .eq('id', userId);

      // Update transaction
      await supabase
        .from('transactions')
        .update({
          status: 'completed',
          stripe_customer_id: session.customer as string,
        })
        .eq('stripe_payment_intent_id', session.id);
    }
  }

  return NextResponse.json({ received: true });
}
