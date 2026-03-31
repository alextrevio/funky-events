'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { createClient } from '@/lib/supabase/client';
import type { Provider, Review } from '@/types/database';
import Link from 'next/link';

const TIER_STYLES = {
  platinum: { label: 'Platinum', bg: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300' },
  gold: { label: 'Gold', bg: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  bronze: { label: 'Bronze', bg: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
};

export default function ProviderDetailPage() {
  const { slug } = useParams();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchProvider = async () => {
      const { data: prov } = await supabase
        .from('providers')
        .select('*, category:provider_categories(*)')
        .eq('slug', slug)
        .eq('status', 'approved')
        .single();

      if (prov) {
        setProvider(prov);
        const { data: revs } = await supabase
          .from('reviews')
          .select('*, profile:profiles(full_name, avatar_url)')
          .eq('provider_id', prov.id)
          .eq('status', 'completed')
          .order('created_at', { ascending: false });
        setReviews(revs || []);
      }
      setLoading(false);
    };
    fetchProvider();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-pulse text-muted">Cargando proveedor...</div>
        </main>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="text-5xl mb-4">😕</div>
          <h1 className="text-2xl font-bold mb-2">Proveedor no encontrado</h1>
          <p className="text-muted mb-6">El proveedor que buscas no existe o no está disponible.</p>
          <Link href="/providers" className="text-primary hover:underline font-medium">
            Ver todos los proveedores
          </Link>
        </main>
      </div>
    );
  }

  const tier = TIER_STYLES[provider.tier];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-muted mb-6">
          <Link href="/providers" className="hover:text-primary transition-colors">
            Proveedores
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{provider.name}</span>
        </nav>

        {/* Cover */}
        <div className="h-48 sm:h-64 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 overflow-hidden mb-8 relative">
          {provider.cover_image_url ? (
            <img src={provider.cover_image_url} alt={provider.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-6xl opacity-20">{provider.category?.icon || '✨'}</span>
            </div>
          )}
          <div className="absolute top-4 right-4">
            <span className={`text-sm font-semibold px-3 py-1.5 rounded-full ${tier.bg}`}>{tier.label}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="md:col-span-2 space-y-8">
            <div>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 overflow-hidden flex-shrink-0">
                  {provider.representative_photo_url ? (
                    <img src={provider.representative_photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-primary text-xl font-bold">
                      {provider.name[0]}
                    </div>
                  )}
                </div>
                <div>
                  <h1 className="text-2xl font-bold">{provider.name}</h1>
                  {provider.representative_name && (
                    <p className="text-muted text-sm">Contacto: {provider.representative_name}</p>
                  )}
                </div>
              </div>

              <p className="text-muted leading-relaxed">{provider.description}</p>

              {provider.highlights.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold mb-3">Destacados</h3>
                  <div className="flex flex-wrap gap-2">
                    {provider.highlights.map((h) => (
                      <span key={h} className="px-3 py-1.5 bg-primary/5 text-primary text-sm rounded-lg border border-primary/10">
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {provider.tags.length > 0 && (
                <div className="mt-4">
                  <div className="flex flex-wrap gap-2">
                    {provider.tags.map((tag) => (
                      <span key={tag} className="px-2.5 py-1 bg-surface-hover text-muted text-xs rounded-full">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Reviews section */}
            <div>
              <h2 className="text-xl font-bold mb-4">
                Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="text-muted text-sm">Aún no hay reviews para este proveedor.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div key={review.id} className="bg-surface border border-border rounded-xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {review.profile?.full_name?.[0] || '?'}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{review.profile?.full_name || 'Usuario'}</p>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <svg key={s} className={`w-3 h-3 ${s <= (review.rating || 0) ? 'text-amber-400' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            ))}
                          </div>
                        </div>
                      </div>
                      {review.title && <p className="font-medium text-sm mb-1">{review.title}</p>}
                      {review.comment && <p className="text-sm text-muted">{review.comment}</p>}
                      {review.event_type && (
                        <p className="text-xs text-muted mt-2">
                          Tipo de evento: {review.event_type}
                          {review.event_date && ` | ${new Date(review.event_date).toLocaleDateString('es-MX')}`}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="bg-surface border border-border rounded-2xl p-5 sticky top-20">
              <h3 className="font-semibold mb-4">Información</h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Categoría</span>
                  <span>{provider.category?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Ciudad</span>
                  <span>{provider.city}, {provider.state}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Rating</span>
                  <span>{provider.rating_average.toFixed(1)}/5</span>
                </div>
                {provider.min_price && (
                  <div className="flex justify-between">
                    <span className="text-muted">Precio</span>
                    <span>${provider.min_price.toLocaleString()} - ${provider.max_price?.toLocaleString()} {provider.currency}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-border mt-4 pt-4 space-y-2">
                {provider.contact_email && (
                  <a href={`mailto:${provider.contact_email}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <span>📧</span> {provider.contact_email}
                  </a>
                )}
                {provider.contact_phone && (
                  <a href={`tel:${provider.contact_phone}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <span>📞</span> {provider.contact_phone}
                  </a>
                )}
                {provider.instagram && (
                  <a href={`https://instagram.com/${provider.instagram}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <span>📸</span> @{provider.instagram}
                  </a>
                )}
                {provider.website && (
                  <a href={provider.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <span>🌐</span> Sitio web
                  </a>
                )}
              </div>

              <Link
                href={`/chat?q=Quiero más información sobre ${provider.name}`}
                className="block w-full text-center mt-4 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors text-sm"
              >
                Preguntar a la IA sobre este proveedor
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
