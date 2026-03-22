import { supabase, uploadFile, BUCKETS } from '../config/supabase';
import type { OnboardingData, Profile, User } from '../types';

// ============================================================
// Phone Auth (OTP via Supabase)
// ============================================================

export async function sendOTP(phone: string) {
  // Format Korean phone: 01012345678 → +821012345678
  const formatted = phone.startsWith('0')
    ? `+82${phone.slice(1)}`
    : phone;

  const { error } = await supabase.auth.signInWithOtp({ phone: formatted });
  if (error) throw new Error(`OTP 전송 실패: ${error.message}`);
  return formatted;
}

export async function verifyOTP(phone: string, code: string) {
  const { data, error } = await supabase.auth.verifyOtp({
    phone,
    token: code,
    type: 'sms',
  });
  if (error) throw new Error(`인증 실패: ${error.message}`);
  return data;
}

// ============================================================
// User & Profile Creation (Onboarding)
// ============================================================

export async function completeOnboarding(data: OnboardingData) {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) throw new Error('인증되지 않은 사용자');

  const userId = authData.user.id;

  // 1. Create user record
  const { error: userErr } = await supabase.from('users').upsert({
    id: userId,
    phone: data.phone,
    phone_verified: true,
    face_verified: !!data.faceRefUri,
  });
  if (userErr) throw userErr;

  // 2. Upload photos
  const photoUrls: string[] = [];
  for (let i = 0; i < data.photoUris.length; i++) {
    const uri = data.photoUris[i];
    const response = await fetch(uri);
    const blob = await response.blob();
    const path = `${userId}/photo_${i}.jpg`;
    await uploadFile(BUCKETS.PHOTOS, path, blob, 'image/jpeg');
    photoUrls.push(path);
  }

  // 3. Upload voice
  let voiceUrl: string | null = null;
  if (data.voiceUri) {
    const response = await fetch(data.voiceUri);
    const blob = await response.blob();
    voiceUrl = `${userId}/voice.m4a`;
    await uploadFile(BUCKETS.VOICE, voiceUrl, blob, 'audio/m4a');
  }

  // 4. Upload face verification
  let faceRefUrl: string | null = null;
  if (data.faceRefUri) {
    const response = await fetch(data.faceRefUri);
    const blob = await response.blob();
    faceRefUrl = `${userId}/face_ref.jpg`;
    await uploadFile(BUCKETS.FACE, faceRefUrl, blob, 'image/jpeg');
  }

  // 5. Create profile
  const { error: profileErr } = await supabase.from('profiles').upsert({
    user_id: userId,
    nickname: data.nickname,
    age: data.age,
    gender: data.gender,
    latitude: data.latitude,
    longitude: data.longitude,
    photo_urls: photoUrls,
    voice_url: voiceUrl,
    face_ref_url: faceRefUrl,
    preferred_age_min: Math.max(18, data.age - 5),
    preferred_age_max: data.age + 5,
    preferred_distance_km: 30,
    dating_purpose: data.datingPurpose,
  });
  if (profileErr) throw profileErr;

  // 6. Save prompt answers
  for (const questionId of data.selectedQuestionIds) {
    const answerText = data.answers[questionId];
    if (!answerText) continue;

    const { error: ansErr } = await supabase.from('prompt_answers').upsert({
      user_id: userId,
      question_id: questionId,
      answer_text: answerText,
    });
    if (ansErr) throw ansErr;
  }

  return userId;
}

// ============================================================
// Session
// ============================================================

export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  return data;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function deleteAccount() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // Delete all user data (cascades handle related tables)
  await supabase.from('users').delete().eq('id', user.id);
  await supabase.auth.signOut();
}
