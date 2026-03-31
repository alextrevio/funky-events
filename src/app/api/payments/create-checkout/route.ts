import { NextResponse } from 'next/server';
import { getStripe, PAYWALL_PRICE_MXN } from '@/lib/stripe';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'mxn',
            product_data: {
              name: 'Funky Spot - Acceso Completo',
              description: 'Chat ilimitado con IA, catálogo completo de proveedores y tips exclusivos.',
            },
            unit_amount: PAYWALL_PRICE_MXN,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/chat`,
      customer_email: user.email,
      metadata: {
        user_id: user.id,
      },
    });

    // Record pending transaction
    await supabase.from('transactions').insert({
      user_id: user.id,
      stripe_payment_intent_id: session.id,
      amount: PAYWALL_PRICE_MXN / 100,
      currency: 'MXN',
      status: 'pending',
      description: 'Funky Spot - Acceso Completo',
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }
}
