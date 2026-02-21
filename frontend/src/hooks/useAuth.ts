import { create } from 'zustand';
import { api } from '@/lib/api';
import { setToken, removeToken, getToken } from '@/lib/auth';
import { User, LoginResponse } from '@/types';

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (token: string) => void;
    logout: () => void;
    fetchUser: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
    user: null,
    isAuthenticated: !!getToken(),
    isLoading: false,
    login: (token: string) => {
        setToken(token);
        set({ isAuthenticated: true });
    },
    logout: () => {
        removeToken();
        set({ user: null, isAuthenticated: false });
    },
    fetchUser: async () => {
        set({ isLoading: true });
        try {
            const response = await api.get<User>('/users/me');
            set({ user: response.data, isAuthenticated: true });
        } catch (error) {
            removeToken();
            set({ user: null, isAuthenticated: false });
        } finally {
            set({ isLoading: false });
        }
    },
}));
