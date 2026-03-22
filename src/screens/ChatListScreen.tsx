import React, { useEffect } from 'react';
import {
  View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { C, VibeCircle, PremiumBadge } from '../components/ui';
import { usePremiumStore, useDevChatStore, useChatStore, useAuthStore } from '../stores';
import type { ChatStackParamList } from '../types';
import { DEV_MODE } from '../config/env';

const WHO_LIKED_MOCK = [
  { age: 30, vibe: 91, photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face', time: '2시간 전' },
  { age: 27, vibe: 86, photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face', time: '5시간 전' },
  { age: 31, vibe: 88, photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face', time: '어제' },
];

export default function ChatListScreen() {
  const nav = useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
  const { isPremium, setShowPaywall } = usePremiumStore();
  const user = useAuthStore(s => s.user);

  // DEV: 로컬 스토어 / PROD: Supabase 스토어
  const devChats = useDevChatStore(s => s.activeChats);
  const devRemoveChat = useDevChatStore(s => s.removeChat);
  const prodRooms = useChatStore(s => s.chatRooms);
  const prodLoadRooms = useChatStore(s => s.loadChatRooms);

  useEffect(() => {
    if (!DEV_MODE && user) {
      prodLoadRooms(user.id);
    }
  }, [user]);

  // 통합 인터페이스
  const activeChats = DEV_MODE
    ? devChats
    : prodRooms.map(r => ({
        id: r.match.id,
        nickname: r.otherProfile.nickname,
        age: r.otherProfile.age,
        photo: r.otherProfile.photo_urls?.[0] || '',
        vibe: r.match.vibe?.total_score || 50,
        day: r.currentDay,
        revealed: r.isRevealed,
        lastMsg: r.match.last_message?.content || '',
      }));

  const removeChat = (id: string) => {
    if (DEV_MODE) devRemoveChat(id);
    // PROD: endMatch API 호출 필요
  };

  const WHO_LIKED = DEV_MODE ? WHO_LIKED_MOCK : WHO_LIKED_MOCK; // TODO: getWhoLikedMe API 연동

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.title}>채팅</Text>
          <Text style={s.limit}>동시 최대 3개</Text>
        </View>

        {/* Who Liked Me */}
        <View style={s.likedSection}>
          <View style={s.likedHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.likedTitle}>나를 선택한 사람</Text>
              <Text style={s.likedCount}>{WHO_LIKED.length}명</Text>
            </View>
            {!isPremium && <PremiumBadge onPress={() => setShowPaywall(true)} />}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.likedRow}>
            {WHO_LIKED.map((w, i) => (
              <TouchableOpacity key={i} style={s.likedCard}
                onPress={!isPremium ? () => setShowPaywall(true) : undefined}>
                <View style={s.likedImgWrap}>
                  <Image source={{ uri: w.photo }} style={s.likedImg} blurRadius={isPremium ? 0 : 18} />
                  {!isPremium && (
                    <View style={s.likedLock}>
                      <Text style={{ color: C.gold, fontSize: 14 }}>🔒</Text>
                      <Text style={{ fontSize: 9, color: C.gold, fontWeight: '700' }}>PLUS</Text>
                    </View>
                  )}
                </View>
                <View style={s.likedInfo}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Text style={s.likedAge}>{isPremium ? `${w.age}세` : '???'}</Text>
                    <VibeCircle score={w.vibe} size={24} />
                  </View>
                  <Text style={s.likedTime}>{w.time}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Active Chats */}
        <Text style={s.sectionLabel}>진행중 {activeChats.length}/3</Text>

        {activeChats.length === 0 ? (
          <View style={s.empty}>
            <Text style={{ fontSize: 40, marginBottom: 10 }}>💬</Text>
            <Text style={s.emptyTitle}>아직 진행 중인 채팅이 없어요</Text>
            <Text style={s.emptyText}>추천 탭에서 마음에 드는 사람에게{'\n'}대화를 시작해보세요!</Text>
          </View>
        ) : (
          activeChats.map((chat) => (
            <Pressable key={chat.id} style={s.chatItem}
              onPress={() => {
                nav.navigate('ChatRoom', {
                  matchId: `match-${chat.id}`,
                  otherProfile: {
                    id: chat.id,
                    nickname: chat.nickname,
                    age: chat.age,
                    photo: chat.photo,
                  },
                  vibeScore: chat.vibe,
                  currentDay: chat.day,
                  isRevealed: chat.revealed,
                });
              }}>
              <View style={s.chatAvatar}>
                <Image source={{ uri: chat.photo }} style={s.chatAvatarImg}
                  blurRadius={chat.revealed ? 0 : 12} />
              </View>
              <View style={s.chatContent}>
                <View style={s.chatTopRow}>
                  <Text style={s.chatName}>
                    {chat.revealed ? chat.nickname : `??? (${chat.age}세)`}
                  </Text>
                  <Text style={s.chatDay}>Day {chat.day}/3</Text>
                </View>
                <Text style={s.chatPreview} numberOfLines={1}>
                  {chat.lastMsg || '탭하여 대화를 이어가세요!'}
                </Text>
              </View>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <VibeCircle score={chat.vibe} size={30} />
                <Pressable onPress={() => removeChat(chat.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={{ fontSize: 10, color: C.tx3 }}>종료</Text>
                </Pressable>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 20, fontWeight: '700', color: C.tx },
  limit: { fontSize: 11, color: C.tx3 },
  likedSection: { marginTop: 18, marginBottom: 6 },
  likedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  likedTitle: { fontSize: 15, fontWeight: '700', color: C.tx },
  likedCount: { fontSize: 13, fontWeight: '700', color: C.acc },
  likedRow: { gap: 10, paddingRight: 20 },
  likedCard: { width: 92, alignItems: 'center' },
  likedImgWrap: { width: 92, height: 120, borderRadius: 14, overflow: 'hidden', position: 'relative' },
  likedImg: { width: '100%', height: '100%' },
  likedLock: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(11,15,26,0.6)', justifyContent: 'center', alignItems: 'center',
    borderRadius: 14, gap: 2,
  },
  likedInfo: { marginTop: 6, alignItems: 'center' },
  likedAge: { fontSize: 11, fontWeight: '600', color: C.tx },
  likedTime: { fontSize: 9.5, color: C.tx3 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: C.tx2, marginTop: 22, marginBottom: 12 },
  empty: { alignItems: 'center', paddingTop: 40, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: C.tx, marginBottom: 6 },
  emptyText: { fontSize: 13, color: C.tx3, textAlign: 'center', lineHeight: 20 },
  chatItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    backgroundColor: C.sf, borderRadius: 18, borderWidth: 1, borderColor: C.bd, marginBottom: 8,
  },
  chatAvatar: { width: 48, height: 48, borderRadius: 14, overflow: 'hidden' },
  chatAvatarImg: { width: '100%', height: '100%' },
  chatContent: { flex: 1, minWidth: 0 },
  chatTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  chatName: { fontSize: 14, fontWeight: '600', color: C.tx },
  chatDay: { fontSize: 10, color: C.tx3 },
  chatPreview: { fontSize: 12, color: C.tx3 },
});