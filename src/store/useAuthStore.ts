import { create } from 'zustand';

interface UserData {
  uid: string;
  name: string;
  email: string;
  ffUid?: string;
  diamonds: number;
  referralCode: string;
  referredBy?: string;
  role: 'user' | 'admin';
  isBanned: boolean;
  createdAt: any;
  dailyAdsWatched: number;
  lastAdWatchedAt?: any;
}

interface AuthState {
  user: UserData | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: UserData | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (loading) => set({ isLoading: loading }),
}));
