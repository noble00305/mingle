import { create } from 'zustand';
import type {
  User, Profile, RecommendationCard, ChatRoom, Match, Message,
} from '../types';
import { getCurrentUser, getProfile } from '../services/auth';
import { getTodayRecommendations, generateDailyRecommendations } from '../services/matching';
import { getActiveMatches, loadMessages } from '../services/chat';
import { checkPremiumStatus, getFeatureLimits } from '../services/premium';

// ============================================================
// Auth Store
// ============================================================

interface AuthState {
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isOnboarded: boolean;

  initialize: () => Promise<void>;
  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  setOnboarded: (val: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  isLoading: true,
  isOnboarded: false,

  initialize: async () => {
    set({ isLoading: true });
    try {
      const user = await getCurrentUser();
      if (user) {
        const profile = await getProfile(user.id);
        set({ user, profile, isOnboarded: !!profile, isLoading: false });
      } else {
        set({ user: null, profile: null, isOnboarded: false, isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile, isOnboarded: !!profile }),
  setOnboarded: (val) => set({ isOnboarded: val }),
  logout: () => set({ user: null, profile: null, isOnboarded: false }),
}));

// ============================================================
// Matching Store (TODO: DEV_MODE 해제 후 Supabase 연동 시 사용)
// ============================================================

interface MatchingState {
  recommendations: RecommendationCard[];
  currentIndex: number;
  isLoading: boolean;
  passedIds: string[];     // for rewind feature

  loadRecommendations: (userId: string, isPremium: boolean) => Promise<void>;
  nextCard: () => void;
  prevCard: () => void;
  removeCard: (recId: string) => void;
  setCurrentIndex: (idx: number) => void;
}

export const useMatchingStore = create<MatchingState>((set, get) => ({
  recommendations: [],
  currentIndex: 0,
  isLoading: false,
  passedIds: [],

  loadRecommendations: async (userId, isPremium) => {
    set({ isLoading: true });
    try {
      await generateDailyRecommendations(userId, isPremium);
      const recs = await getTodayRecommendations(userId);
      set({ recommendations: recs, currentIndex: 0, isLoading: false });
    } catch (err) {
      console.error('Failed to load recommendations:', err);
      set({ isLoading: false });
    }
  },

  nextCard: () => {
    const { currentIndex, recommendations } = get();
    if (currentIndex < recommendations.length - 1) {
      set({ currentIndex: currentIndex + 1 });
    }
  },

  prevCard: () => {
    const { currentIndex } = get();
    if (currentIndex > 0) {
      set({ currentIndex: currentIndex - 1 });
    }
  },

  removeCard: (recId) => {
    set(state => ({
      recommendations: state.recommendations.filter(r => r.recommendation.id !== recId),
      currentIndex: Math.min(state.currentIndex, Math.max(0, state.recommendations.length - 2)),
    }));
  },

  setCurrentIndex: (idx) => set({ currentIndex: idx }),
}));

// ============================================================
// Chat Store (TODO: DEV_MODE 해제 후 Supabase 연동 시 사용)
// ============================================================

interface ChatState {
  chatRooms: ChatRoom[];
  activeChatId: string | null;
  activeMessages: Message[];
  isLoading: boolean;

  loadChatRooms: (userId: string) => Promise<void>;
  setActiveChat: (matchId: string | null) => void;
  loadMessages: (matchId: string) => Promise<void>;
  addMessage: (message: Message) => void;
  updateMatch: (matchId: string, updates: Partial<Match>) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chatRooms: [],
  activeChatId: null,
  activeMessages: [],
  isLoading: false,

  loadChatRooms: async (userId) => {
    set({ isLoading: true });
    try {
      const rooms = await getActiveMatches(userId);
      set({ chatRooms: rooms, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setActiveChat: (matchId) => set({ activeChatId: matchId }),

  loadMessages: async (matchId) => {
    const messages = await loadMessages(matchId);
    set({ activeMessages: messages });
  },

  addMessage: (message) => {
    set(state => ({
      activeMessages: [...state.activeMessages, message],
      chatRooms: state.chatRooms.map(room =>
        room.match.id === message.match_id
          ? { ...room, match: { ...room.match, last_message: message } }
          : room
      ),
    }));
  },

  updateMatch: (matchId, updates) => {
    set(state => ({
      chatRooms: state.chatRooms.map(room =>
        room.match.id === matchId
          ? { ...room, match: { ...room.match, ...updates } }
          : room
      ),
    }));
  },
}));

// ============================================================
// Premium Store
// ============================================================

interface PremiumState {
  isPremium: boolean;
  showPaywall: boolean;
  features: ReturnType<typeof getFeatureLimits>;

  checkStatus: (userId: string) => Promise<void>;
  setPremium: (val: boolean) => void;
  setShowPaywall: (val: boolean) => void;
}

export const usePremiumStore = create<PremiumState>((set) => ({
  isPremium: false,
  showPaywall: false,
  features: getFeatureLimits(false),

  checkStatus: async (userId) => {
    const isPremium = await checkPremiumStatus(userId);
    set({
      isPremium,
      features: getFeatureLimits(isPremium),
    });
  },

  setPremium: (val) => set({
    isPremium: val,
    features: getFeatureLimits(val),
  }),

  setShowPaywall: (val) => set({ showPaywall: val }),
}));

// ============================================================
// Dev Chat Store (DEV MODE - local state, no Supabase)
// ============================================================

export interface DevChat {
  id: string;
  nickname: string;
  age: number;
  photo: string;
  vibe: number;
  prompts: Array<{ q: string; a: string }>;
  dims: Record<string, number>;
  dist: string;
  day: number;
  revealed: boolean;
  lastMsg: string;
  startedAt: number;
}

interface DevChatState {
  activeChats: DevChat[];
  addChat: (profile: any) => boolean;  // returns false if limit reached
  updateChat: (id: string, updates: Partial<DevChat>) => void;
  removeChat: (id: string) => void;
}

export const useDevChatStore = create<DevChatState>((set, get) => ({
  activeChats: [],

  addChat: (profile) => {
    const { activeChats } = get();
    if (activeChats.length >= 3) return false;
    if (activeChats.find(c => c.id === profile.id)) return true; // already exists

    set({
      activeChats: [...activeChats, {
        id: profile.id,
        nickname: profile.nickname,
        age: profile.age,
        photo: profile.photo,
        vibe: profile.vibe,
        prompts: profile.prompts,
        dims: profile.dims,
        dist: profile.dist,
        day: 1,
        revealed: false,
        lastMsg: '',
        startedAt: Date.now(),
      }],
    });
    return true;
  },

  updateChat: (id, updates) => {
    set(state => ({
      activeChats: state.activeChats.map(c => c.id === id ? { ...c, ...updates } : c),
    }));
  },

  removeChat: (id) => {
    set(state => ({
      activeChats: state.activeChats.filter(c => c.id !== id),
    }));
  },
}));