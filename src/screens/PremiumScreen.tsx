import React from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { C, GoldButton } from '../components/ui';
import { useAuthStore, usePremiumStore } from '../stores';
import { alert } from '../lib/alert';
import { purchasePremium } from '../services/payment';

const FEATURES = [
  { icon: '🎯', title: '매일 추천 5명', free: '3명', plus: '5명' },
  { icon: '📊', title: 'Vibe Score 상세', free: '총점만', plus: '5차원' },
  { icon: '💌', title: '나를 선택한 사람', free: '알림만', plus: '전체 확인' },
  { icon: '⏪', title: '되감기 3회/일', free: '불가', plus: '3회/일' },
  { icon: '🗺', title: '전국 지역 확장', free: '30km', plus: '전국' },
  { icon: '⚡', title: '주 1회 부스트', free: '불가', plus: '주 1회' },
];

export default function PremiumScreen() {
  const nav = useNavigation();
  const user = useAuthStore(s => s.user);
  const { isPremium, setPremium, setShowPaywall } = usePremiumStore();

  const handleUpgrade = async () => {
    if (!user) return;
    try {
      const result = await purchasePremium(user.id);
      if (result.success) {
        setPremium(true);
        setShowPaywall(false);
        alert('🎉 환영합니다!', 'Mingle+ 가 활성화되었어요. 더 많은 인연을 만나보세요!');
        nav.goBack();
      } else if (result.message) {
        alert('오류', result.message);
      }
      // message 비어있으면 유저가 취소한 것 → 아무것도 안 함
    } catch (e: unknown) {
      alert('오류', e instanceof Error ? e.message : '결제에 실패했습니다');
    }
  };

  const handleClose = () => {
    setShowPaywall(false);
    nav.goBack();
  };

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <TouchableOpacity style={s.closeBtn} onPress={handleClose}>
            <Text style={{ color: '#fff', fontSize: 18 }}>✕</Text>
          </TouchableOpacity>

          <View style={s.heroRow}>
            <View style={s.heroIcon}>
              <Text style={{ fontSize: 24 }}>👑</Text>
            </View>
            <View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Text style={s.heroTitle}>Mingle</Text>
                <Text style={s.heroPlus}>+</Text>
              </View>
              <Text style={s.heroSub}>더 편하게, 더 많은 인연을</Text>
            </View>
          </View>

          {isPremium ? (
            <View style={s.activeBox}>
              <Text style={s.activeText}>✓ 현재 이용 중</Text>
            </View>
          ) : (
            <View style={s.priceBox}>
              <Text style={s.price}>₩9,900</Text>
              <Text style={s.priceUnit}>/월</Text>
              <Text style={s.priceNote}>코인·젬·캔디 없음. 딱 이 가격</Text>
            </View>
          )}
        </View>

        {/* Feature Comparison */}
        <View style={s.featureSection}>
          <View style={s.featureHeader}>
            <Text style={s.featureHeaderLabel}>기능</Text>
            <View style={{ flexDirection: 'row', gap: 20 }}>
              <Text style={[s.featureCol, { color: C.tx3 }]}>Free</Text>
              <Text style={[s.featureCol, { color: C.gold }]}>Plus</Text>
            </View>
          </View>

          {FEATURES.map((f, i) => (
            <View key={i} style={[s.featureRow, i < FEATURES.length - 1 && s.featureBorder]}>
              <Text style={s.featureIcon}>{f.icon}</Text>
              <Text style={s.featureTitle}>{f.title}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={s.freeVal}>{f.free}</Text>
                <View style={s.plusValWrap}>
                  <Text style={s.plusVal}>{f.plus}</Text>
                </View>
              </View>
            </View>
          ))}

          {/* Free core features notice */}
          <View style={s.noticeBox}>
            <Text style={s.noticeText}>
              💡 핵심(매칭·채팅·얼굴공개)은 <Text style={{ fontWeight: '700' }}>영원히 무료</Text>
            </Text>
          </View>

          {!isPremium && (
            <GoldButton title="Mingle+ 시작하기 — ₩9,900/월" onPress={handleUpgrade} style={{ marginTop: 16 }} />
          )}
          
          <Text style={s.cancelNote}>언제든 해지 가능 · 자동 결제</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg2 },
  hero: {
    backgroundColor: '#1a1040', paddingHorizontal: 24, paddingTop: 56, paddingBottom: 24, position: 'relative',
  },
  closeBtn: {
    position: 'absolute', top: 54, right: 20, width: 32, height: 32, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center', zIndex: 10,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  heroIcon: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: C.gold,
    justifyContent: 'center', alignItems: 'center',
  },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  heroPlus: { fontSize: 22, fontWeight: '800', color: C.gold },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  activeBox: {
    padding: 10, borderRadius: 12, backgroundColor: 'rgba(52,211,153,0.15)',
    borderWidth: 1, borderColor: 'rgba(52,211,153,0.3)',
  },
  activeText: { fontSize: 13, fontWeight: '600', color: C.suc },
  priceBox: {
    padding: 12, borderRadius: 12, backgroundColor: 'rgba(245,158,11,0.1)',
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
  },
  price: { fontSize: 28, fontWeight: '800', color: C.gold },
  priceUnit: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  priceNote: { fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 4 },
  featureSection: { padding: 20 },
  featureHeader: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 4,
  },
  featureHeaderLabel: { fontSize: 11, fontWeight: '600', color: C.tx3 },
  featureCol: { fontSize: 10, fontWeight: '700', width: 52, textAlign: 'center' },
  featureRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12,
  },
  featureBorder: { borderBottomWidth: 1, borderBottomColor: C.bd },
  featureIcon: { fontSize: 18, width: 28, textAlign: 'center' },
  featureTitle: { flex: 1, fontSize: 13, fontWeight: '600', color: C.tx },
  freeVal: { fontSize: 11, color: C.tx3, width: 52, textAlign: 'center' },
  plusValWrap: {
    width: 52, paddingVertical: 3, paddingHorizontal: 6, borderRadius: 6,
    backgroundColor: 'rgba(245,158,11,0.08)', alignItems: 'center',
  },
  plusVal: { fontSize: 11, fontWeight: '700', color: C.gold },
  noticeBox: {
    marginTop: 18, padding: 14, borderRadius: 14, backgroundColor: 'rgba(99,102,241,0.05)',
    borderWidth: 1, borderColor: 'rgba(99,102,241,0.1)', alignItems: 'center',
  },
  noticeText: { fontSize: 12, color: C.prl, lineHeight: 18, textAlign: 'center' },
  cancelNote: { textAlign: 'center', fontSize: 11, color: C.tx3, marginTop: 10, marginBottom: 40 },
});
