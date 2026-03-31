'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/header';
import { ProviderCard } from '@/components/providers/provider-card';
import { createClient } from '@/lib/supabase/client';
import type { Provider, ProviderCategory, ProviderTier } from '@/types/database';

export default function ProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [categories, setCategories] = useState<ProviderCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTier, setSelectedTier] = useState<ProviderTier | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchData = async () => {
      const [{ data: cats }, { data: provs }] = await Promise.all([
        supabase.from('provider_categories').select('*').order('name'),
        supabase
          .from('providers')
          .select('*, category:provider_categories(*)')
          .eq('status', 'approved')
          .order('tier', { ascending: true })
          .order('rating_average', { ascending: false }),
      ]);

      setCategories(cats || []);
      setProviders(provs || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = providers.filter((p) => {
    if (selectedCategory && p.category_id !== selectedCategory) return false;
    if (selectedTier && p.tier !== selectedTier) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Proveedores</h1>
          <p className="text-muted">
            Proveedores verificados y evaluados por expertos. Sin sesgos, solo calidad real.
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, ciudad o categoría..."
            className="w-full max-w-md px-4 py-3 bg-surface border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-full text-sm border transition-colors ${
              !selectedCategory
                ? 'bg-primary text-white border-primary'
                : 'bg-surface border-border hover:border-primary/30 text-muted hover:text-foreground'
            }`}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface border-border hover:border-primary/30 text-muted hover:text-foreground'
              }`}
            >
              {cat.icon} {cat.name}
            </button>
          ))}
        </div>

        {/* Tier filter */}
        <div className="flex gap-2 mb-8">
          {(['platinum', 'gold', 'bronze'] as ProviderTier[]).map((tier) => (
            <button
              key={tier}
              onClick={() => setSelectedTier(tier === selectedTier ? null : tier)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedTier === tier
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface border-border text-muted hover:text-foreground'
              }`}
            >
              {tier.charAt(0).toUpperCase() + tier.slice(1)}
            </button>
          ))}
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-surface border border-border rounded-2xl overflow-hidden animate-pulse">
                <div className="h-40 bg-surface-hover" />
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-hover" />
                    <div className="space-y-1.5">
                      <div className="w-24 h-4 bg-surface-hover rounded" />
                      <div className="w-16 h-3 bg-surface-hover rounded" />
                    </div>
                  </div>
                  <div className="w-full h-3 bg-surface-hover rounded" />
                  <div className="w-2/3 h-3 bg-surface-hover rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-4xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold mb-1">No se encontraron proveedores</h3>
            <p className="text-muted text-sm">
              Intenta con otros filtros o{' '}
              <button
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedTier(null);
                  setSearchQuery('');
                }}
                className="text-primary hover:underline"
              >
                limpia los filtros
              </button>
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
