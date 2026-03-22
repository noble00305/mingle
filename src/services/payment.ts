import { Platform } from 'react-native';
import Purchases, { PurchasesPackage, CustomerInfo } from 'react-native-purchases';
import { DEV_MODE } from '../config/env';
import { activateSubscription } from './premium';

const REVENUECAT_IOS_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY || '';
const REVENUECAT_ANDROID_KEY = process.env.EXPO_PUBLIC_RC_ANDROID_KEY || '';

/**
 * RevenueCat 초기화 (앱 시작 시 1회)
 */
export async function initPayments() {
  if (DEV_MODE || Platform.OS === 'web') return;

  const apiKey = Platform.OS === 'ios' ? REVENUECAT_IOS_KEY : REVENUECAT_ANDROID_KEY;
  if (!apiKey) {
    console.warn('[Payment] RevenueCat API key not configured');
    return;
  }

  Purchases.configure({ apiKey });
}

/**
 * RevenueCat에 유저 식별
 */
export async function identifyPaymentUser(userId: string) {
  if (DEV_MODE || Platform.OS === 'web') return;
  try {
    await Purchases.logIn(userId);
  } catch {
    // 실패해도 앱 동작에 영향 없음
  }
}

/**
 * 구매 가능한 상품 목록 조회
 */
export async function getOfferings(): Promise<PurchasesPackage[]> {
  if (DEV_MODE || Platform.OS === 'web') {
    // DEV/Web: 더미 데이터
    return [];
  }
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current?.availablePackages || [];
  } catch {
    return [];
  }
}

/**
 * Mingle+ 구독 결제 실행
 * 성공 시 Supabase에도 기록
 */
export async function purchasePremium(
  userId: string,
  pkg?: PurchasesPackage
): Promise<{ success: boolean; message: string }> {
  // DEV 모드: mock 결제
  if (DEV_MODE || Platform.OS === 'web') {
    await activateSubscription(userId, 'apple', `dev_txn_${Date.now()}`);
    return { success: true, message: 'DEV 모드 결제 완료' };
  }

  if (!pkg) {
    const packages = await getOfferings();
    pkg = packages[0]; // 첫 번째 상품 (monthly)
  }
  if (!pkg) {
    return { success: false, message: '구매 가능한 상품이 없습니다' };
  }

  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    const isActive = customerInfo.entitlements.active['mingle_plus'] !== undefined;

    if (isActive) {
      // 결제 성공 → Supabase에 기록
      const store = Platform.OS === 'ios' ? 'apple' : 'google';
      const txnId = customerInfo.originalAppUserId || `rc_${Date.now()}`;
      await activateSubscription(userId, store as 'apple' | 'google', txnId);
      return { success: true, message: 'Mingle+ 활성화 완료!' };
    }

    return { success: false, message: '구독이 활성화되지 않았습니다' };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '결제에 실패했습니다';
    // 유저가 직접 취소한 경우
    if (msg.includes('cancelled') || msg.includes('canceled')) {
      return { success: false, message: '' }; // 취소는 에러 아님
    }
    return { success: false, message: msg };
  }
}

/**
 * 현재 구독 상태 확인
 */
export async function checkSubscriptionStatus(): Promise<boolean> {
  if (DEV_MODE || Platform.OS === 'web') return false;
  try {
    const info: CustomerInfo = await Purchases.getCustomerInfo();
    return info.entitlements.active['mingle_plus'] !== undefined;
  } catch {
    return false;
  }
}

/**
 * 구독 관리 페이지 열기 (구독 해지 등)
 */
export async function openManageSubscriptions() {
  if (Platform.OS === 'web') return;
  try {
    await Purchases.showManageSubscriptions();
  } catch {
    // 지원하지 않는 플랫폼
  }
}
