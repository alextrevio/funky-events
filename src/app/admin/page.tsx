'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Stats {
  totalProviders: number;
  pendingProviders: number;
  totalReviews: number;
  pendingReviews: number;
  totalUsers: number;
  paidUsers: number;
  totalRevenue: number;
  recentSearches: { query: string; created_at: string }[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchStats = async () => {
      const [providers, pendingProviders, reviews, pendingReviews, users, paidUsers, transactions, searches] =
        await Promise.all([
          supabase.from('providers').select('id', { count: 'exact', head: true }),
          supabase.from('providers').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          supabase.from('reviews').select('id', { count: 'exact', head: true }),
          supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending_link'),
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('has_paid', true),
          supabase.from('transactions').select('amount').eq('status', 'completed'),
          supabase.from('search_logs').select('query, created_at').order('created_at', { ascending: false }).limit(10),
        ]);

      const totalRevenue = transactions.data?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      setStats({
        totalProviders: providers.count || 0,
        pendingProviders: pendingProviders.count || 0,
        totalReviews: reviews.count || 0,
        pendingReviews: pendingReviews.count || 0,
        totalUsers: users.count || 0,
        paidUsers: paidUsers.count || 0,
        totalRevenue,
        recentSearches: searches.data || [],
      });
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-surface border border-border rounded-xl p-5 animate-pulse">
              <div className="h-4 w-20 bg-surface-hover rounded mb-3" />
              <div className="h-8 w-16 bg-surface-hover rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { label: 'Proveedores', value: stats.totalProviders, sub: `${stats.pendingProviders} pendientes`, color: 'text-primary' },
    { label: 'Reviews', value: stats.totalReviews, sub: `${stats.pendingReviews} pendientes`, color: 'text-amber-500' },
    { label: 'Usuarios', value: stats.totalUsers, sub: `${stats.paidUsers} de pago`, color: 'text-green-500' },
    { label: 'Ingresos', value: `$${stats.totalRevenue.toLocaleString()} MXN`, sub: 'Total acumulado', color: 'text-violet-500' },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-surface border border-border rounded-xl p-5">
            <p className="text-sm text-muted mb-1">{card.label}</p>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-xs text-muted mt-1">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="bg-surface border border-border rounded-xl p-5">
        <h2 className="font-semibold mb-4">Búsquedas recientes</h2>
        {stats.recentSearches.length === 0 ? (
          <p className="text-sm text-muted">No hay búsquedas aún.</p>
        ) : (
          <div className="space-y-2">
            {stats.recentSearches.map((s, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <p className="text-sm truncate flex-1 mr-4">{s.query}</p>
                <span className="text-xs text-muted flex-shrink-0">
                  {new Date(s.created_at).toLocaleString('es-MX')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
