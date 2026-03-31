import { NextRequest } from 'next/server';
import { getOpenAI, SYSTEM_PROMPT } from '@/lib/openai';
import { createClient } from '@/lib/supabase/server';
import { FREE_MESSAGE_LIMIT } from '@/lib/stripe';

export const runtime = 'nodejs';
export const maxDuration = 55;

export async function POST(req: NextRequest) {
  try {
    const { messages, sessionId } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Check paywall for non-authenticated or free users
    let profile = null;
    if (user) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      profile = data;
    }

    const messageCount = messages.filter((m: { role: string }) => m.role === 'user').length;
    const hasPaid = profile?.has_paid || false;
    const isAdmin = profile?.is_admin || false;

    if (!hasPaid && !isAdmin && messageCount > FREE_MESSAGE_LIMIT) {
      return new Response(
        JSON.stringify({
          error: 'paywall',
          message: 'Has alcanzado el límite de mensajes gratuitos. Desbloquea el acceso completo por $500 MXN.',
        }),
        {
          status: 402,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Fetch relevant providers from the database for context
    const { data: providers } = await supabase
      .from('providers')
      .select('id, name, short_description, category_id, tier, city, state, rating_average, rating_count, min_price, max_price, currency, tags')
      .eq('status', 'approved')
      .order('rating_average', { ascending: false })
      .limit(50);

    const { data: categories } = await supabase
      .from('provider_categories')
      .select('id, name, slug');

    // Build provider context for the AI
    let providerContext = '';
    if (providers && providers.length > 0 && categories) {
      const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
      providerContext = `\n\nPROVEEDORES DISPONIBLES EN LA PLATAFORMA:\n${providers
        .map(
          (p) =>
            `- ${p.name} (${categoryMap.get(p.category_id) || 'Sin categoría'}) | Tier: ${p.tier} | ${p.city}, ${p.state} | Rating: ${p.rating_average}/5 (${p.rating_count} reviews) | Precio: ${p.min_price ? `$${p.min_price}-$${p.max_price} ${p.currency}` : 'Consultar'} | Tags: ${p.tags?.join(', ') || 'N/A'}`
        )
        .join('\n')}`;
    }

    const stream = await getOpenAI().chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT + providerContext },
        ...messages,
      ],
      stream: true,
      temperature: 0.7,
      max_tokens: 1000,
    });

    // Save user message to DB
    if (user && sessionId) {
      const lastUserMessage = messages[messages.length - 1];
      if (lastUserMessage.role === 'user') {
        await supabase.from('chat_messages').insert({
          user_id: user.id,
          session_id: sessionId,
          role: 'user',
          content: lastUserMessage.content,
        });

        // Log search
        await supabase.from('search_logs').insert({
          user_id: user.id,
          query: lastUserMessage.content,
          results_count: providers?.length || 0,
        });

        // Update free messages count
        if (!hasPaid && !isAdmin) {
          await supabase
            .from('profiles')
            .update({ free_messages_used: messageCount })
            .eq('id', user.id);
        }
      }
    }

    // Stream the response
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        let fullResponse = '';
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              fullResponse += content;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
            }
          }

          // Save assistant message
          if (user && sessionId && fullResponse) {
            await supabase.from('chat_messages').insert({
              user_id: user.id,
              session_id: sessionId,
              role: 'assistant',
              content: fullResponse,
            });
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: 'Error generating response' })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
