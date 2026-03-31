'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';

const SUGGESTIONS = [
  'Me caso en 2026 y busco un venue para 200 personas en CDMX',
  'Necesito un DJ para una boda íntima de 80 personas',
  'Busco fotógrafo y videógrafo para boda en Querétaro',
  'Quiero organizar un evento corporativo para 500 personas',
];

export default function HomePage() {
  const [query, setQuery] = useState('');
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/chat?q=${encodeURIComponent(query.trim())}`);
  };

  const handleSuggestion = (suggestion: string) => {
    router.push(`/chat?q=${encodeURIComponent(suggestion)}`);
  };

  return (
    <>
      <Header />
      <main className="flex-1 flex flex-col items-center justify-center px-4 -mt-14">
        <div className="w-full max-w-2xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 tracking-tight">
            Tu asistente IA
            <br />
            <span className="text-primary">para eventos</span>
          </h1>
          <p className="text-muted text-lg mb-10 max-w-lg mx-auto">
            Encuentra los mejores venues y proveedores. Recomendaciones sin sesgos,
            basadas en calidad real.
          </p>

          <form onSubmit={handleSubmit} className="relative mb-8">
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Describe tu evento ideal..."
                className="w-full px-6 py-4 pr-14 bg-surface border border-border rounded-2xl text-base focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm hover:shadow-md"
                autoFocus
              />
              <button
                type="submit"
                disabled={!query.trim()}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-30"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </form>

          <div className="flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => handleSuggestion(suggestion)}
                className="px-4 py-2 text-sm bg-surface border border-border rounded-full hover:bg-surface-hover hover:border-primary/30 transition-all text-muted hover:text-foreground"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl w-full">
          {[
            { icon: '🎯', title: 'Sin sesgos', desc: 'Recomendaciones basadas en calidad real, no en quién paga más' },
            { icon: '🤖', title: 'IA Experta', desc: 'Un asistente que conoce la industria y te guía paso a paso' },
            { icon: '⭐', title: 'Reviews reales', desc: 'Solo opiniones de personas que realmente contrataron al proveedor' },
          ].map((item) => (
            <div
              key={item.title}
              className="text-center p-6 rounded-2xl bg-surface border border-border"
            >
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="font-semibold mb-1">{item.title}</h3>
              <p className="text-sm text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-muted border-t border-border mt-20">
        <p>Funky Spot &copy; {new Date().getFullYear()}. Todos los derechos reservados.</p>
      </footer>
    </>
  );
}
