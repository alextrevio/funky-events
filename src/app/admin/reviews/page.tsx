'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Review, ReviewStatus } from '@/types/database';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | 'all'>('all');
  const supabase = createClient();

  const fetchReviews = async () => {
    let query = supabase
      .from('reviews')
      .select('*, provider:providers(name, slug), profile:profiles(full_name, email)')
      .order('created_at', { ascending: false });

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data } = await query;
    setReviews(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchReviews();
  }, [statusFilter]);

  const updateReviewStatus = async (id: string, status: ReviewStatus) => {
    const updates: Record<string, unknown> = { status };
    if (status === 'link_approved') {
      const { data: { user } } = await supabase.auth.getUser();
      updates.approved_by = user?.id;
      updates.approved_at = new Date().toISOString();
    }
    await supabase.from('reviews').update(updates).eq('id', id);
    fetchReviews();
  };

  const statusLabels: Record<string, { label: string; color: string }> = {
    pending_link: { label: 'Link pendiente', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    link_approved: { label: 'Link aprobado', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    completed: { label: 'Completado', color: 'bg-green-50 text-green-700 border-green-200' },
    rejected: { label: 'Rechazado', color: 'bg-red-50 text-red-700 border-red-200' },
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reviews</h1>

      <div className="flex gap-2">
        {(['all', 'pending_link', 'link_approved', 'completed', 'rejected'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === s
                ? 'bg-primary text-white border-primary'
                : 'bg-surface border-border text-muted hover:text-foreground'
            }`}
          >
            {s === 'all' ? 'Todos' : statusLabels[s]?.label || s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="animate-pulse text-muted">Cargando reviews...</div>
      ) : (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <p className="text-muted text-center py-8">No hay reviews</p>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="bg-surface border border-border rounded-xl p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium">{review.profile?.full_name || 'Usuario'}</p>
                    <p className="text-xs text-muted">{review.profile?.email}</p>
                    <p className="text-sm text-muted mt-1">
                      Proveedor: <span className="text-foreground">{review.provider?.name}</span>
                    </p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full border ${statusLabels[review.status]?.color || ''}`}>
                    {statusLabels[review.status]?.label || review.status}
                  </span>
                </div>

                {review.rating && (
                  <div className="flex items-center gap-1 mb-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <svg key={s} className={`w-4 h-4 ${s <= review.rating ? 'text-amber-400' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                )}

                {review.title && <p className="font-medium text-sm mb-1">{review.title}</p>}
                {review.comment && <p className="text-sm text-muted mb-3">{review.comment}</p>}

                {review.event_type && (
                  <p className="text-xs text-muted mb-3">
                    Evento: {review.event_type} {review.event_date && `| ${new Date(review.event_date).toLocaleDateString('es-MX')}`}
                  </p>
                )}

                <div className="flex gap-2 pt-3 border-t border-border">
                  {review.status === 'pending_link' && (
                    <>
                      <button
                        onClick={() => updateReviewStatus(review.id, 'link_approved')}
                        className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs font-medium hover:bg-green-600 transition-colors"
                      >
                        Aprobar link
                      </button>
                      <button
                        onClick={() => updateReviewStatus(review.id, 'rejected')}
                        className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-medium hover:bg-red-600 transition-colors"
                      >
                        Rechazar
                      </button>
                    </>
                  )}
                  {review.status === 'link_approved' && (
                    <p className="text-xs text-muted">Esperando que el cliente complete el review...</p>
                  )}
                  {review.status === 'completed' && (
                    <button
                      onClick={() => updateReviewStatus(review.id, 'rejected')}
                      className="px-3 py-1.5 border border-red-200 text-red-500 rounded-lg text-xs font-medium hover:bg-red-50 transition-colors"
                    >
                      Rechazar review
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
