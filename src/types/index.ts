// ============================================================
// MINGLE MVP - Type Definitions
// ============================================================

import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

// ============================================================
// Navigation Types
// ============================================================

export type ChatStackParamList = {
  ChatList: undefined;
  ChatRoom: {
    matchId: string;
    otherProfile: {
      id: string;
      nickname: string;
      age: number;
      photo: string;
    };
    vibeScore: number;
    currentDay: number;
    isRevealed: boolean;
  };
};

export type ProfileStackParamList = {
  ProfileMain: undefined;
  EditVoice: undefined;
  EditPrompts: undefined;
  EditPhotos: undefined;
  IdealType: undefined;
  Privacy: undefined;
};

export type MainTabParamList = {
  Discover: undefined;
  Chats: NavigatorScreenParams<ChatStackParamList>;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Premium: undefined;
};

// Screen prop helpers
export type RootScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
export type ChatScreenProps<T extends keyof ChatStackParamList> =
  NativeStackScreenProps<ChatStackParamList, T>;

// Type-safe navigation declaration
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

export interface User {
  id: string;
  phone: string;
  is_active: boolean;
  is_banned: boolean;
  is_premium: boolean;
  premium_started_at?: string | null;
  premium_expires_at: string | null;
  phone_verified: boolean;
  face_verified: boolean;
  work_verified: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  nickname: string;
  age: number;
  gender: 'male' | 'female';
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  photo_urls: string[];
  voice_url: string | null;
  voice_duration_sec: number | null;
  face_ref_url: string | null;
  preferred_age_min: number;
  preferred_age_max: number;
  preferred_distance_km: number;
  dating_purpose: 'serious' | 'casual' | 'friends';
}

export interface PromptQuestion {
  id: number;
  question_text: string;
  category: 'values' | 'lifestyle' | 'communication' | 'interest' | 'depth';
}

export interface PromptAnswer {
  id: string;
  user_id: string;
  question_id: number;
  answer_text: string;
  keywords: string[];
  sentiment_score: number | null;
  question?: PromptQuestion;
}

export interface VibeScore {
  id: string;
  user_a: string;
  user_b: string;
  score_values: number;
  score_lifestyle: number;
  score_communication: number;
  score_interest: number;
  score_depth: number;
  total_score: number;
}

export type VibeDimensions = {
  values: number;
  lifestyle: number;
  communication: number;
  interest: number;
  depth: number;
};

export interface DailyRecommendation {
  id: string;
  user_id: string;
  recommended_user_id: string;
  vibe_score_id: string | null;
  status: 'pending' | 'liked' | 'passed' | 'expired';
  batch_date: string;
  recommended_at: string;
  // Joined data
  profile?: Profile;
  prompts?: PromptAnswer[];
  vibe?: VibeScore;
}

export type MatchStatus = 'blind' | 'reveal_pending' | 'revealed' | 'connected' | 'ended';

export interface Match {
  id: string;
  user_a: string;
  user_b: string;
  status: MatchStatus;
  blind_started_at: string;
  reveal_requested_by: string | null;
  revealed_at: string | null;
  ended_at: string | null;
  current_day: 1 | 2 | 3;
  created_at: string;
  // Joined
  other_profile?: Profile;
  other_prompts?: PromptAnswer[];
  vibe?: VibeScore;
  last_message?: Message;
  unread_count?: number;
}

export type MessageType = 'text' | 'voice' | 'icebreaker' | 'system';

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  message_type: MessageType;
  voice_url: string | null;
  voice_duration_sec: number | null;
  is_read: boolean;
  created_at: string;
}

export interface Icebreaker {
  id: string;
  match_id: string;
  day_number: number;
  suggestion_text: string;
  is_used: boolean;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  match_id: string | null;
  reason: 'fake_profile' | 'harassment' | 'spam' | 'scam' | 'inappropriate' | 'catfishing' | 'religion_proselytize' | 'other';
  description: string | null;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: 'free' | 'mingle_plus';
  price_krw: number;
  started_at: string;
  expires_at: string | null;
  is_active: boolean;
}

// ============================================================
// App State Types
// ============================================================

export interface OnboardingData {
  phone: string;
  nickname: string;
  age: number;
  gender: 'male' | 'female';
  selectedQuestionIds: number[];
  answers: Record<number, string>;
  photoUris: string[];
  voiceUri: string | null;
  faceRefUri: string | null;
  latitude: number | null;
  longitude: number | null;
  datingPurpose: 'serious' | 'casual' | 'friends';
}

export interface RecommendationCard {
  recommendation: DailyRecommendation;
  profile: Profile;
  prompts: PromptAnswer[];
  vibeDimensions: VibeDimensions;
  vibeTotal: number;
  isBlurred: true;
}

export interface ChatRoom {
  match: Match;
  otherProfile: Profile;
  messages: Message[];
  icebreaker: Icebreaker | null;
  isRevealed: boolean;
  currentDay: number;
}
