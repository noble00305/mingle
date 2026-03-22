import React, { useState, useEffect } from 'react';
import {
  View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { C, PrimaryButton, SecondaryButton, VibeCircle, VibeDimensionBar, PremiumBadge } from '../components/ui';
import { usePremiumStore, useDevChatStore, useMatchingStore, useAuthStore } from '../stores';
import type { RootStackParamList, MainTabParamList } from '../types';
import { alert } from '../lib/alert';
import { DEV_MODE } from '../config/env';

type DiscoverNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Discover'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const MOCK_PROFILES = [
  {
    id: '1', nickname: '서연', age: 28, dist: '2.3km', vibe: 92,
    photo: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=530&fit=crop&crop=face',
    prompts: [
      { q: '요즘 가장 몰두하고 있는 것은?', a: '요리에 빠졌어요. 어제는 태국 커리를 처음 만들어봤는데 의외로 성공!' },
      { q: '내 인생에서 절대 타협 못하는 가치는?', a: '서로의 시간과 공간을 존중하는 것. 함께이되 각자의 세계가 있어야 건강하다고 생각해요.' },
      { q: '5년 후 이상적인 일요일 아침은?', a: '좋아하는 사람이랑 늦잠 자고, 브런치 해먹고, 오후에 같이 산책하는 소소한 하루.' },
    ],
    dims: { 가치관: 95, 라이프스타일: 88, 소통: 90, 관심사: 85, 정서적깊이: 96 },
  },
  {
    id: '2', nickname: '지우', age: 26, dist: '4.1km', vibe: 87,
    photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=530&fit=crop&crop=face',
    prompts: [
      { q: '상대방과의 갈등에서 나의 방식은?', a: '시간을 두고 정리한 후에 차분하게 이야기하는 편이에요.' },
      { q: '요즘 가장 몰두하고 있는 것은?', a: '러닝에 빠져있어요. 한강 러닝크루에서 새벽 공기 마시며 뛰면 살 것 같아요.' },
      { q: '주말에 에너지가 채워지는 순간은?', a: '금요일 밤에 좋아하는 플레이리스트 틀어놓고 맥주 한 캔 마시는 그 순간이요.' },
    ],
    dims: { 가치관: 82, 라이프스타일: 92, 소통: 88, 관심사: 90, 정서적깊이: 84 },
  },
  {
    id: '3', nickname: '하은', age: 29, dist: '1.8km', vibe: 94,
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=530&fit=crop&crop=face',
    prompts: [
      { q: '내 인생에서 절대 타협 못하는 가치는?', a: '유머 감각! 어려운 순간에도 같이 웃을 수 있으면 뭐든 이겨낼 수 있어요.' },
      { q: '가장 창피했던 순간을 한 문장으로?', a: '첫 직장 발표에서 PPT를 거꾸로 틀어놓고 3분을 진행한 적이...' },
      { q: '5년 후 이상적인 일요일 아침은?', a: '바다가 보이는 카페에서 글 쓰면서, 가끔 옆 사람이랑 눈 마주치고 웃는 아침.' },
    ],
    dims: { 가치관: 97, 라이프스타일: 90, 소통: 95, 관심사: 88, 정서적깊이: 96 },
  },
  {
    id: '4', nickname: '민서', age: 27, dist: '3.5km', vibe: 89,
    photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&h=530&fit=crop&crop=face',
    prompts: [
      { q: '요즘 가장 몰두하고 있는 것은?', a: '독립 서점 탐방이요. 매주 새로운 동네 서점 찾아가는 게 소소한 행복.' },
      { q: '상대방과의 갈등에서 나의 방식은?', a: '일단 솔직하게 말하는 편. 돌려 말하다 오해가 커지는 게 더 무서워요.' },
      { q: '5년 후 이상적인 일요일 아침은?', a: '작은 마당 있는 집에서 커피 내리고 고양이랑 노는 평화로운 아침.' },
    ],
    dims: { 가치관: 91, 라이프스타일: 86, 소통: 93, 관심사: 82, 정서적깊이: 90 },
  },
  {
    id: '5', nickname: '수빈', age: 25, dist: '5.2km', vibe: 85,
    photo: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=400&h=530&fit=crop&crop=face',
    prompts: [
      { q: '주말에 에너지가 채워지는 순간은?', a: '친구들이랑 보드게임 카페에서 깔깔대는 시간!' },
      { q: '가장 창피했던 순간을 한 문장으로?', a: '카페에서 인스타 보다가 크게 웃어서 아이스라떼를 키보드에 쏟은 날...' },
      { q: '내 인생에서 절대 타협 못하는 가치는?', a: '진정성. 겉과 속이 다른 사람은 아무리 좋은 조건이어도 힘들어요.' },
    ],
    dims: { 가치관: 88, 라이프스타일: 80, 소통: 85, 관심사: 87, 정서적깊이: 82 },
  },
];

export default function DiscoverScreen() {
  const nav = useNavigation<DiscoverNavProp>();
  const { isPremium, setShowPaywall } = usePremiumStore();
  const { activeChats, addChat } = useDevChatStore();
  const user = useAuthStore(s => s.user);
  const { recommendations, isLoading: recsLoading, loadRecommendations } = useMatchingStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [voicePlaying, setVoicePlaying] = useState(false);

  // 프로덕션: Supabase에서 추천 로드
  useEffect(() => {
    if (!DEV_MODE && user) {
      loadRecommendations(user.id, isPremium);
    }
  }, [user, isPremium]);

  // DEV: mock 데이터 / PROD: Supabase 데이터 → 통합 포맷
  const maxCards = isPremium ? 5 : 3;
  const cards = DEV_MODE
    ? MOCK_PROFILES.slice(0, maxCards)
    : recommendations.slice(0, maxCards).map(rec => ({
        id: rec.recommendation.recommended_user_id,
        nickname: rec.profile.nickname,
        age: rec.profile.age,
        dist: '?km',
        vibe: rec.vibeTotal,
        photo: rec.profile.photo_urls?.[0] || '',
        prompts: rec.prompts.map(p => ({
          q: p.question?.question_text || '',
          a: p.answer_text,
        })),
        dims: {
          가치관: rec.vibeDimensions.values,
          라이프스타일: rec.vibeDimensions.lifestyle,
          소통: rec.vibeDimensions.communication,
          관심사: rec.vibeDimensions.interest,
          정서적깊이: rec.vibeDimensions.depth,
        },
      }));
  const profile = cards[currentIndex];

  if (!DEV_MODE && recsLoading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.pri} />
        <Text style={[s.emptyText, { marginTop: 12 }]}>추천을 불러오는 중...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={s.center}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>✨</Text>
        <Text style={s.emptyTitle}>오늘의 추천을 모두 확인했어요</Text>
        <Text style={s.emptyText}>내일 오후 8시에 새로운 인연이 찾아와요!</Text>
      </View>
    );
  }

  const handleLike = () => {
    const success = addChat(profile);
    if (!success) {
      alert('⚠️ 동시 매칭 3개 제한!', '기존 대화를 종료해야 새 대화를 시작할 수 있어요.');
      return;
    }
    // Navigate into the Chats tab → ChatRoom
    nav.navigate('Chats', {
      screen: 'ChatRoom',
      params: {
        matchId: `match-${profile.id}`,
        otherProfile: {
          id: profile.id,
          nickname: profile.nickname,
          age: profile.age,
          photo: profile.photo,
        },
        vibeScore: profile.vibe,
        currentDay: 1,
        isRevealed: false,
      },
    });
  };

  const handlePass = () => setCurrentIndex(i => Math.min(i + 1, cards.length - 1));

  const handleRewind = () => {
    if (!isPremium) { setShowPaywall(true); return; }
    setCurrentIndex(i => Math.max(0, i - 1));
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <View>
            <View style={s.headerRow}>
              <Text style={s.headerTitle}>오늘의 추천</Text>
              {isPremium && <PremiumBadge />}
            </View>
            <Text style={s.headerSub}>매일 오후 8시 · {isPremium ? '5' : '3'}명</Text>
          </View>
          <View style={s.dots}>
            {cards.map((_, i) => (
              <View key={i} style={[s.dot, i === currentIndex && s.dotActive]} />
            ))}
          </View>
        </View>

        {/* Profile Card */}
        <View style={s.card}>
          <View style={s.photoWrap}>
            <Image source={{ uri: profile.photo }} style={s.photo} blurRadius={28} />
            <View style={s.photoOverlay}>
              <View style={s.lockRow}>
                <Text style={{ color: C.tx3, fontSize: 11 }}>🔒 3일 블라인드 채팅 후 공개</Text>
              </View>
              <View style={s.infoRow}>
                <Text style={s.ageText}>{profile.age}세</Text>
                <Text style={{ color: C.tx3 }}>·</Text>
                <Text style={s.distText}>{profile.dist}</Text>
                <View style={s.verifiedBadge}>
                  <Text style={{ fontSize: 10.5, fontWeight: '600', color: C.suc }}>🛡 인증</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={s.cardBody}>
            {/* Vibe Score */}
            <View style={s.vibeRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.vibeLabel}>Vibe Score</Text>
                <Text style={s.vibeScore}>{profile.vibe}점</Text>
                {!isPremium && (
                  <TouchableOpacity onPress={() => setShowPaywall(true)}>
                    <Text style={s.vibeUnlock}>🔓 상세 분석 →</Text>
                  </TouchableOpacity>
                )}
              </View>
              <VibeCircle score={profile.vibe} size={56} />
            </View>

            {isPremium && (
              <View style={s.dimsBox}>
                <Text style={s.dimsTitle}>⭐ Vibe Score 상세</Text>
                {Object.entries(profile.dims).map(([key, val]) => (
                  <VibeDimensionBar key={key} label={key} value={val} />
                ))}
              </View>
            )}

            {/* Voice */}
            <TouchableOpacity style={s.voiceBtn}
              onPress={() => { setVoicePlaying(true); setTimeout(() => setVoicePlaying(false), 3000); }}>
              <View style={s.voiceIcon}>
                <Text style={{ fontSize: 16, color: '#fff' }}>{voicePlaying ? '🔊' : '🎙'}</Text>
              </View>
              <View>
                <Text style={s.voiceTitle}>음성 메시지</Text>
                <Text style={s.voiceSub}>{voicePlaying ? '재생 중...' : '탭하여 들어보기 · 30초'}</Text>
              </View>
            </TouchableOpacity>

            {/* Prompts (3개) */}
            {profile.prompts.map((p, i) => (
              <View key={i} style={s.promptBox}>
                <Text style={s.promptQ}>{p.q}</Text>
                <Text style={s.promptA}>{p.a}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Actions */}
      <View style={s.actions}>
        <TouchableOpacity style={s.rewindBtn} onPress={handleRewind}>
          <Text style={{ fontSize: 18, color: isPremium ? C.acc2 : C.tx3 }}>⏪</Text>
          {!isPremium && (
            <View style={s.plusBadge}>
              <Text style={{ fontSize: 7, color: '#fff', fontWeight: '800' }}>+</Text>
            </View>
          )}
        </TouchableOpacity>
        <SecondaryButton title="다음" onPress={handlePass} style={{ flex: 1 }} />
        <PrimaryButton title="대화 시작 💬" onPress={handleLike} style={{ flex: 2 }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.tx, marginBottom: 8 },
  emptyText: { fontSize: 14, color: C.tx3, textAlign: 'center' },
  scroll: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 200 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: C.tx },
  headerSub: { fontSize: 11.5, color: C.tx3, marginTop: 2 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.sf2 },
  dotActive: { width: 18, backgroundColor: C.pri },
  card: { backgroundColor: C.sf, borderRadius: 18, borderWidth: 1, borderColor: C.bd, overflow: 'hidden' },
  photoWrap: { position: 'relative', overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 3 / 4 },
  photoOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, justifyContent: 'flex-end' },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ageText: { fontSize: 18, fontWeight: '700', color: C.tx },
  distText: { fontSize: 13, color: C.tx2 },
  verifiedBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(52,211,153,0.1)' },
  cardBody: { padding: 14, gap: 12 },
  vibeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 12, backgroundColor: 'rgba(99,102,241,0.06)', borderWidth: 1, borderColor: 'rgba(99,102,241,0.1)' },
  vibeLabel: { fontSize: 11, color: C.tx3 },
  vibeScore: { fontSize: 17, fontWeight: '700', color: C.prl },
  vibeUnlock: { fontSize: 10, color: C.gold, marginTop: 4 },
  dimsBox: { padding: 12, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.bd },
  dimsTitle: { fontSize: 11, fontWeight: '600', color: C.gold, marginBottom: 10 },
  voiceBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, backgroundColor: C.sf2, borderWidth: 1, borderColor: C.bd },
  voiceIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.pri, justifyContent: 'center', alignItems: 'center' },
  voiceTitle: { fontSize: 12, fontWeight: '600', color: C.tx },
  voiceSub: { fontSize: 11, color: C.tx3 },
  promptBox: { padding: 12, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.bd },
  promptQ: { fontSize: 11, color: C.prl, fontWeight: '600', marginBottom: 4 },
  promptA: { fontSize: 13, lineHeight: 20, color: C.tx },
  actions: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 100, backgroundColor: C.bg, alignItems: 'center' },
  rewindBtn: { width: 46, height: 46, borderRadius: 14, borderWidth: 1, borderColor: C.bd, backgroundColor: C.sf, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  plusBadge: { position: 'absolute', top: -3, right: -3, width: 14, height: 14, borderRadius: 7, backgroundColor: C.gold, justifyContent: 'center', alignItems: 'center' },
});