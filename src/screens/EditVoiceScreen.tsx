import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform } from 'react-native';
import { Audio } from 'expo-av';
import { useNavigation } from '@react-navigation/native';
import { C, PrimaryButton, SecondaryButton } from '../components/ui';
import { alert } from '../lib/alert';
import { startRecording, stopRecording, uploadVoice, playSound } from '../services/voice';
import { useAuthStore } from '../stores';
import { DEV_MODE } from '../config/env';

export default function EditVoiceScreen() {
  const nav = useNavigation();
  const user = useAuthStore(s => s.user);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [voiceUri, setVoiceUri] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  const handleRecord = async () => {
    if (DEV_MODE || Platform.OS === 'web') {
      // DEV/Web: 3초 타이머 mock
      setRecording(true);
      setTimeout(() => { setRecording(false); setRecorded(true); }, 3000);
      return;
    }
    // PROD: 실제 녹음
    const started = await startRecording();
    if (!started) {
      alert('권한 필요', '마이크 접근 권한을 허용해주세요');
      return;
    }
    setRecording(true);
    // 30초 후 자동 중지
    setTimeout(async () => {
      const uri = await stopRecording();
      setRecording(false);
      if (uri) {
        setVoiceUri(uri);
        setRecorded(true);
      }
    }, 30000);
  };

  const handleStopRecording = async () => {
    if (DEV_MODE || Platform.OS === 'web') {
      setRecording(false);
      setRecorded(true);
      return;
    }
    const uri = await stopRecording();
    setRecording(false);
    if (uri) {
      setVoiceUri(uri);
      setRecorded(true);
    }
  };

  const handlePlay = async () => {
    if (DEV_MODE || Platform.OS === 'web' || !voiceUri) {
      setPlaying(true);
      setTimeout(() => setPlaying(false), 3000);
      return;
    }
    try {
      setPlaying(true);
      const sound = await playSound(voiceUri);
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if ('didJustFinish' in status && status.didJustFinish) {
          setPlaying(false);
        }
      });
    } catch {
      setPlaying(false);
    }
  };

  const handleReRecord = () => {
    soundRef.current?.unloadAsync();
    setRecorded(false);
    setPlaying(false);
    setVoiceUri(null);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      if (!DEV_MODE && voiceUri) {
        await uploadVoice(user.id, voiceUri);
      }
      alert('저장 완료', '음성 프로필이 업데이트되었어요!');
    } catch {
      alert('오류', '음성 저장에 실패했습니다');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn}>
            <Text style={{ color: C.tx, fontSize: 18 }}>←</Text>
          </TouchableOpacity>
          <Text style={s.title}>음성 프로필 수정</Text>
        </View>

        <View style={s.statusCard}>
          <Text style={s.statusIcon}>{recorded ? '✅' : '🎙'}</Text>
          <Text style={s.statusText}>
            {recorded ? '음성이 녹음되어 있어요' : '아직 음성이 녹음되지 않았어요'}
          </Text>
        </View>

        <View style={s.topicCard}>
          <Text style={s.topicLabel}>녹음 주제</Text>
          <Text style={s.topicText}>"나를 한 문장으로 소개한다면?"</Text>
        </View>

        <View style={s.recordSection}>
          <TouchableOpacity
            onPress={recording ? handleStopRecording : (!recorded ? handleRecord : undefined)}
            style={[s.recordBtn, recording && s.recordActive, recorded && s.recordDone]}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: 32, color: recorded ? C.suc : '#fff' }}>
              {recorded ? '✓' : recording ? '⏹' : '🎙'}
            </Text>
          </TouchableOpacity>
          <Text style={s.recordLabel}>
            {recorded ? '음성이 녹음되었어요!' : recording ? '녹음 중... 탭하여 중지' : '탭하여 녹음 시작'}
          </Text>
        </View>

        {recorded && (
          <View style={s.actionGroup}>
            <TouchableOpacity onPress={handlePlay} style={s.playBtn} activeOpacity={0.8}>
              <Text style={{ fontSize: 20 }}>{playing ? '⏸' : '▶️'}</Text>
              <Text style={s.playText}>{playing ? '재생 중...' : '녹음 듣기'}</Text>
            </TouchableOpacity>
            <SecondaryButton title="다시 녹음" onPress={handleReRecord} style={{ marginTop: 12 }} />
          </View>
        )}
      </ScrollView>

      <View style={s.bottomBar}>
        <PrimaryButton
          title={saving ? '저장 중...' : '저장'}
          onPress={handleSave}
          disabled={!recorded || saving}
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
  statusCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16,
    backgroundColor: C.sf, borderWidth: 1, borderColor: C.bd, marginBottom: 16,
  },
  statusIcon: { fontSize: 22 },
  statusText: { fontSize: 14, color: C.tx2, flex: 1 },
  topicCard: {
    padding: 16, borderRadius: 16, backgroundColor: C.sf, borderWidth: 1,
    borderColor: C.bd, marginBottom: 32,
  },
  topicLabel: { fontSize: 12, fontWeight: '600', color: C.tx3, marginBottom: 6 },
  topicText: { fontSize: 15, fontWeight: '600', color: C.prl },
  recordSection: { alignItems: 'center', paddingTop: 20, marginBottom: 24 },
  recordBtn: {
    width: 100, height: 100, borderRadius: 50, backgroundColor: C.sf2,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  recordActive: { backgroundColor: '#DC2626' },
  recordDone: { backgroundColor: 'rgba(52,211,153,0.12)' },
  recordLabel: { fontSize: 14, color: C.tx2, marginBottom: 8 },
  actionGroup: { alignItems: 'center', paddingHorizontal: 20 },
  playBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20,
    paddingVertical: 14, borderRadius: 14, backgroundColor: C.sf, borderWidth: 1,
    borderColor: C.bd, width: '100%', justifyContent: 'center',
  },
  playText: { fontSize: 14, fontWeight: '500', color: C.tx },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 36,
    backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.bd,
  },
});
