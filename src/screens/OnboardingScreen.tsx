import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { C, PrimaryButton, SecondaryButton, ProgressBar } from '../components/ui';
import { sendOTP, verifyOTP, completeOnboarding } from '../services/auth';
import { useAuthStore } from '../stores';
import { validate, phoneSchema, otpSchema, nicknameSchema, ageSchema } from '../lib/validation';
import { alert } from '../lib/alert';
import { REQUIRED_PROMPTS, OPTIONAL_PROMPTS, PROMPTS, CATEGORY_LABELS } from '../data/prompts';
import { requestLocation } from '../services/location';
import type { OnboardingData } from '../types';

export default function OnboardingScreen() {
  const nav = useNavigation<any>();
  const { setOnboarded } = useAuthStore();

  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [formattedPhone, setFormattedPhone] = useState('');
  const [nickname, setNickname] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [selectedOptionalQs, setSelectedOptionalQs] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [loading, setLoading] = useState(false);

  const TOTAL_STEPS = 6;
  const titles = ['본인인증', '기본 정보', '필수 답변', '추가 질문 선택', '추가 답변 작성', '음성 프로필'];
  const subtitles = [
    '안전한 만남의 첫 단계',
    '간단하게 알려주세요',
    '매칭에 꼭 필요한 5개 질문이에요',
    '20개 중 3개를 더 골라주세요',
    '솔직할수록 좋은 매칭이 와요',
    '목소리로 첫인상을 전해보세요',
  ];

  // 모든 답변해야 할 질문 ID (필수 5 + 선택 3)
  const allSelectedIds = [...REQUIRED_PROMPTS.map(p => p.id), ...selectedOptionalQs];

  const canNext = () => {
    if (step === 0) return otpSent ? otp.length === 6 : phone.length >= 10;
    if (step === 1) return nickname.length > 0 && age.length > 0 && gender !== '';
    if (step === 2) return REQUIRED_PROMPTS.every(p => (answers[p.id] || '').length >= 20);
    if (step === 3) return selectedOptionalQs.length === 3;
    if (step === 4) return selectedOptionalQs.every(id => (answers[id] || '').length >= 20);
    if (step === 5) return recorded;
    return false;
  };

  const handleSendOTP = async () => {
    const error = validate(phoneSchema, phone);
    if (error) { alert('입력 오류', error); return; }
    try {
      setLoading(true);
      const formatted = await sendOTP(phone);
      setFormattedPhone(formatted);
      setOtpSent(true);
    } catch (e: unknown) {
      alert('오류', e instanceof Error ? e.message : '알 수 없는 오류');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    const error = validate(otpSchema, otp);
    if (error) { alert('입력 오류', error); return; }
    try {
      setLoading(true);
      await verifyOTP(formattedPhone, otp);
      setStep(1);
    } catch (e: unknown) {
      alert('오류', e instanceof Error ? e.message : '인증에 실패했습니다');
    } finally {
      setLoading(false);
    }
  };

  const toggleOptionalQ = (id: number) => {
    if (selectedOptionalQs.includes(id)) {
      setSelectedOptionalQs(prev => prev.filter(x => x !== id));
    } else if (selectedOptionalQs.length < 3) {
      setSelectedOptionalQs(prev => [...prev, id]);
    }
  };

  const handleRecord = () => {
    setRecording(true);
    // In production: use expo-av Audio.Recording
    setTimeout(() => { setRecording(false); setRecorded(true); }, 3000);
  };

  const handleComplete = async () => {
    try {
      setLoading(true);

      // 위치 수집 (권한 거부 시 null)
      const loc = await requestLocation();

      const data: OnboardingData = {
        phone,
        nickname,
        age: parseInt(age),
        gender: gender as 'male' | 'female',
        selectedQuestionIds: allSelectedIds,
        answers,
        photoUris: [], // 프로필 설정에서 추가 가능
        voiceUri: null, // 프로필 설정에서 추가 가능
        faceRefUri: null, // 향후 얼굴 인증 추가
        latitude: loc?.latitude ?? null,
        longitude: loc?.longitude ?? null,
        datingPurpose: 'serious',
      };
      await completeOnboarding(data);
      setOnboarded(true);
    } catch (e: unknown) {
      alert('오류', e instanceof Error ? e.message : '프로필 생성에 실패했습니다');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (step === 0) {
      if (!otpSent) handleSendOTP();
      else handleVerifyOTP();
    } else if (step === 1) {
      const nickErr = validate(nicknameSchema, nickname);
      if (nickErr) { alert('입력 오류', nickErr); return; }
      const ageErr = validate(ageSchema, parseInt(age) || 0);
      if (ageErr) { alert('입력 오류', ageErr); return; }
      setStep(s => s + 1);
    } else if (step < 5) {
      setStep(s => s + 1);
    } else {
      handleComplete();
    }
  };

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Progress */}
        <View style={s.progressWrap}>
          <ProgressBar progress={(step + 1) / TOTAL_STEPS} />
          <Text style={s.stepText}>STEP {step + 1} / {TOTAL_STEPS}</Text>
        </View>

        {/* Header */}
        <Text style={s.title}>{titles[step]}</Text>
        <Text style={s.subtitle}>{subtitles[step]}</Text>

        {/* Step 0: Phone Auth */}
        {step === 0 && (
          <View style={s.formGroup}>
            <TextInput style={s.input} placeholder="휴대폰 번호 (- 없이)" placeholderTextColor={C.tx3}
              value={phone} onChangeText={t => setPhone(t.replace(/\D/g, ''))} maxLength={11}
              keyboardType="phone-pad" editable={!otpSent} />
            {otpSent && (
              <TextInput style={s.input} placeholder="인증번호 6자리" placeholderTextColor={C.tx3}
                value={otp} onChangeText={setOtp} maxLength={6} keyboardType="number-pad" />
            )}
            <View style={s.shieldRow}>
              <Text style={{ color: C.suc, fontSize: 12 }}>🛡 PASS 인증으로 안전하게 보호됩니다</Text>
            </View>
          </View>
        )}

        {/* Step 1: Basic Info */}
        {step === 1 && (
          <View style={s.formGroup}>
            <TextInput style={s.input} placeholder="닉네임" placeholderTextColor={C.tx3}
              value={nickname} onChangeText={setNickname} maxLength={10} />
            <TextInput style={s.input} placeholder="나이 (만)" placeholderTextColor={C.tx3}
              value={age} onChangeText={t => setAge(t.replace(/\D/g, ''))} maxLength={2} keyboardType="number-pad" />
            <View style={s.genderRow}>
              {(['male', 'female'] as const).map(g => (
                <TouchableOpacity key={g} onPress={() => setGender(g)}
                  style={[s.genderBtn, gender === g && s.genderSelected]}>
                  <Text style={[s.genderText, gender === g && s.genderTextSelected]}>
                    {g === 'male' ? '남성' : '여성'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Step 2: 필수 답변 (5개 차원별 1개씩) */}
        {step === 2 && (
          <View style={s.formGroup}>
            {REQUIRED_PROMPTS.map((p, i) => (
              <View key={p.id} style={{ marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: C.pri }}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: '#fff' }}>{CATEGORY_LABELS[p.category]}</Text>
                  </View>
                  <Text style={{ fontSize: 9, color: C.acc, fontWeight: '600' }}>필수</Text>
                </View>
                <Text style={s.qLabel}>Q{i + 1}. {p.text}</Text>
                <TextInput style={[s.input, { minHeight: 100, textAlignVertical: 'top' }]}
                  placeholder="솔직하게 답변해주세요 (최소 20자)" placeholderTextColor={C.tx3}
                  value={answers[p.id] || ''} onChangeText={t => setAnswers(prev => ({ ...prev, [p.id]: t }))}
                  maxLength={200} multiline />
                <Text style={s.charCount}>{(answers[p.id] || '').length}/200</Text>
              </View>
            ))}
          </View>
        )}

        {/* Step 3: 추가 질문 선택 (20개 중 3개) */}
        {step === 3 && (
          <View style={s.formGroup}>
            {(['values', 'lifestyle', 'communication', 'interest', 'depth'] as const).map(cat => {
              const catPrompts = OPTIONAL_PROMPTS.filter(p => p.category === cat);
              if (catPrompts.length === 0) return null;
              return (
                <View key={cat} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: C.prl, marginBottom: 8 }}>
                    {CATEGORY_LABELS[cat]}
                  </Text>
                  {catPrompts.map(q => (
                    <TouchableOpacity key={q.id} onPress={() => toggleOptionalQ(q.id)}
                      style={[s.chip, selectedOptionalQs.includes(q.id) && s.chipSelected, { marginBottom: 8 }]}>
                      {selectedOptionalQs.includes(q.id) && <Text style={{ color: '#fff', marginRight: 6 }}>✓</Text>}
                      <Text style={[s.chipText, selectedOptionalQs.includes(q.id) && s.chipTextSelected]}>{q.text}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })}
            <Text style={s.countText}>{selectedOptionalQs.length}/3 선택됨</Text>
          </View>
        )}

        {/* Step 4: 추가 답변 작성 */}
        {step === 4 && (
          <View style={s.formGroup}>
            {selectedOptionalQs.map((qId, i) => {
              const p = PROMPTS.find(x => x.id === qId);
              return (
                <View key={qId} style={{ marginBottom: 20 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: C.sf2 }}>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: C.tx2 }}>{CATEGORY_LABELS[p?.category || 'values']}</Text>
                    </View>
                  </View>
                  <Text style={s.qLabel}>Q{i + 1}. {p?.text}</Text>
                  <TextInput style={[s.input, { minHeight: 100, textAlignVertical: 'top' }]}
                    placeholder="솔직하게 답변해주세요 (최소 20자)" placeholderTextColor={C.tx3}
                    value={answers[qId] || ''} onChangeText={t => setAnswers(prev => ({ ...prev, [qId]: t }))}
                    maxLength={200} multiline />
                  <Text style={s.charCount}>{(answers[qId] || '').length}/200</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Step 5: Voice */}
        {step === 5 && (
          <View style={[s.formGroup, { alignItems: 'center', paddingTop: 20 }]}>
            <TouchableOpacity onPress={!recording && !recorded ? handleRecord : undefined}
              style={[s.recordBtn, recording && s.recordActive, recorded && s.recordDone]}>
              <Text style={{ fontSize: 32, color: recorded ? C.suc : '#fff' }}>
                {recorded ? '✓' : recording ? '🎤' : '🎙'}
              </Text>
            </TouchableOpacity>
            <Text style={s.recordLabel}>
              {recorded ? '음성이 녹음되었어요!' : recording ? '녹음 중... 30초' : '탭하여 녹음 시작'}
            </Text>
            <Text style={s.recordTopic}>주제: "나를 한 문장으로 소개한다면?"</Text>
            {recorded && (
              <SecondaryButton title="다시 녹음" onPress={() => setRecorded(false)} style={{ width: 160, marginTop: 16 }} />
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={s.bottomBar}>
        {step > 0 && (
          <TouchableOpacity onPress={() => setStep(s => s - 1)} style={s.backBtn}>
            <Text style={{ color: C.tx, fontSize: 18 }}>←</Text>
          </TouchableOpacity>
        )}
        <PrimaryButton
          title={step === 0 ? (otpSent ? '인증하기' : 'OTP 전송') : step === 5 ? '프로필 완성하기 🎉' : '다음'}
          onPress={handleNext}
          disabled={!canNext() || loading}
          style={{ flex: 1 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: 20, paddingTop: 60, paddingBottom: 120 },
  progressWrap: { marginBottom: 28 },
  stepText: { fontSize: 11, color: C.tx3, marginTop: 6 },
  title: { fontSize: 24, fontWeight: '700', color: C.tx, marginBottom: 4 },
  subtitle: { fontSize: 13, color: C.tx2, marginBottom: 28 },
  formGroup: { gap: 14 },
  input: {
    width: '100%', paddingHorizontal: 16, paddingVertical: 14, borderRadius: 14,
    borderWidth: 1.5, borderColor: C.bd, backgroundColor: C.sf, color: C.tx, fontSize: 15,
  },
  shieldRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 10,
    backgroundColor: 'rgba(52,211,153,0.08)',
  },
  genderRow: { flexDirection: 'row', gap: 10 },
  genderBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 20, borderWidth: 1.5, borderColor: C.bd,
    backgroundColor: C.sf, alignItems: 'center',
  },
  genderSelected: { backgroundColor: C.pri, borderColor: C.pri },
  genderText: { fontSize: 14, fontWeight: '500', color: C.tx },
  genderTextSelected: { color: '#fff' },
  chip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: 20, borderWidth: 1.5, borderColor: C.bd, backgroundColor: C.sf,
  },
  chipSelected: { backgroundColor: C.pri, borderColor: C.pri },
  chipText: { fontSize: 13, fontWeight: '500', color: C.tx },
  chipTextSelected: { color: '#fff' },
  countText: { fontSize: 12, color: C.tx3, marginTop: 4 },
  qLabel: { fontSize: 12, fontWeight: '600', color: C.prl, marginBottom: 8 },
  charCount: { fontSize: 11, color: C.tx3, textAlign: 'right', marginTop: 4 },
  recordBtn: {
    width: 100, height: 100, borderRadius: 50, backgroundColor: C.sf2,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  recordActive: { backgroundColor: C.pri },
  recordDone: { backgroundColor: 'rgba(52,211,153,0.12)' },
  recordLabel: { fontSize: 14, color: C.tx2, marginBottom: 8 },
  recordTopic: { fontSize: 13, color: C.tx3 },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 36,
    backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.bd,
  },
  backBtn: {
    width: 52, height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.bd,
    backgroundColor: C.sf, justifyContent: 'center', alignItems: 'center',
  },
});
