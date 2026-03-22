import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C } from './ui';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export function OfflineBanner() {
  const isConnected = useNetworkStatus();

  if (isConnected) return null;

  return (
    <View style={s.banner}>
      <Text style={s.text}>오프라인 상태입니다. 인터넷 연결을 확인해주세요.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  banner: {
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  text: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
