export type ProviderTier = 'gold' | 'platinum' | 'bronze';
export type ProviderStatus = 'pending' | 'approved' | 'rejected';
export type ReviewStatus = 'pending_link' | 'link_approved' | 'completed' | 'rejected';
export type EventType = 'wedding' | 'corporate' | 'social' | 'quinceañera' | 'other';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  has_paid: boolean;
  free_messages_used: number;
  created_at: string;
  updated_at: string;
}

export interface ProviderCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  created_at: string;
}

export interface Provider {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string | null;
  category_id: string;
  tier: ProviderTier;
  status: ProviderStatus;
  logo_url: string | null;
  cover_image_url: string | null;
  representative_photo_url: string | null;
  representative_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website: string | null;
  instagram: string | null;
  city: string;
  state: string;
  min_price: number | null;
  max_price: number | null;
  currency: string;
  rating_average: number;
  rating_count: number;
  tags: string[];
  highlights: string[];
  created_at: string;
  updated_at: string;
  category?: ProviderCategory;
}

export interface Review {
  id: string;
  provider_id: string;
  user_id: string;
  status: ReviewStatus;
  rating: number;
  title: string | null;
  comment: string | null;
  event_date: string | null;
  event_type: EventType | null;
  review_link_token: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  provider?: Provider;
  profile?: Profile;
}

export interface Transaction {
  id: string;
  user_id: string;
  stripe_payment_intent_id: string | null;
  stripe_customer_id: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  description: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string | null;
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  provider_ids: string[];
  created_at: string;
}

export interface SearchLog {
  id: string;
  user_id: string | null;
  query: string;
  results_count: number;
  category_id: string | null;
  created_at: string;
}
