import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore, usePremiumStore } from './src/stores';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { initSentry, identifyUser, clearUser } from './src/config/sentry';
import { initPayments, identifyPaymentUser } from './src/services/payment';
import { OfflineBanner } from './src/components/OfflineBanner';
import { DEV_MODE } from './src/config/env';
import type {
  RootStackParamList, MainTabParamList, ChatStackParamList, ProfileStackParamList,
} from './src/types';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import ChatListScreen from './src/screens/ChatListScreen';
import ChatScreen from './src/screens/ChatScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PremiumScreen from './src/screens/PremiumScreen';
import EditVoiceScreen from './src/screens/EditVoiceScreen';
import EditPromptsScreen from './src/screens/EditPromptsScreen';
import EditPhotosScreen from './src/screens/EditPhotosScreen';
import IdealTypeScreen from './src/screens/IdealTypeScreen';
import PrivacyScreen from './src/screens/PrivacyScreen';

// ============================================================
// Theme
// ============================================================

const MingleTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: '#6366F1',
    background: '#0B0F1A',
    card: '#111827',
    text: '#F1F5F9',
    border: '#334155',
    notification: '#F472B6',
  },
};

// ============================================================
// DEV MODE - 환경변수로 제어
// .env 에 EXPO_PUBLIC_DEV_MODE=true 추가하면 개발모드 활성화
// 배포 시 .env에서 제거하거나 false로 설정
// ============================================================

// 앱 시작 시 1회 초기화
initSentry();
initPayments();

// ============================================================
// Type-safe Navigators
// ============================================================

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const ChatStackNav = createNativeStackNavigator<ChatStackParamList>();
const ProfileStackNav = createNativeStackNavigator<ProfileStackParamList>();

function ChatNavigator() {
  return (
    <ChatStackNav.Navigator screenOptions={{ headerShown: false }}>
      <ChatStackNav.Screen name="ChatList" component={ChatListScreen} />
      <ChatStackNav.Screen name="ChatRoom" component={ChatScreen} />
    </ChatStackNav.Navigator>
  );
}

function ProfileNavigator() {
  return (
    <ProfileStackNav.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStackNav.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStackNav.Screen name="EditVoice" component={EditVoiceScreen} />
      <ProfileStackNav.Screen name="EditPrompts" component={EditPromptsScreen} />
      <ProfileStackNav.Screen name="EditPhotos" component={EditPhotosScreen} />
      <ProfileStackNav.Screen name="IdealType" component={IdealTypeScreen} />
      <ProfileStackNav.Screen name="Privacy" component={PrivacyScreen} />
    </ProfileStackNav.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0B0F1A',
          borderTopColor: '#1E293B',
          borderTopWidth: 1,
          paddingTop: 8,
          paddingBottom: 28,
          height: 80,
        },
        tabBarActiveTintColor: '#818CF8',
        tabBarInactiveTintColor: '#64748B',
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'heart';
          if (route.name === 'Discover') iconName = focused ? 'heart' : 'heart-outline';
          else if (route.name === 'Chats') iconName = focused ? 'chatbubble' : 'chatbubble-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={24} color={color} />;
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const },
      })}
    >
      <Tab.Screen name="Discover" component={DiscoverScreen}
        options={{ tabBarLabel: '추천' }} />
      <Tab.Screen name="Chats" component={ChatNavigator}
        options={{ tabBarLabel: '채팅' }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            // 채팅 탭을 누르면 항상 채팅 목록으로 리셋
            navigation.navigate('Chats', { screen: 'ChatList' });
          },
        })} />
      <Tab.Screen name="Profile" component={ProfileNavigator}
        options={{ tabBarLabel: '프로필' }}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('Profile', { screen: 'ProfileMain' });
          },
        })} />
    </Tab.Navigator>
  );
}

// ============================================================
// Root App
// ============================================================

export default function App() {
  const { user, isLoading, isOnboarded, initialize, setUser, setOnboarded } = useAuthStore();
  const { checkStatus, showPaywall, setShowPaywall } = usePremiumStore();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();

  useEffect(() => {
    if (DEV_MODE) {
      setUser({
        id: 'dev-user-001',
        phone: '01012345678',
        is_active: true,
        is_banned: false,
        is_premium: false,
        premium_expires_at: null,
        phone_verified: true,
        face_verified: true,
        work_verified: false,
        created_at: new Date().toISOString(),
      });
      setOnboarded(true);
    } else {
      initialize();
    }
  }, []);

  useEffect(() => {
    if (user) {
      identifyUser(user.id, user.phone);
      identifyPaymentUser(user.id);
      if (!DEV_MODE) checkStatus(user.id);
    } else {
      clearUser();
    }
  }, [user]);

  // showPaywall → Premium 모달 이동
  useEffect(() => {
    if (showPaywall && navigationRef.isReady()) {
      navigationRef.navigate('Premium');
      setShowPaywall(false);
    }
  }, [showPaywall]);

  if (isLoading && !DEV_MODE) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0B0F1A' }}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <NavigationContainer ref={navigationRef} theme={MingleTheme}>
        <StatusBar style="light" />
        <OfflineBanner />
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!user ? (
            <>
              <Stack.Screen name="Splash" component={SplashScreen} />
              <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            </>
          ) : !isOnboarded ? (
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          ) : (
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} />
              <Stack.Screen name="Premium" component={PremiumScreen}
                options={{ presentation: 'modal' }} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </ErrorBoundary>
  );
}
