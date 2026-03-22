import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { C, PrimaryButton } from '../components/ui';
import { alert } from '../lib/alert';
import { pickPhoto, uploadPhoto } from '../services/photo';
import { useAuthStore } from '../stores';
import { DEV_MODE } from '../config/env';

const MAX_PHOTOS = 4;

export default function EditPhotosScreen() {
  const nav = useNavigation();
  const user = useAuthStore(s => s.user);
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null, null]);
  const [uploading, setUploading] = useState(false);

  const handleSlotPress = async (index: number) => {
    if (photos[index]) {
      alert('사진 관리', '이 사진을 삭제할까요?', [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            setPhotos(prev => {
              const next = [...prev];
              next[index] = null;
              return next;
            });
          },
        },
      ]);
    } else {
      // 실제 갤러리에서 사진 선택
      const uri = await pickPhoto();
      if (uri) {
        setPhotos(prev => {
          const next = [...prev];
          next[index] = uri;
          return next;
        });
      }
    }
  };

  const hasPhotos = photos.some(p => p !== null);

  const handleSave = async () => {
    if (!user) return;
    setUploading(true);
    try {
      if (!DEV_MODE) {
        // 프로덕션: Supabase Storage에 업로드
        for (let i = 0; i < photos.length; i++) {
          if (photos[i] && !photos[i]!.startsWith('http')) {
            await uploadPhoto(user.id, photos[i]!, i);
          }
        }
      }
      alert('저장 완료', '사진이 업데이트되었어요!');
    } catch {
      alert('오류', '사진 저장에 실패했습니다');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn}>
            <Text style={{ color: C.tx, fontSize: 18 }}>←</Text>
          </TouchableOpacity>
          <Text style={s.title}>사진 변경</Text>
        </View>

        {/* Info Text */}
        <View style={s.infoCard}>
          <Text style={s.infoIcon}>🔒</Text>
          <Text style={s.infoText}>사진은 3일 블라인드 기간 동안 블러 처리됩니다</Text>
        </View>

        {/* Photo Grid */}
        <View style={s.grid}>
          {photos.map((photo, i) => (
            <TouchableOpacity
              key={i}
              style={[s.slot, !photo && s.emptySlot]}
              onPress={() => handleSlotPress(i)}
              activeOpacity={0.8}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={s.photo} />
              ) : (
                <Text style={s.plusIcon}>+</Text>
              )}
              {i === 0 && (
                <View style={s.mainBadge}>
                  <Text style={s.mainBadgeText}>대표 사진</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.hintText}>최대 {MAX_PHOTOS}장 · 탭하여 추가 또는 삭제</Text>
      </ScrollView>

      {/* Bottom Save */}
      <View style={s.bottomBar}>
        <PrimaryButton
          title={uploading ? '업로드 중...' : '저장'}
          onPress={handleSave}
          disabled={!hasPhotos || uploading}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 120 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 28 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.bd,
    backgroundColor: C.sf, justifyContent: 'center', alignItems: 'center',
  },
  title: { fontSize: 20, fontWeight: '700', color: C.tx },
  infoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14,
    backgroundColor: 'rgba(99,102,241,0.08)', borderWidth: 1, borderColor: 'rgba(99,102,241,0.15)',
    marginBottom: 24,
  },
  infoIcon: { fontSize: 16 },
  infoText: { fontSize: 13, color: C.tx2, flex: 1 },
  grid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12,
  },
  slot: {
    width: '47%', aspectRatio: 0.85, borderRadius: 18, backgroundColor: C.sf,
    overflow: 'hidden', justifyContent: 'center', alignItems: 'center', position: 'relative',
  },
  emptySlot: {
    borderWidth: 2, borderColor: C.bd, borderStyle: 'dashed',
  },
  photo: { width: '100%', height: '100%', borderRadius: 18 },
  plusIcon: { fontSize: 32, color: C.tx3 },
  mainBadge: {
    position: 'absolute', bottom: 8, left: 8, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6, backgroundColor: C.pri,
  },
  mainBadgeText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  hintText: { fontSize: 12, color: C.tx3, textAlign: 'center', marginTop: 16 },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 36,
    backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.bd,
  },
});
