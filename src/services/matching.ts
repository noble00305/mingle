import { supabase } from '../config/supabase';
import type {
  VibeScore, VibeDimensions, Profile, PromptAnswer,
  RecommendationCard,
} from '../types';
import { computeVibeScore, getDistanceKm } from './vibeEngine';

// Re-export for backward compatibility
export { computeVibeScore } from './vibeEngine';

// ============================================================
// Daily Recommendation Generator
// ============================================================

export async function generateDailyRecommendations(userId: string, isPremium: boolean) {
  const maxRecs = isPremium ? 5 : 3;

  // Check if already generated today
  const { data: existing } = await supabase
    .from('daily_recommendations')
    .select('id')
    .eq('user_id', userId)
    .eq('batch_date', new Date().toISOString().split('T')[0]);

  if (existing && existing.length >= maxRecs) {
    return; // Already generated
  }

  // 1. Get my profile & preferences
  const { data: myProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!myProfile) throw new Error('프로필을 먼저 완성해주세요');

  const { data: myAnswers } = await supabase
    .from('prompt_answers')
    .select('*, question:prompt_questions(*)')
    .eq('user_id', userId);

  // 2. Get all questions for scoring
  const { data: questions } = await supabase
    .from('prompt_questions')
    .select('*');

  // 3. Find candidates (opposite gender, within age range, not blocked, not already matched)
  const oppositeGender = myProfile.gender === 'male' ? 'female' : 'male';
  const maxDist = isPremium ? 99999 : (myProfile.preferred_distance_km || 30);

  const { data: candidates } = await supabase
    .from('profiles')
    .select('*, user:users!inner(*)')
    .eq('gender', oppositeGender)
    .gte('age', myProfile.preferred_age_min)
    .lte('age', myProfile.preferred_age_max)
    .neq('user_id', userId);

  if (!candidates || candidates.length === 0) return;

  // 4. Filter: remove blocked users and existing matches
  const { data: blocks } = await supabase
    .from('blocks')
    .select('blocked_id')
    .eq('blocker_id', userId);
  const blockedIds = new Set((blocks || []).map(b => b.blocked_id));

  const { data: activeMatches } = await supabase
    .from('matches')
    .select('user_a, user_b')
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .in('status', ['blind', 'reveal_pending', 'revealed']);

  const matchedIds = new Set(
    (activeMatches || []).flatMap(m => [m.user_a, m.user_b]).filter(id => id !== userId)
  );

  // 5. Filter candidates first (before any scoring queries)
  const validCandidates = candidates.filter(candidate => {
    if (blockedIds.has(candidate.user_id)) return false;
    if (matchedIds.has(candidate.user_id)) return false;
    const user = (candidate as { user?: { is_active?: boolean; is_banned?: boolean } }).user;
    if (!user?.is_active || user?.is_banned) return false;

    // Distance check
    if (myProfile.latitude && myProfile.longitude && candidate.latitude && candidate.longitude) {
      const distance = getDistanceKm(
        myProfile.latitude, myProfile.longitude,
        candidate.latitude, candidate.longitude
      );
      if (distance > maxDist) return false;
    }
    return true;
  });

  // 6. Batch-fetch ALL candidate answers in one query (N+1 → 1)
  const candidateIds = validCandidates.map(c => c.user_id);
  const { data: allAnswers } = await supabase
    .from('prompt_answers')
    .select('*, question:prompt_questions(*)')
    .in('user_id', candidateIds);

  // Group answers by user_id
  const answersByUser = new Map<string, PromptAnswer[]>();
  for (const answer of (allAnswers || [])) {
    const list = answersByUser.get(answer.user_id) || [];
    list.push(answer);
    answersByUser.set(answer.user_id, list);
  }

  // 7. Score each candidate (no more DB calls in loop)
  const scored: Array<{ userId: string; score: number; distance: number; dims: VibeDimensions }> = [];

  for (const candidate of validCandidates) {
    const theirAnswers = answersByUser.get(candidate.user_id);
    if (!theirAnswers || theirAnswers.length === 0) continue;

    let distance = 0;
    if (myProfile.latitude && myProfile.longitude && candidate.latitude && candidate.longitude) {
      distance = getDistanceKm(
        myProfile.latitude, myProfile.longitude,
        candidate.latitude, candidate.longitude
      );
    }

    const vibe = computeVibeScore(myAnswers || [], theirAnswers, questions || []);

    scored.push({
      userId: candidate.user_id,
      score: vibe.total,
      distance,
      dims: {
        values: vibe.values,
        lifestyle: vibe.lifestyle,
        communication: vibe.communication,
        interest: vibe.interest,
        depth: vibe.depth,
      },
    });
  }

  // 6. Sort by vibe score (highest first), take top N
  scored.sort((a, b) => b.score - a.score);
  const topN = scored.slice(0, maxRecs);

  // 7. Save vibe scores & recommendations
  for (const rec of topN) {
    // Ensure consistent user ordering for vibe_scores
    const [userA, userB] = [userId, rec.userId].sort();

    const { data: vibeData } = await supabase
      .from('vibe_scores')
      .upsert({
        user_a: userA,
        user_b: userB,
        score_values: rec.dims.values,
        score_lifestyle: rec.dims.lifestyle,
        score_communication: rec.dims.communication,
        score_interest: rec.dims.interest,
        score_depth: rec.dims.depth,
      })
      .select()
      .single();

    await supabase.from('daily_recommendations').insert({
      user_id: userId,
      recommended_user_id: rec.userId,
      vibe_score_id: vibeData?.id,
      batch_date: new Date().toISOString().split('T')[0],
    });
  }
}

// ============================================================
// Fetch today's recommendations with full profile data
// ============================================================

export async function getTodayRecommendations(userId: string): Promise<RecommendationCard[]> {
  const today = new Date().toISOString().split('T')[0];

  const { data: recs } = await supabase
    .from('daily_recommendations')
    .select(`
      *,
      profile:profiles!daily_recommendations_recommended_user_id_fkey(*),
      vibe:vibe_scores(*)
    `)
    .eq('user_id', userId)
    .eq('batch_date', today)
    .eq('status', 'pending')
    .order('recommended_at');

  if (!recs || recs.length === 0) return [];

  // Batch-fetch all prompts for recommended users (N+1 → 1)
  const recUserIds = recs.map(r => r.recommended_user_id);
  const { data: allPrompts } = await supabase
    .from('prompt_answers')
    .select('*, question:prompt_questions(*)')
    .in('user_id', recUserIds);

  const promptsByUser = new Map<string, PromptAnswer[]>();
  for (const p of (allPrompts || [])) {
    const list = promptsByUser.get(p.user_id) || [];
    list.push(p);
    promptsByUser.set(p.user_id, list);
  }

  return recs.map(rec => {
    const vibe = rec.vibe as VibeScore | null;
    return {
      recommendation: rec,
      profile: rec.profile as Profile,
      prompts: promptsByUser.get(rec.recommended_user_id) || [],
      vibeDimensions: vibe ? {
        values: vibe.score_values,
        lifestyle: vibe.score_lifestyle,
        communication: vibe.score_communication,
        interest: vibe.score_interest,
        depth: vibe.score_depth,
      } : { values: 50, lifestyle: 50, communication: 50, interest: 50, depth: 50 },
      vibeTotal: vibe?.total_score || 50,
      isBlurred: true,
    };
  });
}

// ============================================================
// Actions on recommendations
// ============================================================

export async function likeRecommendation(recId: string, userId: string, targetUserId: string) {
  // Check active match count (max 3)
  const { data: countData } = await supabase.rpc('get_active_match_count', { p_user_id: userId });
  if (countData && countData >= 3) {
    throw new Error('동시 매칭 3개 제한! 기존 대화를 종료해주세요.');
  }

  // Update recommendation status
  await supabase
    .from('daily_recommendations')
    .update({ status: 'liked', acted_at: new Date().toISOString() })
    .eq('id', recId);

  // Check if the other person also liked us (mutual match)
  const { data: mutual } = await supabase
    .from('daily_recommendations')
    .select('id')
    .eq('user_id', targetUserId)
    .eq('recommended_user_id', userId)
    .eq('status', 'liked')
    .single();

  if (mutual) {
    // Create match!
    const [userA, userB] = [userId, targetUserId].sort();
    const { data: match } = await supabase
      .from('matches')
      .insert({ user_a: userA, user_b: userB })
      .select()
      .single();

    return { matched: true, matchId: match?.id };
  }

  return { matched: false };
}

export async function passRecommendation(recId: string) {
  await supabase
    .from('daily_recommendations')
    .update({ status: 'passed', acted_at: new Date().toISOString() })
    .eq('id', recId);
}

export async function rewindRecommendation(recId: string, userId: string, isPremium: boolean) {
  if (!isPremium) throw new Error('Mingle+ 전용 기능입니다');

  // Check daily limit
  const { data: count } = await supabase.rpc('get_today_rewind_count', { p_user_id: userId });
  if (count && count >= 3) throw new Error('오늘의 되감기 횟수를 모두 사용했어요 (3회/일)');

  // Revert to pending
  await supabase
    .from('daily_recommendations')
    .update({ status: 'pending', acted_at: null })
    .eq('id', recId);

  // Log rewind
  await supabase.from('rewinds').insert({
    user_id: userId,
    recommendation_id: recId,
  });
}
