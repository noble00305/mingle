import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { C, PrimaryButton, PremiumBadge } from '../components/ui';
import { usePremiumStore } from '../stores';
import { alert } from '../lib/alert';

const DISTANCES = [
  { label: '10km', value: 10 },
  { label: '20km', value: 20 },
  { label: '30km', value: 30 },
  { label: '50km', value: 50 },
  { label: '전국', value: 0, premium: true },
];

const PURPOSES = [
  { label: '진지한 연애', value: 'serious' },
  { label: '가벼운 만남', value: 'casual' },
  { label: '친구', value: 'friend' },
];

export default function IdealTypeScreen() {
  const nav = useNavigation<any>();
  const { isPremium, setShowPaywall } = usePremiumStore();
  const [minAge, setMinAge] = useState('23');
  const [maxAge, setMaxAge] = useState('33');
  const [distance, setDistance] = useState(30);
  const [purpose, setPurpose] = useState('serious');

  const handleDistanceSelect = (value: number, premium?: boolean) => {
    if (premium && !isPremium) {
      setShowPaywall(true);
      return;
    }
    setDistance(value);
  };

  const handleSave = () => {
    const min = parseInt(minAge) || 18;
    const max = parseInt(maxAge) || 50;
    if (min < 18 || max > 60 || min > max) {
      alert('입력 오류', '나이 범위를 확인해주세요 (18~60세)');
      return;
    }
    alert('저장 완료', '이상형 설정이 업데이트되었어요!');
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn}>
            <Text style={{ color: C.tx, fontSize: 18 }}>←</Text>
          </TouchableOpacity>
          <Text style={s.title}>이상형 설정</Text>
        </View>

        {/* Age Range */}
        <Text style={s.sectionLabel}>나이 범위</Text>
        <View style={s.ageRow}>
          <View style={s.ageInputWrap}>
            <Text style={s.ageLabel}>최소</Text>
            <TextInput
              style={s.ageInput}
              value={minAge}
              onChangeText={t => setMinAge(t.replace(/\D/g, ''))}
              maxLength={2}
              keyboardType="number-pad"
              placeholderTextColor={C.tx3}
            />
            <Text style={s.ageSuffix}>세</Text>
          </View>
          <Text style={s.ageSeparator}>~</Text>
          <View style={s.ageInputWrap}>
            <Text style={s.ageLabel}>최대</Text>
            <TextInput
              style={s.ageInput}
              value={maxAge}
              onChangeText={t => setMaxAge(t.replace(/\D/g, ''))}
              maxLength={2}
              keyboardType="number-pad"
              placeholderTextColor={C.tx3}
            />
            <Text style={s.ageSuffix}>세</Text>
          </View>
        </View>

        {/* Distance */}
        <Text style={s.sectionLabel}>거리</Text>
        <View style={s.selectorRow}>
          {DISTANCES.map(d => (
            <TouchableOpacity
              key={d.value}
              style={[s.selectorBtn, distance === d.value && s.selectorSelected]}
              onPress={() => handleDistanceSelect(d.value, d.premium)}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={[s.selectorText, distance === d.value && s.selectorTextSelected]}>
                  {d.label}
                </Text>
                {d.premium && !isPremium && (
                  <PremiumBadge onPress={() => setShowPaywall(true)} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Dating Purpose */}
        <Text style={s.sectionLabel}>연애 목적</Text>
        <View style={s.selectorRow}>
          {PURPOSES.map(p => (
            <TouchableOpacity
              key={p.value}
              style={[s.selectorBtn, purpose === p.value && s.selectorSelected]}
              onPress={() => setPurpose(p.value)}
              activeOpacity={0.8}
            >
              <Text style={[s.selectorText, purpose === p.value && s.selectorTextSelected]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Save */}
      <View style={s.bottomBar}>
        <PrimaryButton
          title="저장"
          onPress={handleSave}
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
  sectionLabel: { fontSize: 14, fontWeight: '600', color: C.tx2, marginBottom: 12, marginTop: 24 },
  ageRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ageInputWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14,
    borderRadius: 14, backgroundColor: C.sf, borderWidth: 1, borderColor: C.bd,
  },
  ageLabel: { fontSize: 12, color: C.tx3 },
  ageInput: { flex: 1, fontSize: 18, fontWeight: '700', color: C.tx, textAlign: 'center', padding: 0 },
  ageSuffix: { fontSize: 14, color: C.tx3 },
  ageSeparator: { fontSize: 16, color: C.tx3 },
  selectorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  selectorBtn: {
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20,
    borderWidth: 1.5, borderColor: C.bd, backgroundColor: C.sf,
  },
  selectorSelected: { backgroundColor: C.pri, borderColor: C.pri },
  selectorText: { fontSize: 13, fontWeight: '500', color: C.tx },
  selectorTextSelected: { color: '#fff' },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 36,
    backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.bd,
  },
});
