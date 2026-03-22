import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withDelay, withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { PrimaryButton, C } from '../components/ui';

export default function SplashScreen() {
  const nav = useNavigation<any>();
  const scale = useSharedValue(0.5);
  const op1 = useSharedValue(0);
  const op2 = useSharedValue(0);
  const op3 = useSharedValue(0);
  const op4 = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 100 });
    op1.value = withTiming(1, { duration: 600 });
    op2.value = withDelay(300, withTiming(1, { duration: 600 }));
    op3.value = withDelay(500, withTiming(1, { duration: 600 }));
    op4.value = withDelay(700, withTiming(1, { duration: 600 }));
  }, []);

  return (
    <View style={s.root}>
      <Animated.View style={[s.logo, useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: op1.value }))]}>
        <Text style={{ fontSize: 36 }}>💜</Text>
      </Animated.View>
      <Animated.Text style={[s.title, useAnimatedStyle(() => ({ opacity: op2.value }))]}>mingle</Animated.Text>
      <Animated.Text style={[s.sub, useAnimatedStyle(() => ({ opacity: op3.value }))]}>
        진짜 대화가 먼저, 진짜 사람을 만나다
      </Animated.Text>
      <Animated.View style={[s.btn, useAnimatedStyle(() => ({ opacity: op4.value }))]}>
        <PrimaryButton title="시작하기" onPress={() => nav.navigate('Onboarding')} />
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  logo: { width: 80, height: 80, borderRadius: 22, backgroundColor: C.pri, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 40, fontWeight: '800', color: C.prl, marginBottom: 8 },
  sub: { fontSize: 14, color: C.tx2, marginBottom: 60 },
  btn: { width: '100%', maxWidth: 280 },
});
