import React, { Component, ErrorInfo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { C } from './ui';
import { captureError } from '../config/sentry';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    captureError(error, { componentStack: info.componentStack });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <View style={s.root}>
          <Text style={s.icon}>⚠️</Text>
          <Text style={s.title}>문제가 발생했어요</Text>
          <Text style={s.desc}>
            일시적인 오류가 발생했습니다.{'\n'}다시 시도해주세요.
          </Text>
          {__DEV__ && this.state.error && (
            <View style={s.debugBox}>
              <Text style={s.debugText} numberOfLines={5}>
                {this.state.error.message}
              </Text>
            </View>
          )}
          <TouchableOpacity style={s.btn} onPress={this.handleReset}>
            <Text style={s.btnText}>다시 시도</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const s = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: C.bg,
    justifyContent: 'center', alignItems: 'center', padding: 40,
  },
  icon: { fontSize: 48, marginBottom: 16 },
  title: { fontSize: 20, fontWeight: '700', color: C.tx, marginBottom: 8 },
  desc: { fontSize: 14, color: C.tx2, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  debugBox: {
    width: '100%', padding: 12, borderRadius: 10,
    backgroundColor: C.sf, marginBottom: 24,
  },
  debugText: { fontSize: 11, color: '#EF4444', fontFamily: 'monospace' },
  btn: {
    paddingHorizontal: 32, paddingVertical: 14,
    borderRadius: 14, backgroundColor: C.pri,
  },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
