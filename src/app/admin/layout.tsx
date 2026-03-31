'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: '📊' },
  { href: '/admin/providers', label: 'Proveedores', icon: '🏢' },
  { href: '/admin/reviews', label: 'Reviews', icon: '⭐' },
  { href: '/admin/analytics', label: 'Analíticas', icon: '📈' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !profile?.is_admin) {
      router.push('/');
    }
  }, [loading, profile, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted">Cargando...</div>
      </div>
    );
  }

  if (!profile?.is_admin) return null;

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-surface border-r border-border flex-shrink-0 hidden md:block">
        <div className="p-6">
          <Link href="/" className="text-xl font-bold text-primary">
            Funky Spot
          </Link>
          <p className="text-xs text-muted mt-1">Panel de Administración</p>
        </div>

        <nav className="px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted hover:text-foreground hover:bg-surface-hover'
                }`}
              >
                <span>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 w-64 p-4 border-t border-border">
          <Link href="/chat" className="flex items-center gap-2 text-sm text-muted hover:text-primary transition-colors">
            ← Volver al chat
          </Link>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-surface border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-primary">Admin</span>
          <div className="flex gap-2">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`p-2 rounded-lg text-sm ${
                  pathname === item.href ? 'bg-primary/10 text-primary' : 'text-muted'
                }`}
              >
                {item.icon}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-auto md:p-8 p-4 pt-16 md:pt-8">
        {children}
      </main>
    </div>
  );
}
