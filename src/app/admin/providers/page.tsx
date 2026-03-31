'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Provider, ProviderCategory, ProviderTier, ProviderStatus } from '@/types/database';

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [categories, setCategories] = useState<ProviderCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [statusFilter, setStatusFilter] = useState<ProviderStatus | 'all'>('all');
  const supabase = createClient();

  const fetchProviders = async () => {
    let query = supabase
      .from('providers')
      .select('*, category:provider_categories(*)')
      .order('created_at', { ascending: false });

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const [{ data: provs }, { data: cats }] = await Promise.all([
      query,
      supabase.from('provider_categories').select('*').order('name'),
    ]);

    setProviders(provs || []);
    setCategories(cats || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchProviders();
  }, [statusFilter]);

  const updateProviderStatus = async (id: string, status: ProviderStatus) => {
    await supabase.from('providers').update({ status }).eq('id', id);
    fetchProviders();
  };

  const updateProviderTier = async (id: string, tier: ProviderTier) => {
    await supabase.from('providers').update({ tier }).eq('id', id);
    fetchProviders();
  };

  const deleteProvider = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este proveedor?')) return;
    await supabase.from('providers').delete().eq('id', id);
    fetchProviders();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Proveedores</h1>
        <button
          onClick={() => { setEditingProvider(null); setShowForm(true); }}
          className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
        >
          + Nuevo proveedor
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === s
                ? 'bg-primary text-white border-primary'
                : 'bg-surface border-border text-muted hover:text-foreground'
            }`}
          >
            {s === 'all' ? 'Todos' : s === 'pending' ? 'Pendientes' : s === 'approved' ? 'Aprobados' : 'Rechazados'}
          </button>
        ))}
      </div>

      {/* Providers table */}
      {loading ? (
        <div className="animate-pulse text-muted">Cargando proveedores...</div>
      ) : (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-hover">
                  <th className="text-left p-4 font-medium text-muted">Proveedor</th>
                  <th className="text-left p-4 font-medium text-muted">Categoría</th>
                  <th className="text-left p-4 font-medium text-muted">Tier</th>
                  <th className="text-left p-4 font-medium text-muted">Status</th>
                  <th className="text-left p-4 font-medium text-muted">Ciudad</th>
                  <th className="text-left p-4 font-medium text-muted">Rating</th>
                  <th className="text-right p-4 font-medium text-muted">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {providers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted">
                      No hay proveedores
                    </td>
                  </tr>
                ) : (
                  providers.map((p) => (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface-hover transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                            {p.name[0]}
                          </div>
                          <div>
                            <p className="font-medium">{p.name}</p>
                            <p className="text-xs text-muted">{p.contact_email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-muted">{p.category?.name || '-'}</td>
                      <td className="p-4">
                        <select
                          value={p.tier}
                          onChange={(e) => updateProviderTier(p.id, e.target.value as ProviderTier)}
                          className="text-xs bg-transparent border border-border rounded-lg px-2 py-1"
                        >
                          <option value="bronze">Bronze</option>
                          <option value="gold">Gold</option>
                          <option value="platinum">Platinum</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <select
                          value={p.status}
                          onChange={(e) => updateProviderStatus(p.id, e.target.value as ProviderStatus)}
                          className={`text-xs border rounded-lg px-2 py-1 ${
                            p.status === 'approved' ? 'bg-green-50 border-green-200 text-green-700' :
                            p.status === 'pending' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                            'bg-red-50 border-red-200 text-red-700'
                          }`}
                        >
                          <option value="pending">Pendiente</option>
                          <option value="approved">Aprobado</option>
                          <option value="rejected">Rechazado</option>
                        </select>
                      </td>
                      <td className="p-4 text-muted">{p.city}</td>
                      <td className="p-4 text-muted">{p.rating_average.toFixed(1)}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => { setEditingProvider(p); setShowForm(true); }}
                          className="text-primary hover:underline text-xs mr-3"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => deleteProvider(p.id)}
                          className="text-red-500 hover:underline text-xs"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Provider Form Modal */}
      {showForm && (
        <ProviderFormModal
          provider={editingProvider}
          categories={categories}
          onClose={() => { setShowForm(false); setEditingProvider(null); }}
          onSaved={() => { setShowForm(false); setEditingProvider(null); fetchProviders(); }}
        />
      )}
    </div>
  );
}

function ProviderFormModal({
  provider,
  categories,
  onClose,
  onSaved,
}: {
  provider: Provider | null;
  categories: ProviderCategory[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: provider?.name || '',
    slug: provider?.slug || '',
    description: provider?.description || '',
    short_description: provider?.short_description || '',
    category_id: provider?.category_id || '',
    tier: provider?.tier || 'bronze' as string,
    status: provider?.status || 'pending' as string,
    representative_name: provider?.representative_name || '',
    contact_email: provider?.contact_email || '',
    contact_phone: provider?.contact_phone || '',
    website: provider?.website || '',
    instagram: provider?.instagram || '',
    city: provider?.city || '',
    state: provider?.state || '',
    min_price: provider?.min_price?.toString() || '',
    max_price: provider?.max_price?.toString() || '',
    tags: provider?.tags?.join(', ') || '',
    highlights: provider?.highlights?.join(', ') || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const data = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      description: form.description,
      short_description: form.short_description || null,
      category_id: form.category_id || null,
      tier: form.tier,
      status: form.status,
      representative_name: form.representative_name || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      website: form.website || null,
      instagram: form.instagram || null,
      city: form.city,
      state: form.state,
      min_price: form.min_price ? Number(form.min_price) : null,
      max_price: form.max_price ? Number(form.max_price) : null,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      highlights: form.highlights ? form.highlights.split(',').map((h) => h.trim()).filter(Boolean) : [],
    };

    if (provider) {
      await supabase.from('providers').update(data).eq('id', provider.id);
    } else {
      await supabase.from('providers').insert(data);
    }

    setSaving(false);
    onSaved();
  };

  const inputClass = 'w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-surface border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <h2 className="text-xl font-bold mb-6">{provider ? 'Editar' : 'Nuevo'} Proveedor</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Nombre *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Slug</label>
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputClass} placeholder="auto-generado" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Categoría</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className={inputClass}>
                <option value="">Seleccionar...</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Tier</label>
              <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} className={inputClass}>
                <option value="bronze">Bronze</option>
                <option value="gold">Gold</option>
                <option value="platinum">Platinum</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Ciudad *</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Estado *</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputClass} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Representante</label>
              <input value={form.representative_name} onChange={(e) => setForm({ ...form, representative_name: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Email contacto</label>
              <input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Teléfono</label>
              <input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Instagram</label>
              <input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className={inputClass} placeholder="@usuario" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Precio mínimo</label>
              <input type="number" value={form.min_price} onChange={(e) => setForm({ ...form, min_price: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Precio máximo</label>
              <input type="number" value={form.max_price} onChange={(e) => setForm({ ...form, max_price: e.target.value })} className={inputClass} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Descripción corta</label>
            <input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className={inputClass} />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Descripción completa *</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} rows={3} required />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Website</label>
            <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={inputClass} />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Tags (separados por coma)</label>
            <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className={inputClass} placeholder="boda, premium, CDMX" />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Highlights (separados por coma)</label>
            <input value={form.highlights} onChange={(e) => setForm({ ...form, highlights: e.target.value })} className={inputClass} placeholder="10 años de experiencia, 500+ eventos" />
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-border">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-muted hover:text-foreground transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50">
              {saving ? 'Guardando...' : provider ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
