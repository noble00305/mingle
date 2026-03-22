import * as Sentry from '@sentry/react-native';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN || '';

export function initSentry() {
  if (!SENTRY_DSN) {
    console.warn('[Sentry] DSN not configured — error tracking disabled');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.EXPO_PUBLIC_DEV_MODE === 'true' ? 'development' : 'production',
    tracesSampleRate: 0.2,
    enableAutoSessionTracking: true,
    attachScreenshot: true,
    debug: __DEV__,
  });
}

/**
 * 에러를 Sentry에 보고 + 콘솔 출력
 * 모든 catch 블록에서 throw 대신 이걸 사용
 */
export function captureError(error: unknown, context?: Record<string, unknown>) {
  const err = error instanceof Error ? error : new Error(String(error));

  if (__DEV__) {
    console.error('[Error]', err.message, context);
  }

  if (SENTRY_DSN) {
    Sentry.captureException(err, { extra: context });
  }
}

/**
 * 유저 식별 (로그인 후 호출)
 */
export function identifyUser(userId: string, phone?: string) {
  Sentry.setUser({ id: userId, phone });
}

/**
 * 유저 식별 해제 (로그아웃 시 호출)
 */
export function clearUser() {
  Sentry.setUser(null);
}
