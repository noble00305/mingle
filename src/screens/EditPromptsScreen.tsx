import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { C, PrimaryButton } from '../components/ui';
import { alert } from '../lib/alert';
import { REQUIRED_PROMPTS, OPTIONAL_PROMPTS, PROMPTS, CATEGORY_LABELS } from '../data/prompts';

export default function EditPromptsScreen() {
  const nav = useNavigation();
  const [selectedOptionalQs, setSelectedOptionalQs] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const toggleOptionalQ = (id: number) => {
    if (selectedOptionalQs.includes(id)) {
      setSelectedOptionalQs(prev => prev.filter(x => x !== id));
    } else if (selectedOptionalQs.length < 3) {
      setSelectedOptionalQs(prev => [...prev, id]);
    }
  };

  const allIds = [...REQUIRED_PROMPTS.map(p => p.id), ...selectedOptionalQs];
  const canSave = () => {
    const requiredDone = REQUIRED_PROMPTS.every(p => (answers[p.id] || '').length >= 20);
    const optionalDone = selectedOptionalQs.length === 3 &&
      selectedOptionalQs.every(id => (answers[id] || '').length >= 20);
    return requiredDone && optionalDone;
  };

  const handleSave = () => {
    alert('저장 완료', '프롬프트 답변이 업데이트되었어요!');
  };

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn}>
            <Text style={{ color: C.tx, fontSize: 18 }}>←</Text>
          </TouchableOpacity>
          <Text style={s.title}>프롬프트 답변 수정</Text>
        </View>

        {/* 필수 답변 (5개) */}
        <Text style={s.sectionTitle}>필수 질문 (5개)</Text>
        <Text style={s.sectionDesc}>매칭에 꼭 필요한 질문이에요</Text>

        {REQUIRED_PROMPTS.map((p, i) => {
          const len = (answers[p.id] || '').length;
          return (
            <View key={p.id} style={s.answerCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <View style={s.catBadge}>
                  <Text style={s.catBadgeText}>{CATEGORY_LABELS[p.category]}</Text>
                </View>
                <Text style={{ fontSize: 9, color: C.acc, fontWeight: '600' }}>필수</Text>
              </View>
              <Text style={s.qLabel}>Q{i + 1}. {p.text}</Text>
              <TextInput
                style={s.input}
                placeholder="솔직하게 답변해주세요 (최소 20자)"
                placeholderTextColor={C.tx3}
                value={answers[p.id] || ''}
                onChangeText={t => setAnswers(prev => ({ ...prev, [p.id]: t }))}
                maxLength={200}
                multiline
              />
              <Text style={[s.charCount, len > 0 && len < 20 && { color: C.warn }]}>{len}/200</Text>
            </View>
          );
        })}

        {/* 추가 질문 선택 (20개 중 3개) */}
        <View style={s.divider} />
        <Text style={s.sectionTitle}>추가 질문 선택 ({selectedOptionalQs.length}/3)</Text>
        <Text style={s.sectionDesc}>나를 더 잘 보여줄 질문을 골라주세요</Text>

        {(['values', 'lifestyle', 'communication', 'interest', 'depth'] as const).map(cat => {
          const catPrompts = OPTIONAL_PROMPTS.filter(p => p.category === cat);
          if (catPrompts.length === 0) return null;
          return (
            <View key={cat} style={{ marginBottom: 14 }}>
              <Text style={s.catLabel}>{CATEGORY_LABELS[cat]}</Text>
              {catPrompts.map(q => (
                <TouchableOpacity key={q.id} onPress={() => toggleOptionalQ(q.id)}
                  style={[s.chip, selectedOptionalQs.includes(q.id) && s.chipSelected, { marginBottom: 8 }]}
                  activeOpacity={0.8}>
                  {selectedOptionalQs.includes(q.id) && <Text style={{ color: '#fff', marginRight: 6 }}>✓</Text>}
                  <Text style={[s.chipText, selectedOptionalQs.includes(q.id) && s.chipTextSelected]} numberOfLines={2}>{q.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          );
        })}

        {/* 추가 답변 작성 */}
        {selectedOptionalQs.length > 0 && (
          <>
            <View style={s.divider} />
            <Text style={s.sectionTitle}>추가 답변 작성</Text>
            {selectedOptionalQs.map((qId, i) => {
              const p = PROMPTS.find(x => x.id === qId);
              const len = (answers[qId] || '').length;
              return (
                <View key={qId} style={s.answerCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <View style={[s.catBadge, { backgroundColor: C.sf2 }]}>
                      <Text style={[s.catBadgeText, { color: C.tx2 }]}>{CATEGORY_LABELS[p?.category || 'values']}</Text>
                    </View>
                  </View>
                  <Text style={s.qLabel}>{p?.text}</Text>
                  <TextInput
                    style={s.input}
                    placeholder="솔직하게 답변해주세요 (최소 20자)"
                    placeholderTextColor={C.tx3}
                    value={answers[qId] || ''}
                    onChangeText={t => setAnswers(prev => ({ ...prev, [qId]: t }))}
                    maxLength={200}
                    multiline
                  />
                  <Text style={[s.charCount, len > 0 && len < 20 && { color: C.warn }]}>{len}/200</Text>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Bottom Save */}
      <View style={s.bottomBar}>
        <PrimaryButton
          title="저장"
          onPress={handleSave}
          disabled={!canSave()}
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
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.tx, marginBottom: 4 },
  sectionDesc: { fontSize: 12, color: C.tx3, marginBottom: 16 },
  divider: { height: 1, backgroundColor: C.bd, marginVertical: 24 },
  catLabel: { fontSize: 12, fontWeight: '600', color: C.prl, marginBottom: 8 },
  catBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: C.pri },
  catBadgeText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  answerCard: { marginBottom: 20 },
  qLabel: { fontSize: 13, fontWeight: '600', color: C.tx, marginBottom: 8 },
  input: {
    width: '100%', paddingHorizontal: 16, paddingVertical: 14, borderRadius: 14,
    borderWidth: 1.5, borderColor: C.bd, backgroundColor: C.sf, color: C.tx, fontSize: 15,
    minHeight: 100, textAlignVertical: 'top',
  },
  charCount: { fontSize: 11, color: C.tx3, textAlign: 'right', marginTop: 4 },
  chipGroup: { gap: 10, marginBottom: 28 },
  chip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11,
    borderRadius: 16, borderWidth: 1.5, borderColor: C.bd, backgroundColor: C.sf,
  },
  chipSelected: { backgroundColor: C.pri, borderColor: C.pri },
  chipText: { fontSize: 13, fontWeight: '500', color: C.tx, flex: 1 },
  chipTextSelected: { color: '#fff' },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 36,
    backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.bd,
  },
});
