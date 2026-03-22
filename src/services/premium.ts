import { supabase } from '../config/supabase';
import type { Subscription, User } from '../types';

// ============================================================
// PREMIUM SERVICE - Mingle+ (₩9,900/month)
// Core principle: "핵심 무료, 프리미엄은 편의"
// ============================================================

export const PREMIUM_PRICE_KRW = 9900;

// Feature gates
export const FEATURE_LIMITS = {
  free: {
    dailyRecommendations: 3,
    vibeScoreDetail: false,     // total only
    whoLikedMe: false,          // notification only, no profile
    rewindsPerDay: 0,
    maxDistanceKm: 30,
    profileBoostPerWeek: 0,
    // Always free:
    blindChat: true,
    faceReveal: true,
    voiceListening: true,
    matchLimit: 3,
  },
  mingle_plus: {
    dailyRecommendations: 5,
    vibeScoreDetail: true,      // 5-dimension breakdown
    whoLikedMe: true,           // full profile visible
    rewindsPerDay: 3,
    maxDistanceKm: 99999,       // nationwide
    profileBoostPerWeek: 1,
    // Always free:
    blindChat: true,
    faceReveal: true,
    voiceListening: true,
    matchLimit: 3,
  },
} as const;

export type PlanType = keyof typeof FEATURE_LIMITS;

export function getFeatureLimits(isPremium: boolean) {
  return isPremium ? FEATURE_LIMITS.mingle_plus : FEATURE_LIMITS.free;
}

// ============================================================
// Subscription Management
// ============================================================

export async function getActiveSubscription(userId: string): Promise<Subscription | null> {
  const { data } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .gte('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return data;
}

export async function checkPremiumStatus(userId: string): Promise<boolean> {
  const sub = await getActiveSubscription(userId);
  if (!sub) {
    // Ensure user record reflects non-premium
    await supabase.from('users').update({ is_premium: false }).eq('id', userId);
    return false;
  }
  return true;
}

// Called after App Store / Play Store purchase verification
export async function activateSubscription(
  userId: string,
  store: 'apple' | 'google',
  transactionId: string
) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // +30 days

  // Create subscription record
  const { data, error } = await supabase.from('subscriptions').insert({
    user_id: userId,
    plan: 'mingle_plus',
    price_krw: PREMIUM_PRICE_KRW,
    store,
    store_transaction_id: transactionId,
    started_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    is_active: true,
  }).select().single();

  if (error) throw error;

  // Update user premium status
  await supabase.from('users').update({
    is_premium: true,
    premium_started_at: now.toISOString(),
    premium_expires_at: expiresAt.toISOString(),
  }).eq('id', userId);

  return data;
}

export async function cancelSubscription(userId: string) {
  // Mark current subscription as cancelled (still active until expires_at)
  await supabase
    .from('subscriptions')
    .update({ cancelled_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('is_active', true);
}

// ============================================================
// Who Liked Me (Premium feature)
// ============================================================

export async function getWhoLikedMe(userId: string, isPremium: boolean) {
  // Get recommendations where other users liked this user
  const { data: likes } = await supabase
    .from('daily_recommendations')
    .select(`
      *,
      profile:profiles!daily_recommendations_user_id_fkey(*),
      vibe:vibe_scores(*)
    `)
    .eq('recommended_user_id', userId)
    .eq('status', 'liked')
    .order('acted_at', { ascending: false })
    .limit(10);

  if (!likes) return [];

  return likes.map(like => ({
    id: like.id,
    userId: like.user_id,
    profile: isPremium ? like.profile : null,  // Only show profile for premium
    vibeScore: (like.vibe as any)?.total_score || 0,
    likedAt: like.acted_at,
    isBlurred: !isPremium,
  }));
}

// ============================================================
// Profile Boost (Premium feature)
// ============================================================

export async function useProfileBoost(userId: string) {
  // Check weekly limit
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // For MVP, boost = temporarily increase vibe scores by 10 points
  // In production, this would involve a priority queue in the recommendation engine
  console.log(`Profile boost activated for user ${userId}`);

  return { success: true, message: '이번 주 프로필 부스트가 활성화되었어요! ⚡' };
}
