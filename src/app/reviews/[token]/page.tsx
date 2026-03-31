'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Review, EventType } from '@/types/database';

export default function ReviewPage() {
  const { token } = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [review, setReview] = useState<Review | null>(null);
  const [providerName, setProviderName] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [eventDate, setEventDate] = useState('');

  useEffect(() => {
    const fetchReview = async () => {
      const { data } = await supabase
        .from('reviews')
        .select('*, provider:providers(name)')
        .eq('review_link_token', token)
        .single();

      if (data) {
        setReview(data);
        setProviderName(data.provider?.name || '');
        if (data.status === 'completed') {
          setSubmitted(true);
        }
        if (data.status !== 'link_approved' && data.status !== 'completed') {
          setError('Este enlace de review aún no ha sido aprobado o ha sido rechazado.');
        }
      } else {
        setError('Enlace de review no válido.');
      }
      setLoading(false);
    };
    fetchReview();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Por favor selecciona una calificación');
      return;
    }

    setSubmitting(true);
    setError('');

    const { error: updateError } = await supabase
      .from('reviews')
      .update({
        rating,
        title: title || null,
        comment: comment || null,
        event_type: eventType,
        event_date: eventDate || null,
        status: 'completed',
      })
      .eq('id', review?.id);

    if (updateError) {
      setError('Error al enviar el review. Intenta de nuevo.');
      setSubmitting(false);
      return;
    }

    setSubmitted(true);
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted">Cargando...</div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">🙏</div>
          <h1 className="text-2xl font-bold mb-2">¡Gracias por tu review!</h1>
          <p className="text-muted">
            Tu opinión ayudará a otros a tomar mejores decisiones. Tu review de{' '}
            <strong>{providerName}</strong> ha sido publicado.
          </p>
          <button
            onClick={() => router.push('/')}
            className="mt-6 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors"
          >
            Ir a Funky Spot
          </button>
        </div>
      </div>
    );
  }

  if (error && !review) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center max-w-md">
          <div className="text-5xl mb-4">😕</div>
          <h1 className="text-xl font-bold mb-2">Review no disponible</h1>
          <p className="text-muted">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-primary mb-1">Funky Spot</h1>
          <p className="text-muted">Deja tu review para</p>
          <p className="text-lg font-semibold">{providerName}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-2xl p-6 space-y-5">
          {/* Rating */}
          <div>
            <label className="block text-sm font-medium mb-2">Calificación *</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <svg
                    className={`w-8 h-8 ${
                      star <= (hoverRating || rating) ? 'text-amber-400' : 'text-gray-200 dark:text-gray-700'
                    } transition-colors`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium mb-1">Título del review</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="Resumen de tu experiencia"
            />
          </div>

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium mb-1">Tu experiencia *</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              rows={4}
              placeholder="Cuéntanos cómo fue tu experiencia con este proveedor..."
              required
            />
          </div>

          {/* Event type */}
          <div>
            <label className="block text-sm font-medium mb-1">Tipo de evento</label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="wedding">Boda</option>
              <option value="corporate">Corporativo</option>
              <option value="social">Social</option>
              <option value="quinceañera">Quinceañera</option>
              <option value="other">Otro</option>
            </select>
          </div>

          {/* Event date */}
          <div>
            <label className="block text-sm font-medium mb-1">Fecha del evento</label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting || rating === 0}
            className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {submitting ? 'Enviando...' : 'Enviar review'}
          </button>
        </form>
      </div>
    </div>
  );
}
