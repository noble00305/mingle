-- ============================================================
-- MINGLE MVP - Complete Database Schema
-- Supabase (PostgreSQL) 
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for text similarity

-- ============================================================
-- 1. USERS & AUTH
-- ============================================================

CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true,
  is_banned BOOLEAN DEFAULT false,
  ban_reason TEXT,
  report_count INT DEFAULT 0,
  
  -- Premium
  is_premium BOOLEAN DEFAULT false,
  premium_started_at TIMESTAMPTZ,
  premium_expires_at TIMESTAMPTZ,
  
  -- Verification levels
  phone_verified BOOLEAN DEFAULT false,
  face_verified BOOLEAN DEFAULT false,
  work_verified BOOLEAN DEFAULT false
);

-- ============================================================
-- 2. PROFILES
-- ============================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  
  -- Basic info
  nickname TEXT NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 10),
  age INT NOT NULL CHECK (age BETWEEN 18 AND 100),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  
  -- Location (for proximity matching)
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  city TEXT,
  
  -- Photos (stored as Supabase Storage URLs, displayed blurred)
  photo_urls TEXT[] DEFAULT '{}',
  
  -- Voice profile (Supabase Storage URL, 30sec max)
  voice_url TEXT,
  voice_duration_sec INT,
  
  -- Face verification reference (not shown to others)
  face_ref_url TEXT,
  
  -- Dating preferences
  preferred_age_min INT DEFAULT 20,
  preferred_age_max INT DEFAULT 40,
  preferred_distance_km INT DEFAULT 30,
  dating_purpose TEXT CHECK (dating_purpose IN ('serious', 'casual', 'friends')),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. PROMPTS & ANSWERS (for Vibe Score)
-- ============================================================

CREATE TABLE public.prompt_questions (
  id SERIAL PRIMARY KEY,
  question_text TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('values', 'lifestyle', 'communication', 'interest', 'depth')),
  is_active BOOLEAN DEFAULT true
);

-- Seed prompts (25개, 5차원 × 5개)
-- ★ = 온보딩 필수 답변
INSERT INTO public.prompt_questions (question_text, category) VALUES
  -- 가치관 (values)
  ('내 인생에서 절대 타협 못하는 가치는?', 'values'),                      -- ★ 필수
  ('연인에게 가장 중요하다고 생각하는 한 가지는?', 'values'),
  ('10년 후 나는 어떤 사람이고 싶나요?', 'values'),
  ('돈과 시간 중 하나만 무한히 가질 수 있다면?', 'values'),
  ('가족이란 나에게 어떤 의미인가요?', 'values'),
  -- 라이프스타일 (lifestyle)
  ('이상적인 주말 하루를 시간대별로 그려본다면?', 'lifestyle'),              -- ★ 필수
  ('퇴근 후 집에 오면 가장 먼저 하는 일은?', 'lifestyle'),
  ('여행 스타일은? (계획파 vs 즉흥파, 도시 vs 자연)', 'lifestyle'),
  ('혼자만의 시간 vs 함께하는 시간, 어디에 더 에너지가 충전돼요?', 'lifestyle'),
  ('요즘 빠져있는 음식이나 카페가 있다면?', 'lifestyle'),
  -- 소통 (communication)
  ('상대방과 갈등이 생기면 어떻게 풀어가나요?', 'communication'),           -- ★ 필수
  ('연락 스타일은? (빈도, 전화 vs 문자, 답장 속도)', 'communication'),
  ('상대방에게 서운할 때 바로 말하는 편인가요?', 'communication'),
  ('대화할 때 가장 매력을 느끼는 순간은?', 'communication'),
  ('침묵이 편한 사이가 좋은가요, 수다스러운 사이가 좋은가요?', 'communication'),
  -- 관심사 (interest)
  ('요즘 가장 몰두하고 있는 것은?', 'interest'),                            -- ★ 필수
  ('최근에 봤던 영화/드라마/책 중 추천하고 싶은 건?', 'interest'),
  ('배워보고 싶은 것이 있다면?', 'interest'),
  ('버킷리스트 TOP 3는?', 'interest'),
  ('돈 걱정 없이 1년을 보낼 수 있다면 뭘 하고 싶어요?', 'interest'),
  -- 정서적 깊이 (depth)
  ('최근 가장 감동받았던 순간은?', 'depth'),                                -- ★ 필수
  ('인생에서 가장 큰 전환점이 된 경험은?', 'depth'),
  ('가장 창피했던 순간을 한 문장으로?', 'depth'),
  ('나를 가장 잘 아는 친구가 나를 한마디로 표현한다면?', 'depth'),
  ('살면서 가장 용기 냈던 순간은?', 'depth');

CREATE TABLE public.prompt_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_id INT NOT NULL REFERENCES public.prompt_questions(id),
  answer_text TEXT NOT NULL CHECK (char_length(answer_text) BETWEEN 20 AND 200),
  
  -- NLP analysis results (computed by Edge Function)
  keywords TEXT[] DEFAULT '{}',
  sentiment_score FLOAT,  -- -1.0 to 1.0
  -- embedding VECTOR(384),  -- Phase 2: pgvector 활성화 후 사용
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, question_id)
);

-- ============================================================
-- 4. VIBE SCORE & MATCHING
-- ============================================================

-- Pre-computed vibe scores between user pairs
CREATE TABLE public.vibe_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_a UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_b UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  
  -- 5-dimension scores (0-100)
  score_values INT DEFAULT 0,
  score_lifestyle INT DEFAULT 0,
  score_communication INT DEFAULT 0,
  score_interest INT DEFAULT 0,
  score_depth INT DEFAULT 0,
  
  -- Weighted total (0-100)
  total_score INT GENERATED ALWAYS AS (
    (score_values * 30 + score_lifestyle * 25 + score_communication * 20 + 
     score_interest * 15 + score_depth * 10) / 100
  ) STORED,
  
  computed_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_a, user_b),
  CHECK (user_a < user_b)  -- ensure consistent ordering
);

-- Daily recommendations
CREATE TABLE public.daily_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recommended_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  vibe_score_id UUID REFERENCES public.vibe_scores(id),
  
  -- Status tracking
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'liked', 'passed', 'expired')),
  recommended_at TIMESTAMPTZ DEFAULT NOW(),
  acted_at TIMESTAMPTZ,
  
  -- Which daily batch (for 3/5 per day logic)
  batch_date DATE DEFAULT CURRENT_DATE,
  
  UNIQUE(user_id, recommended_user_id, batch_date)
);

-- Rewind history (premium feature)
CREATE TABLE public.rewinds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recommendation_id UUID NOT NULL REFERENCES public.daily_recommendations(id),
  rewound_at TIMESTAMPTZ DEFAULT NOW(),
  rewind_date DATE DEFAULT CURRENT_DATE
);

-- ============================================================
-- 5. MATCHES & BLIND CHAT
-- ============================================================

CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_a UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_b UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  
  -- Blind chat state machine
  status TEXT DEFAULT 'blind' CHECK (status IN (
    'blind',          -- Day 1-3: chatting without photos
    'reveal_pending', -- One side requested reveal
    'revealed',       -- Both agreed, photos shown
    'connected',      -- Exchanged contact info
    'ended'           -- One or both ended the chat
  )),
  
  -- Tracking
  blind_started_at TIMESTAMPTZ DEFAULT NOW(),
  reveal_requested_by UUID REFERENCES public.users(id),
  reveal_requested_at TIMESTAMPTZ,
  revealed_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  ended_by UUID REFERENCES public.users(id),
  
  -- Day tracking (Day 1/2/3)
  current_day INT DEFAULT 1 CHECK (current_day BETWEEN 1 AND 3),
  day2_started_at TIMESTAMPTZ,
  day3_started_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_a, user_b),
  CHECK (user_a < user_b)
);

-- Chat messages (E2E encrypted in production)
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  
  -- Content (would be encrypted in production)
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'voice', 'icebreaker', 'system')),
  
  -- For voice messages
  voice_url TEXT,
  voice_duration_sec INT,
  
  -- Read tracking
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Icebreaker suggestions (AI-generated per match)
CREATE TABLE public.icebreakers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  day_number INT NOT NULL CHECK (day_number BETWEEN 1 AND 3),
  suggestion_text TEXT NOT NULL,
  is_used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(match_id, day_number)
);

-- ============================================================
-- 6. FACE REVEAL CONSENT
-- ============================================================

CREATE TABLE public.reveal_consents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  consented_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(match_id, user_id)
);

-- ============================================================
-- 7. REPORTING & SAFETY
-- ============================================================

CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reported_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  match_id UUID REFERENCES public.matches(id),
  
  reason TEXT NOT NULL CHECK (reason IN (
    'fake_profile', 'harassment', 'spam', 'scam',
    'inappropriate', 'catfishing', 'religion_proselytize', 'other'
  )),
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'actioned', 'dismissed')),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE public.blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(blocker_id, blocked_id)
);

-- ============================================================
-- 8. PREMIUM & PAYMENTS
-- ============================================================

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'mingle_plus')),
  price_krw INT DEFAULT 9900,
  
  -- App Store / Play Store receipt
  store TEXT CHECK (store IN ('apple', 'google')),
  store_transaction_id TEXT,
  
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true
);

-- ============================================================
-- 9. INDEXES for Performance
-- ============================================================

-- Profile lookups
CREATE INDEX idx_profiles_user ON public.profiles(user_id);
CREATE INDEX idx_profiles_gender ON public.profiles(gender);
CREATE INDEX idx_profiles_age ON public.profiles(age);
CREATE INDEX idx_profiles_location ON public.profiles USING GIST (
  point(longitude, latitude)
);

-- Matching queries
CREATE INDEX idx_vibe_scores_users ON public.vibe_scores(user_a, user_b);
CREATE INDEX idx_vibe_scores_total ON public.vibe_scores(total_score DESC);
CREATE INDEX idx_daily_recs_user_date ON public.daily_recommendations(user_id, batch_date);
CREATE INDEX idx_daily_recs_status ON public.daily_recommendations(status);

-- Chat queries
CREATE INDEX idx_messages_match ON public.messages(match_id, created_at);
CREATE INDEX idx_messages_unread ON public.messages(match_id, is_read) WHERE NOT is_read;
CREATE INDEX idx_matches_users ON public.matches(user_a, user_b);
CREATE INDEX idx_matches_status ON public.matches(status);

-- Blocks (for filtering)
CREATE INDEX idx_blocks_blocker ON public.blocks(blocker_id);
CREATE INDEX idx_blocks_blocked ON public.blocks(blocked_id);

-- Rewinds (daily limit check)
CREATE INDEX idx_rewinds_user_date ON public.rewinds(user_id, rewind_date);

-- ============================================================
-- 10. ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reveal_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewinds ENABLE ROW LEVEL SECURITY;

-- Users can read/update only their own data
CREATE POLICY "users_own" ON public.users
  FOR ALL USING (auth.uid() = id);

CREATE POLICY "profiles_own_read" ON public.profiles
  FOR SELECT USING (true);  -- profiles are readable by all authenticated users
CREATE POLICY "profiles_own_write" ON public.profiles
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "prompts_own_write" ON public.prompt_answers
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "prompts_read" ON public.prompt_answers
  FOR SELECT USING (true);

-- Recommendations: users see only their own
CREATE POLICY "recs_own" ON public.daily_recommendations
  FOR ALL USING (auth.uid() = user_id);

-- Matches: both participants can read
CREATE POLICY "matches_participant" ON public.matches
  FOR SELECT USING (auth.uid() = user_a OR auth.uid() = user_b);
CREATE POLICY "matches_update" ON public.matches
  FOR UPDATE USING (auth.uid() = user_a OR auth.uid() = user_b);

-- Messages: match participants only
CREATE POLICY "messages_participant" ON public.messages
  FOR ALL USING (
    match_id IN (
      SELECT id FROM public.matches 
      WHERE user_a = auth.uid() OR user_b = auth.uid()
    )
  );

-- Reveal consents: match participants
CREATE POLICY "reveal_own" ON public.reveal_consents
  FOR ALL USING (auth.uid() = user_id);

-- Reports: users create their own
CREATE POLICY "reports_own" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "reports_read" ON public.reports
  FOR SELECT USING (auth.uid() = reporter_id);

-- Blocks
CREATE POLICY "blocks_own" ON public.blocks
  FOR ALL USING (auth.uid() = blocker_id);

-- Subscriptions
CREATE POLICY "subs_own" ON public.subscriptions
  FOR ALL USING (auth.uid() = user_id);

-- Rewinds
CREATE POLICY "rewinds_own" ON public.rewinds
  FOR ALL USING (auth.uid() = user_id);

-- Prompt questions: 인증된 유저만 읽기 가능, 쓰기 불가 (관리자만 시드)
ALTER TABLE public.prompt_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prompt_questions_read" ON public.prompt_questions
  FOR SELECT USING (auth.role() = 'authenticated');

-- Icebreakers: 매치 참여자만 접근 가능
ALTER TABLE public.icebreakers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "icebreakers_participant" ON public.icebreakers
  FOR ALL USING (
    match_id IN (
      SELECT id FROM public.matches
      WHERE user_a = auth.uid() OR user_b = auth.uid()
    )
  );

-- ============================================================
-- 11. DATABASE FUNCTIONS
-- ============================================================

-- Function: Get active match count for a user (max 3 limit)
CREATE OR REPLACE FUNCTION public.get_active_match_count(p_user_id UUID)
RETURNS INT AS $$
  SELECT COUNT(*)::INT FROM public.matches
  WHERE (user_a = p_user_id OR user_b = p_user_id)
    AND status IN ('blind', 'reveal_pending', 'revealed');
$$ LANGUAGE sql STABLE;

-- Function: Check rewind limit (3/day for premium)
CREATE OR REPLACE FUNCTION public.get_today_rewind_count(p_user_id UUID)
RETURNS INT AS $$
  SELECT COUNT(*)::INT FROM public.rewinds
  WHERE user_id = p_user_id AND rewind_date = CURRENT_DATE;
$$ LANGUAGE sql STABLE;

-- Function: Get daily recommendation count
CREATE OR REPLACE FUNCTION public.get_today_rec_count(p_user_id UUID)
RETURNS INT AS $$
  SELECT COUNT(*)::INT FROM public.daily_recommendations
  WHERE user_id = p_user_id AND batch_date = CURRENT_DATE;
$$ LANGUAGE sql STABLE;

-- Function: Advance match day based on time elapsed
CREATE OR REPLACE FUNCTION public.advance_match_day()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-advance day based on 24h intervals
  IF NEW.current_day = 1 AND NEW.blind_started_at + INTERVAL '24 hours' < NOW() THEN
    NEW.current_day := 2;
    NEW.day2_started_at := NOW();
  END IF;
  IF NEW.current_day = 2 AND NEW.day2_started_at + INTERVAL '24 hours' < NOW() THEN
    NEW.current_day := 3;
    NEW.day3_started_at := NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Check mutual reveal and update match status
CREATE OR REPLACE FUNCTION public.check_mutual_reveal()
RETURNS TRIGGER AS $$
DECLARE
  consent_count INT;
BEGIN
  SELECT COUNT(*) INTO consent_count
  FROM public.reveal_consents
  WHERE match_id = NEW.match_id;
  
  IF consent_count >= 2 THEN
    UPDATE public.matches
    SET status = 'revealed', revealed_at = NOW()
    WHERE id = NEW.match_id;
  ELSE
    UPDATE public.matches
    SET status = 'reveal_pending',
        reveal_requested_by = NEW.user_id,
        reveal_requested_at = NOW()
    WHERE id = NEW.match_id AND status = 'blind';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_reveal
  AFTER INSERT ON public.reveal_consents
  FOR EACH ROW EXECUTE FUNCTION public.check_mutual_reveal();

-- Function: Auto-expire stale recommendations
CREATE OR REPLACE FUNCTION public.expire_old_recommendations()
RETURNS void AS $$
  UPDATE public.daily_recommendations
  SET status = 'expired'
  WHERE status = 'pending'
    AND recommended_at < NOW() - INTERVAL '48 hours';
$$ LANGUAGE sql;

-- Function: Ban user after 3 reports
CREATE OR REPLACE FUNCTION public.check_report_threshold()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.users
  SET report_count = report_count + 1
  WHERE id = NEW.reported_user_id;
  
  -- Auto-ban at 3 reports
  IF (SELECT report_count FROM public.users WHERE id = NEW.reported_user_id) >= 3 THEN
    UPDATE public.users
    SET is_banned = true, ban_reason = 'Auto-banned: 3+ reports'
    WHERE id = NEW.reported_user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_report_threshold
  AFTER INSERT ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.check_report_threshold();

-- ============================================================
-- 12. REALTIME SUBSCRIPTIONS (for chat)
-- ============================================================

-- Enable realtime for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reveal_consents;

-- ============================================================
-- 13. STORAGE BUCKETS
-- ============================================================

-- Run these via Supabase Dashboard or API:
-- CREATE BUCKET 'profile-photos' (public: false, file_size_limit: 5MB, allowed_mime_types: image/jpeg, image/png)
-- CREATE BUCKET 'voice-profiles' (public: false, file_size_limit: 2MB, allowed_mime_types: audio/m4a, audio/mp4, audio/mpeg)
-- CREATE BUCKET 'face-verification' (public: false, file_size_limit: 5MB, allowed_mime_types: image/jpeg, image/png)
