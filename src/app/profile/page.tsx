'use client';

import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/layout/header';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-pulse text-muted">Cargando...</div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center text-center px-4">
          <div>
            <p className="text-muted mb-4">Necesitas iniciar sesión para ver tu perfil.</p>
            <Link href="/auth/login" className="text-primary hover:underline font-medium">
              Iniciar sesión
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Mi Perfil</h1>

        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold">
              {profile?.full_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{profile?.full_name || 'Usuario'}</h2>
              <p className="text-sm text-muted">{user.email}</p>
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Plan</span>
              <span className={profile?.has_paid ? 'text-green-500 font-medium' : 'text-muted'}>
                {profile?.has_paid ? 'Acceso Completo' : 'Gratuito'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">Mensajes usados</span>
              <span>{profile?.free_messages_used || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">Miembro desde</span>
              <span>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString('es-MX') : '-'}</span>
            </div>
          </div>

          {!profile?.has_paid && (
            <div className="border-t border-border pt-4">
              <Link
                href="/chat"
                className="block w-full text-center py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors text-sm"
              >
                Desbloquear acceso completo - $500 MXN
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
