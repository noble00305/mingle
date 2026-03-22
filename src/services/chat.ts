import { supabase } from '../config/supabase';
import type { Match, Message, Icebreaker, ChatRoom, Profile } from '../types';
import { RealtimeChannel } from '@supabase/supabase-js';

// ============================================================
// BLIND CHAT SERVICE
// Core flow: Match → 3-day blind chat → Mutual reveal → Connect
// ============================================================

// ============================================================
// Icebreaker Generation
// ============================================================

const ICEBREAKER_TEMPLATES = {
  day1: [
    '두 분 다 {keyword}에 관심이 있으시네요! 관련해서 최근 가장 기억에 남는 일은?',
    '{keyword}를 좋아하시는 공통점이 있어요 ☕ 서로의 이야기를 들어볼까요?',
    '프로필을 보니 {keyword}에 대한 생각이 비슷해 보여요! 더 이야기해볼까요?',
  ],
  day2: [
    '상대방의 "{answer}" 답변에 대해 어떻게 생각하세요? 공감이 되나요?',
    '어제 대화가 즐거웠다면, 오늘은 조금 더 깊은 이야기를 해볼까요? 💬',
    '서로의 가치관에 대해 이야기해보는 건 어떨까요? 의외의 공통점이 있을지도!',
  ],
  day3: [
    '3일간 대화를 나눠보니 어떠세요? 서로의 첫인상이 궁금하지 않으세요? 👀',
    '블라인드 채팅의 마지막 날이에요! 얼굴을 공개할 준비가 되셨나요? 💜',
    '목소리와 대화로 알게 된 상대방, 이제 얼굴도 확인해볼 시간이에요! ✨',
  ],
};

async function generateIcebreaker(
  matchId: string,
  dayNumber: number,
  userAId: string,
  userBId: string
): Promise<string> {
  // Get both users' answers for context
  const { data: answersA } = await supabase
    .from('prompt_answers')
    .select('answer_text, question:prompt_questions(question_text, category)')
    .eq('user_id', userAId);

  const { data: answersB } = await supabase
    .from('prompt_answers')
    .select('answer_text, question:prompt_questions(question_text, category)')
    .eq('user_id', userBId);

  // Find common keywords
  const textA = (answersA || []).map(a => a.answer_text).join(' ');
  const textB = (answersB || []).map(a => a.answer_text).join(' ');
  const commonWords = ['카페', '운동', '음악', '여행', '독서', '요리', '산책', '영화', '러닝']
    .filter(w => textA.includes(w) && textB.includes(w));
  const keyword = commonWords[0] || '비슷한 관심사';

  // Pick template based on day
  const templates = ICEBREAKER_TEMPLATES[`day${dayNumber}` as keyof typeof ICEBREAKER_TEMPLATES] || ICEBREAKER_TEMPLATES.day1;
  const template = templates[Math.floor(Math.random() * templates.length)];

  // Fill in template
  let text = template
    .replace('{keyword}', keyword)
    .replace('{answer}', (answersB || [])[0]?.answer_text?.slice(0, 30) || '...');

  // Save icebreaker
  await supabase.from('icebreakers').upsert({
    match_id: matchId,
    day_number: dayNumber,
    suggestion_text: text,
  });

  return text;
}

// ============================================================
// Match & Chat Management
// ============================================================

export async function getActiveMatches(userId: string): Promise<ChatRoom[]> {
  const { data: matches } = await supabase
    .from('matches')
    .select('*')
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .in('status', ['blind', 'reveal_pending', 'revealed', 'connected'])
    .order('created_at', { ascending: false });

  if (!matches) return [];

  const rooms: ChatRoom[] = [];

  for (const match of matches) {
    const otherUserId = match.user_a === userId ? match.user_b : match.user_a;

    // Get other person's profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', otherUserId)
      .single();

    if (!profile) continue;

    // Get last message
    const { data: messages } = await supabase
      .from('messages')
      .select('*')
      .eq('match_id', match.id)
      .order('created_at', { ascending: false })
      .limit(1);

    // Get unread count
    const { count: unreadCount } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('match_id', match.id)
      .neq('sender_id', userId)
      .eq('is_read', false);

    // Get today's icebreaker
    const { data: icebreaker } = await supabase
      .from('icebreakers')
      .select('*')
      .eq('match_id', match.id)
      .eq('day_number', match.current_day)
      .single();

    // Calculate current day based on time
    const currentDay = calculateDay(match.blind_started_at);

    rooms.push({
      match: {
        ...match,
        current_day: currentDay as 1 | 2 | 3,
        other_profile: profile,
        last_message: messages?.[0] || undefined,
        unread_count: unreadCount || 0,
      },
      otherProfile: profile,
      messages: [],
      icebreaker: icebreaker || null,
      isRevealed: match.status === 'revealed' || match.status === 'connected',
      currentDay,
    });
  }

  return rooms;
}

function calculateDay(blindStartedAt: string): number {
  const start = new Date(blindStartedAt);
  const now = new Date();
  const hoursDiff = (now.getTime() - start.getTime()) / (1000 * 60 * 60);

  if (hoursDiff < 24) return 1;
  if (hoursDiff < 48) return 2;
  return 3;
}

// ============================================================
// Messaging
// ============================================================

export async function loadMessages(matchId: string, limit = 50): Promise<Message[]> {
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: true })
    .limit(limit);

  return data || [];
}

export async function sendMessage(
  matchId: string,
  senderId: string,
  content: string,
  type: 'text' | 'voice' = 'text',
  voiceUrl?: string,
  voiceDuration?: number
): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      match_id: matchId,
      sender_id: senderId,
      content,
      message_type: type,
      voice_url: voiceUrl || null,
      voice_duration_sec: voiceDuration || null,
    })
    .select()
    .single();

  if (error) throw error;

  // Check if we should advance the day or generate new icebreaker
  const { data: match } = await supabase
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (match) {
    const newDay = calculateDay(match.blind_started_at);
    if (newDay > match.current_day) {
      // Advance day
      const updateFields: any = { current_day: newDay };
      if (newDay === 2) updateFields.day2_started_at = new Date().toISOString();
      if (newDay === 3) updateFields.day3_started_at = new Date().toISOString();

      await supabase.from('matches').update(updateFields).eq('id', matchId);

      // Generate icebreaker for new day
      const otherUserId = match.user_a === senderId ? match.user_b : match.user_a;
      const iceText = await generateIcebreaker(matchId, newDay, senderId, otherUserId);

      // Send as system message
      await supabase.from('messages').insert({
        match_id: matchId,
        sender_id: senderId,
        content: iceText,
        message_type: 'icebreaker',
      });
    }
  }

  return data;
}

export async function markMessagesAsRead(matchId: string, userId: string) {
  await supabase
    .from('messages')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('match_id', matchId)
    .neq('sender_id', userId)
    .eq('is_read', false);
}

// ============================================================
// Face Reveal Flow
// ============================================================

export async function requestReveal(matchId: string, userId: string) {
  // Check match is on day 3+
  const { data: match } = await supabase
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (!match) throw new Error('매치를 찾을 수 없어요');

  const currentDay = calculateDay(match.blind_started_at);
  if (currentDay < 3) throw new Error('3일차 이후에 얼굴을 공개할 수 있어요');

  // Insert consent
  const { error } = await supabase.from('reveal_consents').insert({
    match_id: matchId,
    user_id: userId,
  });

  if (error && error.code !== '23505') throw error; // 23505 = already exists (duplicate)

  // The trigger (check_mutual_reveal) handles the rest:
  // - If only one consent: status → 'reveal_pending'
  // - If both consents: status → 'revealed'

  // Send system message
  const { data: consents } = await supabase
    .from('reveal_consents')
    .select('id')
    .eq('match_id', matchId);

  if (consents && consents.length >= 2) {
    await supabase.from('messages').insert({
      match_id: matchId,
      sender_id: userId,
      content: '🎉 서로의 얼굴이 공개되었어요! 첫인상은 어떠세요?',
      message_type: 'system',
    });
    return { revealed: true };
  } else {
    await supabase.from('messages').insert({
      match_id: matchId,
      sender_id: userId,
      content: '상대방이 얼굴 공개를 원하고 있어요! 👀',
      message_type: 'system',
    });
    return { revealed: false, pending: true };
  }
}

// ============================================================
// End Chat / Report
// ============================================================

export async function endMatch(matchId: string, userId: string) {
  await supabase.from('matches').update({
    status: 'ended',
    ended_at: new Date().toISOString(),
    ended_by: userId,
  }).eq('id', matchId);

  // System message
  await supabase.from('messages').insert({
    match_id: matchId,
    sender_id: userId,
    content: '대화가 종료되었습니다.',
    message_type: 'system',
  });
}

export async function reportUser(
  reporterId: string,
  reportedUserId: string,
  matchId: string | null,
  reason: string,
  description?: string
) {
  await supabase.from('reports').insert({
    reporter_id: reporterId,
    reported_user_id: reportedUserId,
    match_id: matchId,
    reason,
    description: description || null,
  });

  // Also block
  await supabase.from('blocks').upsert({
    blocker_id: reporterId,
    blocked_id: reportedUserId,
  });

  // End match if exists
  if (matchId) {
    await endMatch(matchId, reporterId);
  }
}

// ============================================================
// Realtime Subscription
// ============================================================

export function subscribeToMessages(
  matchId: string,
  onNewMessage: (msg: Message) => void
): RealtimeChannel {
  const channel = supabase
    .channel(`messages:${matchId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `match_id=eq.${matchId}`,
      },
      (payload) => {
        onNewMessage(payload.new as Message);
      }
    )
    .subscribe();

  return channel;
}

export function subscribeToMatchUpdates(
  matchId: string,
  onUpdate: (match: Match) => void
): RealtimeChannel {
  const channel = supabase
    .channel(`match:${matchId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'matches',
        filter: `id=eq.${matchId}`,
      },
      (payload) => {
        onUpdate(payload.new as Match);
      }
    )
    .subscribe();

  return channel;
}

export function unsubscribe(channel: RealtimeChannel) {
  supabase.removeChannel(channel);
}
