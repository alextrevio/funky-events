'use client';

import Link from 'next/link';
import { Header } from '@/components/layout/header';

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6">🎉</div>
          <h1 className="text-3xl font-bold mb-3">¡Pago exitoso!</h1>
          <p className="text-muted mb-8">
            Ya tienes acceso completo a Funky Spot. Disfruta de recomendaciones
            ilimitadas, el catálogo completo y tips exclusivos.
          </p>
          <Link
            href="/chat"
            className="inline-block px-8 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors"
          >
            Continuar con el chat
          </Link>
        </div>
      </main>
    </div>
  );
}
