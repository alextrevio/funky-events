import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Provider requests a review link for a client
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { provider_id, client_email } = await req.json();

    if (!provider_id || !client_email) {
      return NextResponse.json({ error: 'provider_id and client_email are required' }, { status: 400 });
    }

    // Check if a review already exists for this client and provider
    const { data: existing } = await supabase
      .from('reviews')
      .select('id')
      .eq('provider_id', provider_id)
      .eq('user_id', user.id)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'Review already requested' }, { status: 409 });
    }

    // Create review with pending_link status
    const { data: review, error } = await supabase
      .from('reviews')
      .insert({
        provider_id,
        user_id: user.id,
        status: 'pending_link',
      })
      .select('id, review_link_token')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      review_id: review.id,
      review_link: `${process.env.NEXT_PUBLIC_APP_URL}/reviews/${review.review_link_token}`,
    });
  } catch (error) {
    console.error('Review request error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
