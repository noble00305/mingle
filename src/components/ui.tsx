import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

// ============================================================
// Design Tokens
// ============================================================

export const C = {
  bg: '#0B0F1A',
  bg2: '#111827',
  sf: '#1E293B',
  sf2: '#253349',
  pri: '#6366F1',
  prl: '#818CF8',
  acc: '#F472B6',
  acc2: '#FB923C',
  suc: '#34D399',
  warn: '#FBBF24',
  tx: '#F1F5F9',
  tx2: '#94A3B8',
  tx3: '#64748B',
  bd: '#334155',
  gold: '#F59E0B',
  gold2: '#D97706',
} as const;

export const { width: SCREEN_W } = Dimensions.get('window');

// ============================================================
// Reusable Components
// ============================================================

export function PrimaryButton({ title, onPress, disabled, style }: {
  title: string; onPress: () => void; disabled?: boolean; style?: any;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[btn.primary, disabled && btn.disabled, style]}
    >
      <Text style={btn.primaryText}>{title}</Text>
    </TouchableOpacity>
  );
}

export function SecondaryButton({ title, onPress, style }: {
  title: string; onPress: () => void; style?: any;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[btn.secondary, style]}>
      <Text style={btn.secondaryText}>{title}</Text>
    </TouchableOpacity>
  );
}

export function GoldButton({ title, onPress, style }: {
  title: string; onPress: () => void; style?: any;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[btn.gold, style]}>
      <Text style={btn.goldText}>{title}</Text>
    </TouchableOpacity>
  );
}

export function VibeCircle({ score, size = 30 }: { score: number; size?: number }) {
  const r = size / 2 - 3;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 90 ? C.suc : score >= 80 ? C.pri : C.warn;

  return (
    <View style={{ width: size, height: size, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.sf2} strokeWidth={2.5} />
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={2.5}
          strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
      </Svg>
      <Text style={{ fontSize: size > 40 ? 15 : size > 32 ? 11 : 9, fontWeight: '700', color }}>{score}</Text>
    </View>
  );
}

export function ProgressBar({ progress }: { progress: number }) {
  return (
    <View style={{ height: 3, backgroundColor: C.sf, borderRadius: 2, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${progress * 100}%`, borderRadius: 2,
        backgroundColor: C.pri }} />
    </View>
  );
}

export function Badge({ text, color = C.suc, bg = 'rgba(52,211,153,0.12)' }: {
  text: string; color?: string; bg?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3,
      borderRadius: 6, backgroundColor: bg }}>
      <Text style={{ fontSize: 10.5, fontWeight: '600', color }}>{text}</Text>
    </View>
  );
}

export function PremiumBadge({ onPress }: { onPress?: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8,
        paddingVertical: 3, borderRadius: 6, backgroundColor: C.gold }}>
      <Text style={{ fontSize: 10, fontWeight: '700', color: '#fff' }}>👑 PLUS</Text>
    </TouchableOpacity>
  );
}

export function DayProgress({ currentDay }: { currentDay: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3, paddingHorizontal: 16, paddingVertical: 6, backgroundColor: C.bg2 }}>
      {[1, 2, 3].map(d => (
        <View key={d} style={{ flex: 1, height: 2.5, borderRadius: 2,
          backgroundColor: d <= currentDay ? C.pri : C.sf2 }} />
      ))}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <View style={[{ backgroundColor: C.sf, borderRadius: 18, borderWidth: 1, borderColor: C.bd, overflow: 'hidden' }, style]}>
      {children}
    </View>
  );
}

export function VibeDimensionBar({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ marginBottom: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
        <Text style={{ fontSize: 10.5, color: C.tx2 }}>{label}</Text>
        <Text style={{ fontSize: 10.5, fontWeight: '600', color: C.prl }}>{value}%</Text>
      </View>
      <View style={{ height: 3, borderRadius: 2, backgroundColor: C.sf2 }}>
        <View style={{ height: '100%', borderRadius: 2, width: `${value}%`, backgroundColor: C.prl }} />
      </View>
    </View>
  );
}

// ============================================================
// Styles
// ============================================================

const btn = StyleSheet.create({
  primary: {
    width: '100%', paddingVertical: 15, borderRadius: 14, backgroundColor: C.pri, alignItems: 'center',
  },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.35 },
  secondary: {
    width: '100%', paddingVertical: 15, borderRadius: 14, backgroundColor: C.sf,
    borderWidth: 1, borderColor: C.bd, alignItems: 'center',
  },
  secondaryText: { color: C.tx, fontSize: 15, fontWeight: '500' },
  gold: {
    width: '100%', paddingVertical: 15, borderRadius: 14, backgroundColor: C.gold, alignItems: 'center',
  },
  goldText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
