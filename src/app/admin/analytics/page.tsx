'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface AnalyticsData {
  topSearches: { query: string; count: number }[];
  topProviders: { name: string; rating_average: number; rating_count: number }[];
  dailySearches: { date: string; count: number }[];
  conversionRate: number;
  totalSearches: number;
  totalPaidUsers: number;
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchAnalytics = async () => {
      const [searchLogs, providers, paidUsers, totalUsers] = await Promise.all([
        supabase.from('search_logs').select('query, created_at').order('created_at', { ascending: false }).limit(500),
        supabase.from('providers').select('name, rating_average, rating_count').eq('status', 'approved').order('rating_count', { ascending: false }).limit(10),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('has_paid', true),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
      ]);

      // Aggregate top searches
      const searchCounts = new Map<string, number>();
      searchLogs.data?.forEach((s) => {
        const q = s.query.toLowerCase().trim();
        searchCounts.set(q, (searchCounts.get(q) || 0) + 1);
      });
      const topSearches = Array.from(searchCounts.entries())
        .map(([query, count]) => ({ query, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Daily search aggregation
      const dailyCounts = new Map<string, number>();
      searchLogs.data?.forEach((s) => {
        const date = new Date(s.created_at).toISOString().split('T')[0];
        dailyCounts.set(date, (dailyCounts.get(date) || 0) + 1);
      });
      const dailySearches = Array.from(dailyCounts.entries())
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-14);

      const total = totalUsers.count || 1;
      const paid = paidUsers.count || 0;

      setData({
        topSearches,
        topProviders: providers.data || [],
        dailySearches,
        conversionRate: (paid / total) * 100,
        totalSearches: searchLogs.data?.length || 0,
        totalPaidUsers: paid,
      });
      setLoading(false);
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Analíticas</h1>
        <div className="animate-pulse text-muted">Cargando analíticas...</div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Analíticas</h1>

      {/* Key metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-xl p-5">
          <p className="text-sm text-muted">Total búsquedas</p>
          <p className="text-2xl font-bold text-primary">{data.totalSearches}</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-5">
          <p className="text-sm text-muted">Usuarios de pago</p>
          <p className="text-2xl font-bold text-green-500">{data.totalPaidUsers}</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-5">
          <p className="text-sm text-muted">Tasa de conversión</p>
          <p className="text-2xl font-bold text-violet-500">{data.conversionRate.toFixed(1)}%</p>
        </div>
      </div>

      {/* Daily searches chart (simple bar chart) */}
      {data.dailySearches.length > 0 && (
        <div className="bg-surface border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Búsquedas por día (últimos 14 días)</h2>
          <div className="flex items-end gap-1 h-32">
            {data.dailySearches.map((d) => {
              const maxCount = Math.max(...data.dailySearches.map((s) => s.count));
              const height = maxCount > 0 ? (d.count / maxCount) * 100 : 0;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted">{d.count}</span>
                  <div
                    className="w-full bg-primary/20 rounded-t"
                    style={{ height: `${Math.max(height, 4)}%` }}
                  >
                    <div className="w-full h-full bg-primary rounded-t opacity-60" />
                  </div>
                  <span className="text-[9px] text-muted rotate-45 origin-left">
                    {d.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top searches */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Búsquedas más comunes</h2>
          {data.topSearches.length === 0 ? (
            <p className="text-sm text-muted">No hay datos aún</p>
          ) : (
            <div className="space-y-2">
              {data.topSearches.map((s, i) => (
                <div key={i} className="flex items-center justify-between py-1.5">
                  <p className="text-sm truncate flex-1 mr-4">{s.query}</p>
                  <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top providers */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Proveedores más valorados</h2>
          {data.topProviders.length === 0 ? (
            <p className="text-sm text-muted">No hay datos aún</p>
          ) : (
            <div className="space-y-2">
              {data.topProviders.map((p, i) => (
                <div key={i} className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted w-5">{i + 1}.</span>
                    <p className="text-sm">{p.name}</p>
                  </div>
                  <span className="text-xs text-muted">
                    {p.rating_average.toFixed(1)} ({p.rating_count} reviews)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
