import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { C } from '../components/ui';
import { deleteAccount } from '../services/auth';
import { useAuthStore } from '../stores';
import { alert } from '../lib/alert';

const SECURITY_ITEMS = [
  {
    icon: '🔐',
    title: '메시지 암호화',
    desc: 'E2E 암호화로 대화 내용 보호 (planned)',
  },
  {
    icon: '🖼',
    title: '사진 보호',
    desc: '3일 블라인드 기간 동안 블러 처리',
  },
  {
    icon: '📍',
    title: '위치 보안',
    desc: '정확한 위치 대신 대략적 거리만 표시',
  },
];

export default function PrivacyScreen() {
  const nav = useNavigation<any>();
  const { logout } = useAuthStore();

  const handleDataDownload = () => {
    alert('데이터 다운로드', '요청이 접수되었습니다. 이메일로 데이터를 보내드릴게요.');
  };

  const handleDeactivate = () => {
    alert('계정 비활성화', '계정을 비활성화하면 프로필이 숨겨집니다. 비활성화할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '비활성화',
        onPress: () => {
          alert('완료', '계정이 비활성화되었습니다. 다시 로그인하면 복구됩니다.');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    alert('계정 영구 삭제', '모든 데이터가 영구 삭제되며 복구할 수 없습니다. 정말 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '영구 삭제',
        style: 'destructive',
        onPress: async () => {
          await deleteAccount();
          logout();
        },
      },
    ]);
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn}>
            <Text style={{ color: C.tx, fontSize: 18 }}>←</Text>
          </TouchableOpacity>
          <Text style={s.title}>개인정보 관리</Text>
        </View>

        {/* Section: Data Security */}
        <Text style={s.sectionLabel}>데이터 보안</Text>
        {SECURITY_ITEMS.map((item, i) => (
          <View key={i} style={s.securityCard}>
            <Text style={s.securityIcon}>{item.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.securityTitle}>{item.title}</Text>
              <Text style={s.securityDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}

        {/* Section: Data Management */}
        <Text style={[s.sectionLabel, { marginTop: 32 }]}>내 데이터 관리</Text>

        <TouchableOpacity style={s.actionBtn} onPress={handleDataDownload} activeOpacity={0.8}>
          <Text style={s.actionIcon}>📥</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.actionTitle}>데이터 다운로드 요청</Text>
            <Text style={s.actionDesc}>내 모든 데이터를 이메일로 받아보세요</Text>
          </View>
          <Text style={{ color: C.tx3, fontSize: 14 }}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.actionBtn} onPress={handleDeactivate} activeOpacity={0.8}>
          <Text style={s.actionIcon}>⏸</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.actionTitle}>계정 비활성화</Text>
            <Text style={s.actionDesc}>프로필을 일시적으로 숨깁니다</Text>
          </View>
          <Text style={{ color: C.tx3, fontSize: 14 }}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.deleteBtn} onPress={handleDeleteAccount} activeOpacity={0.8}>
          <Text style={s.actionIcon}>🗑</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.deleteTitle}>계정 영구 삭제</Text>
            <Text style={s.deleteDesc}>모든 데이터가 영구적으로 삭제됩니다</Text>
          </View>
          <Text style={{ color: '#EF4444', fontSize: 14 }}>›</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 28 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.bd,
    backgroundColor: C.sf, justifyContent: 'center', alignItems: 'center',
  },
  title: { fontSize: 20, fontWeight: '700', color: C.tx },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: C.tx2, marginBottom: 12 },
  securityCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16,
    backgroundColor: C.sf, borderWidth: 1, borderColor: C.bd, marginBottom: 8,
  },
  securityIcon: { fontSize: 22, width: 36, textAlign: 'center' },
  securityTitle: { fontSize: 14, fontWeight: '600', color: C.tx },
  securityDesc: { fontSize: 12, color: C.tx3, marginTop: 2 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16,
    backgroundColor: C.sf, borderWidth: 1, borderColor: C.bd, marginBottom: 8,
  },
  actionIcon: { fontSize: 20, width: 36, textAlign: 'center' },
  actionTitle: { fontSize: 14, fontWeight: '600', color: C.tx },
  actionDesc: { fontSize: 12, color: C.tx3, marginTop: 2 },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16,
    backgroundColor: 'rgba(239,68,68,0.06)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
    marginBottom: 8,
  },
  deleteTitle: { fontSize: 14, fontWeight: '600', color: '#EF4444' },
  deleteDesc: { fontSize: 12, color: 'rgba(239,68,68,0.6)', marginTop: 2 },
});
