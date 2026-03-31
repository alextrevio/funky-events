'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';

interface PaywallModalProps {
  onClose: () => void;
}

export function PaywallModal({ onClose }: PaywallModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    if (!user) {
      window.location.href = '/auth/login';
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-surface border border-border rounded-2xl p-8 max-w-md w-full shadow-xl animate-fade-in-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted hover:text-foreground transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="text-center">
          <div className="text-5xl mb-4">✨</div>
          <h2 className="text-2xl font-bold mb-2">Desbloquea Funky Spot</h2>
          <p className="text-muted mb-6">
            Accede a recomendaciones detalladas, el catálogo completo de proveedores verificados y tips exclusivos de expertos.
          </p>

          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-6">
            <div className="text-3xl font-bold text-primary">$500 <span className="text-base font-normal text-muted">MXN</span></div>
            <p className="text-sm text-muted mt-1">Pago único - Acceso ilimitado</p>
          </div>

          <ul className="text-left space-y-3 mb-6">
            {[
              'Chat ilimitado con la IA experta en eventos',
              'Recomendaciones detalladas de proveedores',
              'Acceso al catálogo completo con filtros avanzados',
              'Tips exclusivos de wedding planners',
              'Reviews verificados de clientes reales',
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {feature}
              </li>
            ))}
          </ul>

          <button
            onClick={handlePayment}
            disabled={loading}
            className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {loading ? 'Procesando...' : user ? 'Desbloquear ahora' : 'Inicia sesión para desbloquear'}
          </button>
        </div>
      </div>
    </div>
  );
}
