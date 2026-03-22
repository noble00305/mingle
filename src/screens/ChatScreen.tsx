import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, Image, TouchableOpacity, TextInput, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, SafeAreaView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { C, VibeCircle, DayProgress } from '../components/ui';
import { useDevChatStore, useAuthStore } from '../stores';
import { subscribeToMessages, unsubscribe, sendMessage as sendSupabaseMessage } from '../services/chat';
import { DEV_MODE } from '../config/env';
import { captureError } from '../config/sentry';
import type { ChatStackParamList, Message } from '../types';

interface LocalMessage {
  id: string;
  text: string;
  fromMe: boolean;
  timestamp: number;
  type?: 'text' | 'system' | 'icebreaker';
}

const ICEBREAKERS = [
  '서로의 취미에 대해 이야기해볼까요?',
  '요즘 가장 재미있게 본 콘텐츠는?',
  '주말에 주로 뭐 하면서 보내세요?',
  '가장 좋아하는 음식은 뭐예요?',
  '여행 가고 싶은 곳이 있나요?',
];

export default function ChatScreen() {
  const nav = useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
  const route = useRoute<RouteProp<ChatStackParamList, 'ChatRoom'>>();
  const { matchId, otherProfile, vibeScore, currentDay, isRevealed } = route.params;
  const { updateChat } = useDevChatStore();
  const user = useAuthStore(s => s.user);

  const [messages, setMessages] = useState<LocalMessage[]>([
    {
      id: 'icebreaker-0',
      text: ICEBREAKERS[Math.floor(Math.random() * ICEBREAKERS.length)],
      fromMe: false,
      timestamp: Date.now() - 60000,
      type: 'icebreaker',
    },
  ]);
  const [input, setInput] = useState('');
  const [revealed, setRevealed] = useState(isRevealed);
  const flatListRef = useRef<FlatList>(null);

  const displayName = revealed
    ? otherProfile.nickname
    : `??? (${otherProfile.age}세)`;

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const newMsg: LocalMessage = {
      id: `msg-${Date.now()}`,
      text: trimmed,
      fromMe: true,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, newMsg]);
    setInput('');

    if (DEV_MODE) {
      // DEV: 로컬 저장 + 가짜 답장
      updateChat(otherProfile.id, { lastMsg: trimmed });
      setTimeout(() => {
        const replies = [
          '오 그렇군요! 저도 비슷해요 ㅎㅎ',
          '재밌네요~ 더 얘기해주세요!',
          '맞아요 ㅋㅋ 공감돼요',
          '저는 조금 다른데, 그것도 좋은 것 같아요!',
          '우와 취향이 비슷한 거 같아요!',
        ];
        const reply: LocalMessage = {
          id: `msg-${Date.now() + 1}`,
          text: replies[Math.floor(Math.random() * replies.length)],
          fromMe: false,
          timestamp: Date.now(),
        };
        setMessages(prev => [...prev, reply]);
      }, 1500 + Math.random() * 2000);
    } else {
      // PROD: Supabase에 실제 메시지 전송
      try {
        if (user) {
          await sendSupabaseMessage(matchId, user.id, trimmed);
        }
      } catch (e) {
        captureError(e, { matchId, text: trimmed });
      }
    }
  };

  const handleReveal = () => {
    if (currentDay < 3) return;
    setRevealed(true);
    updateChat(otherProfile.id, { revealed: true });

    const sysMsg: LocalMessage = {
      id: `sys-${Date.now()}`,
      text: '서로의 얼굴이 공개되었어요! 첫인상은 어떠세요?',
      fromMe: false,
      timestamp: Date.now(),
      type: 'system',
    };
    setMessages(prev => [...prev, sysMsg]);
  };

  // Supabase realtime 구독 (프로덕션 모드에서 실시간 메시지 수신)
  useEffect(() => {
    const isDevMode = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    if (isDevMode) return; // DEV 모드에선 mock 사용

    const channel = subscribeToMessages(matchId, (newMsg: Message) => {
      const incoming: LocalMessage = {
        id: newMsg.id,
        text: newMsg.content,
        fromMe: false, // 서버에서 온 메시지는 상대방 것
        timestamp: new Date(newMsg.created_at).getTime(),
        type: newMsg.message_type === 'system' ? 'system'
            : newMsg.message_type === 'icebreaker' ? 'icebreaker'
            : 'text',
      };
      setMessages(prev => [...prev, incoming]);
    });

    return () => {
      unsubscribe(channel);
    };
  }, [matchId]);

  // 스크롤 하단 유지
  useEffect(() => {
    if (messages.length > 1) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages.length]);

  const renderMessage = ({ item }: { item: LocalMessage }) => {
    if (item.type === 'system') {
      return (
        <View style={s.systemMsg}>
          <Text style={s.systemText}>{item.text}</Text>
        </View>
      );
    }
    if (item.type === 'icebreaker') {
      return (
        <View style={s.icebreakerWrap}>
          <Text style={s.icebreakerLabel}>대화 주제 추천</Text>
          <Text style={s.icebreakerText}>{item.text}</Text>
        </View>
      );
    }

    return (
      <View style={[s.bubbleRow, item.fromMe && s.bubbleRowMe]}>
        {!item.fromMe && (
          <Image
            source={{ uri: otherProfile.photo }}
            style={s.bubbleAvatar}
            blurRadius={revealed ? 0 : 12}
          />
        )}
        <View style={[s.bubble, item.fromMe ? s.bubbleMe : s.bubbleOther]}>
          <Text style={[s.bubbleText, item.fromMe && s.bubbleTextMe]}>
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn}>
          <Text style={s.backIcon}>{'<'}</Text>
        </TouchableOpacity>
        <Image
          source={{ uri: otherProfile.photo }}
          style={s.headerAvatar}
          blurRadius={revealed ? 0 : 12}
        />
        <View style={s.headerInfo}>
          <Text style={s.headerName}>{displayName}</Text>
          <Text style={s.headerDay}>Day {currentDay}/3</Text>
        </View>
        <VibeCircle score={vibeScore} size={34} />
      </View>

      <DayProgress currentDay={currentDay} />

      {/* Day 3 Reveal Banner */}
      {currentDay >= 3 && !revealed && (
        <TouchableOpacity style={s.revealBanner} onPress={handleReveal}>
          <Text style={s.revealText}>3일차 달성! 탭하여 서로의 얼굴을 공개해보세요</Text>
        </TouchableOpacity>
      )}

      {/* Messages */}
      <KeyboardAvoidingView
        style={s.chatArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={s.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        />

        {/* Input */}
        <View style={s.inputRow}>
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="메시지를 입력하세요..."
            placeholderTextColor={C.tx3}
            multiline
            maxLength={500}
            onSubmitEditing={sendMessage}
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[s.sendBtn, !input.trim() && s.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!input.trim()}
          >
            <Text style={s.sendBtnText}>전송</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12,
    backgroundColor: C.bg2, borderBottomWidth: 1, borderBottomColor: C.bd,
  },
  backBtn: { padding: 4 },
  backIcon: { fontSize: 22, color: C.tx, fontWeight: '600' },
  headerAvatar: { width: 36, height: 36, borderRadius: 12, backgroundColor: C.sf },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 15, fontWeight: '600', color: C.tx },
  headerDay: { fontSize: 11, color: C.tx3, marginTop: 1 },

  // Reveal Banner
  revealBanner: {
    backgroundColor: C.pri, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center',
  },
  revealText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  // Chat
  chatArea: { flex: 1 },
  messageList: { padding: 16, paddingBottom: 8 },

  // System / Icebreaker
  systemMsg: {
    alignSelf: 'center', backgroundColor: C.sf, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 8, marginVertical: 8,
  },
  systemText: { fontSize: 12, color: C.tx2, textAlign: 'center' },
  icebreakerWrap: {
    alignSelf: 'center', backgroundColor: C.sf2, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 12, marginVertical: 12, maxWidth: '85%',
  },
  icebreakerLabel: { fontSize: 10, color: C.prl, fontWeight: '700', marginBottom: 4 },
  icebreakerText: { fontSize: 13, color: C.tx, lineHeight: 20 },

  // Bubbles
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8, gap: 8 },
  bubbleRowMe: { flexDirection: 'row-reverse' },
  bubbleAvatar: { width: 28, height: 28, borderRadius: 10, backgroundColor: C.sf },
  bubble: { maxWidth: '72%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 },
  bubbleMe: { backgroundColor: C.pri, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: C.sf, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, color: C.tx, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },

  // Input
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: C.bd, backgroundColor: C.bg2,
  },
  input: {
    flex: 1, backgroundColor: C.sf, borderRadius: 20, paddingHorizontal: 16,
    paddingVertical: 10, fontSize: 14, color: C.tx, maxHeight: 100,
    borderWidth: 1, borderColor: C.bd,
  },
  sendBtn: {
    backgroundColor: C.pri, borderRadius: 20, paddingHorizontal: 18,
    paddingVertical: 10, justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
