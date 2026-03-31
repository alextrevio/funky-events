'use client';

import type { Provider } from '@/types/database';
import Link from 'next/link';

const TIER_STYLES = {
  platinum: { label: 'Platinum', bg: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300' },
  gold: { label: 'Gold', bg: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  bronze: { label: 'Bronze', bg: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`w-4 h-4 ${star <= Math.round(rating) ? 'text-amber-400' : 'text-gray-200 dark:text-gray-700'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="text-sm text-muted ml-1">
        {rating.toFixed(1)} ({0})
      </span>
    </div>
  );
}

interface ProviderCardProps {
  provider: Provider;
}

export function ProviderCard({ provider }: ProviderCardProps) {
  const tier = TIER_STYLES[provider.tier];

  return (
    <Link
      href={`/providers/${provider.slug}`}
      className="group block bg-surface border border-border rounded-2xl overflow-hidden hover:shadow-md hover:border-primary/30 transition-all"
    >
      {/* Cover image or gradient */}
      <div className="h-40 bg-gradient-to-br from-primary/10 to-primary/5 relative overflow-hidden">
        {provider.cover_image_url ? (
          <img
            src={provider.cover_image_url}
            alt={provider.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-4xl opacity-30">{provider.category?.icon || '✨'}</span>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${tier.bg}`}>
            {tier.label}
          </span>
        </div>
      </div>

      <div className="p-4">
        {/* Representative */}
        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex-shrink-0 overflow-hidden">
            {provider.representative_photo_url ? (
              <img
                src={provider.representative_photo_url}
                alt={provider.representative_name || ''}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary text-sm font-bold">
                {provider.name[0]}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
              {provider.name}
            </h3>
            {provider.representative_name && (
              <p className="text-xs text-muted truncate">{provider.representative_name}</p>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted line-clamp-2 mb-3">
          {provider.short_description || provider.description}
        </p>

        {/* Rating */}
        <StarRating rating={provider.rating_average} />

        {/* Footer */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <span className="text-xs text-muted">
            📍 {provider.city}, {provider.state}
          </span>
          {provider.min_price && (
            <span className="text-xs font-medium">
              ${provider.min_price.toLocaleString()} {provider.currency}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
