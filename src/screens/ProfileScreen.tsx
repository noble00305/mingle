import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { C } from '../components/ui';
import { useAuthStore, usePremiumStore } from '../stores';
import { signOut, deleteAccount } from '../services/auth';
import { alert } from '../lib/alert';
import type { ProfileStackParamList } from '../types';

const MENU_ITEMS: Array<{
  icon: string; label: string; desc: string;
  screen: keyof ProfileStackParamList;
}> = [
  { icon: '🎙', label: '음성 프로필 수정', desc: '나의 첫인상을 바꿔보세요', screen: 'EditVoice' },
  { icon: '💬', label: '프롬프트 답변 수정', desc: '새로운 이야기로 업데이트', screen: 'EditPrompts' },
  { icon: '📸', label: '사진 변경', desc: '블러 처리될 사진을 교체', screen: 'EditPhotos' },
  { icon: '🎯', label: '이상형 설정', desc: '연령대, 지역, 연애 목적', screen: 'IdealType' },
  { icon: '🔒', label: '개인정보 관리', desc: 'E2E 암호화 · 데이터 삭제', screen: 'Privacy' },
];

export default function ProfileScreen() {
  const nav = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const { user, profile, logout } = useAuthStore();
  const { isPremium, setShowPaywall } = usePremiumStore();

  const handleLogout = () => {
    alert('로그아웃', '정말 로그아웃할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '로그아웃', onPress: async () => { await signOut(); logout(); } },
    ]);
  };

  const handleDelete = () => {
    alert('계정 삭제', '모든 데이터가 영구 삭제됩니다. 정말 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { await deleteAccount(); logout(); } },
    ]);
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>내 프로필</Text>

        {/* Avatar */}
        <View style={s.avatarSection}>
          <View style={s.avatar}>
            <Text style={{ fontSize: 30 }}>😊</Text>
            {isPremium && (
              <View style={s.crownBadge}>
                <Text style={{ fontSize: 10 }}>👑</Text>
              </View>
            )}
          </View>
          <Text style={s.nickname}>{profile?.nickname || '나'}</Text>
          <Text style={s.memberType}>{isPremium ? 'Mingle+ 멤버' : '무료 회원'}</Text>
        </View>

        {/* Premium Upgrade Banner */}
        {!isPremium && (
          <TouchableOpacity style={s.premiumBanner} onPress={() => setShowPaywall(true)}>
            <View style={s.premiumIcon}>
              <Text style={{ fontSize: 22 }}>👑</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.premiumTitle}>Mingle+ 업그레이드</Text>
              <Text style={s.premiumDesc}>₩9,900/월 · 더 많은 추천, 상세 분석</Text>
            </View>
            <Text style={{ color: C.gold, fontSize: 16 }}>→</Text>
          </TouchableOpacity>
        )}

        {/* Menu Items */}
        {MENU_ITEMS.map((item, i) => (
          <TouchableOpacity key={i} style={s.menuItem}
            onPress={() => nav.navigate(item.screen)}>
            <Text style={s.menuIcon}>{item.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>{item.label}</Text>
              <Text style={s.menuDesc}>
                {item.label === '이상형 설정'
                  ? `연령대, 지역(${isPremium ? '전국' : '30km'}), 연애 목적`
                  : item.desc}
              </Text>
            </View>
            <Text style={{ color: C.tx3, fontSize: 14 }}>›</Text>
          </TouchableOpacity>
        ))}

        {/* Premium Status */}
        {isPremium && (
          <View style={s.premiumStatus}>
            <Text style={s.premiumStatusText}>✓ Mingle+ 이용 중</Text>
            <Text style={s.premiumStatusDate}>다음 결제일: 2026.04.21 · ₩9,900</Text>
          </View>
        )}

        {/* Danger Zone */}
        <View style={s.dangerZone}>
          <TouchableOpacity style={s.dangerBtn} onPress={handleLogout}>
            <Text style={s.dangerText}>로그아웃</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.dangerBtn} onPress={handleDelete}>
            <Text style={[s.dangerText, { color: '#EF4444' }]}>계정 삭제</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.version}>mingle v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 100 },
  title: { fontSize: 20, fontWeight: '700', color: C.tx, marginBottom: 20 },
  avatarSection: { alignItems: 'center', marginBottom: 24, gap: 8 },
  avatar: {
    width: 76, height: 76, borderRadius: 20, backgroundColor: C.pri,
    justifyContent: 'center', alignItems: 'center', position: 'relative',
  },
  crownBadge: {
    position: 'absolute', bottom: -3, right: -3, width: 22, height: 22, borderRadius: 8,
    backgroundColor: C.gold, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: C.bg,
  },
  nickname: { fontSize: 18, fontWeight: '700', color: C.tx },
  memberType: { fontSize: 13, color: C.tx2 },
  premiumBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16,
    backgroundColor: C.sf, borderWidth: 1.5, borderColor: C.gold, marginBottom: 16,
  },
  premiumIcon: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: C.gold,
    justifyContent: 'center', alignItems: 'center',
  },
  premiumTitle: { fontSize: 14, fontWeight: '700', color: C.gold },
  premiumDesc: { fontSize: 11, color: C.tx3, marginTop: 2 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14,
    backgroundColor: C.sf, borderRadius: 18, borderWidth: 1, borderColor: C.bd, marginBottom: 8,
  },
  menuIcon: { fontSize: 22, width: 36, textAlign: 'center' },
  menuLabel: { fontSize: 14, fontWeight: '600', color: C.tx },
  menuDesc: { fontSize: 11, color: C.tx3, marginTop: 2 },
  premiumStatus: {
    marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: 'rgba(245,158,11,0.06)',
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.15)', alignItems: 'center',
  },
  premiumStatusText: { fontSize: 12, fontWeight: '600', color: C.gold },
  premiumStatusDate: { fontSize: 11, color: C.tx3, marginTop: 4 },
  dangerZone: { marginTop: 32, gap: 8 },
  dangerBtn: { padding: 14, borderRadius: 14, backgroundColor: C.sf, alignItems: 'center' },
  dangerText: { fontSize: 14, fontWeight: '500', color: C.tx3 },
  version: { textAlign: 'center', fontSize: 11, color: C.tx3, marginTop: 24 },
});
