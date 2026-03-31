-- Funky Spot - Initial Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- PROFILES (extends Supabase auth.users)
-- ============================================
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  has_paid BOOLEAN DEFAULT FALSE,
  free_messages_used INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- PROVIDER CATEGORIES
-- ============================================
CREATE TABLE public.provider_categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.provider_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories are viewable by everyone" ON public.provider_categories
  FOR SELECT USING (true);

CREATE POLICY "Only admins can manage categories" ON public.provider_categories
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Seed default categories
INSERT INTO public.provider_categories (name, slug, description, icon) VALUES
  ('Venues', 'venues', 'Salones, haciendas, jardines y espacios para tu evento', '🏛️'),
  ('Música y DJ', 'musica-dj', 'Bandas, DJs, grupos musicales y entretenimiento', '🎵'),
  ('Fotografía', 'fotografia', 'Fotógrafos y videógrafos profesionales', '📸'),
  ('Catering', 'catering', 'Banquetes, coctelería y servicio de alimentos', '🍽️'),
  ('Decoración', 'decoracion', 'Diseño floral, iluminación y ambientación', '🌸'),
  ('Wedding Planner', 'wedding-planner', 'Coordinadores y organizadores de eventos', '📋'),
  ('Vestidos y Trajes', 'vestidos-trajes', 'Diseñadores, boutiques y alquiler de vestuario', '👗'),
  ('Pastelería', 'pasteleria', 'Pasteles, mesas de dulces y postres', '🎂'),
  ('Invitaciones', 'invitaciones', 'Papelería, diseño gráfico e invitaciones digitales', '💌'),
  ('Transporte', 'transporte', 'Limosinas, autos clásicos y transporte para invitados', '🚗');

-- ============================================
-- PROVIDERS
-- ============================================
CREATE TABLE public.providers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  short_description TEXT,
  category_id UUID REFERENCES public.provider_categories(id) ON DELETE SET NULL,
  tier TEXT CHECK (tier IN ('gold', 'platinum', 'bronze')) DEFAULT 'bronze',
  status TEXT CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  logo_url TEXT,
  cover_image_url TEXT,
  representative_photo_url TEXT,
  representative_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  website TEXT,
  instagram TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  min_price NUMERIC,
  max_price NUMERIC,
  currency TEXT DEFAULT 'MXN',
  rating_average NUMERIC DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  highlights TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_providers_category ON public.providers(category_id);
CREATE INDEX idx_providers_status ON public.providers(status);
CREATE INDEX idx_providers_tier ON public.providers(tier);
CREATE INDEX idx_providers_city ON public.providers(city);
CREATE INDEX idx_providers_rating ON public.providers(rating_average DESC);

ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved providers are viewable by everyone" ON public.providers
  FOR SELECT USING (status = 'approved' OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ));

CREATE POLICY "Only admins can manage providers" ON public.providers
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- ============================================
-- REVIEWS
-- ============================================
CREATE TABLE public.reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  provider_id UUID REFERENCES public.providers(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  status TEXT CHECK (status IN ('pending_link', 'link_approved', 'completed', 'rejected')) DEFAULT 'pending_link',
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  comment TEXT,
  event_date DATE,
  event_type TEXT CHECK (event_type IN ('wedding', 'corporate', 'social', 'quinceañera', 'other')),
  review_link_token UUID DEFAULT uuid_generate_v4(),
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reviews_provider ON public.reviews(provider_id);
CREATE INDEX idx_reviews_status ON public.reviews(status);
CREATE INDEX idx_reviews_token ON public.reviews(review_link_token);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Completed reviews are viewable by everyone" ON public.reviews
  FOR SELECT USING (status = 'completed' OR user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ));

CREATE POLICY "Users can create reviews" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews" ON public.reviews
  FOR UPDATE USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ));

-- Function to update provider rating when a review is completed
CREATE OR REPLACE FUNCTION public.update_provider_rating()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND NEW.rating IS NOT NULL THEN
    UPDATE public.providers
    SET
      rating_average = (
        SELECT COALESCE(AVG(rating), 0)
        FROM public.reviews
        WHERE provider_id = NEW.provider_id AND status = 'completed'
      ),
      rating_count = (
        SELECT COUNT(*)
        FROM public.reviews
        WHERE provider_id = NEW.provider_id AND status = 'completed'
      ),
      updated_at = NOW()
    WHERE id = NEW.provider_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_provider_rating();

-- ============================================
-- TRANSACTIONS (Stripe payments)
-- ============================================
CREATE TABLE public.transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  stripe_payment_intent_id TEXT,
  stripe_customer_id TEXT,
  amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'MXN',
  status TEXT CHECK (status IN ('pending', 'completed', 'failed', 'refunded')) DEFAULT 'pending',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_user ON public.transactions(user_id);
CREATE INDEX idx_transactions_stripe ON public.transactions(stripe_payment_intent_id);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ));

-- ============================================
-- CHAT MESSAGES
-- ============================================
CREATE TABLE public.chat_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_id TEXT NOT NULL,
  role TEXT CHECK (role IN ('user', 'assistant', 'system')) NOT NULL,
  content TEXT NOT NULL,
  provider_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_session ON public.chat_messages(session_id);
CREATE INDEX idx_chat_user ON public.chat_messages(user_id);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own messages" ON public.chat_messages
  FOR SELECT USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ));

CREATE POLICY "Users can create messages" ON public.chat_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- SEARCH LOGS (Analytics)
-- ============================================
CREATE TABLE public.search_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  query TEXT NOT NULL,
  results_count INTEGER DEFAULT 0,
  category_id UUID REFERENCES public.provider_categories(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_search_logs_date ON public.search_logs(created_at DESC);

ALTER TABLE public.search_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view search logs" ON public.search_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Anyone can create search logs" ON public.search_logs
  FOR INSERT WITH CHECK (true);

-- ============================================
-- Updated at trigger helper
-- ============================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_providers_updated_at
  BEFORE UPDATE ON public.providers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
