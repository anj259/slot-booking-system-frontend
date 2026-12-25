import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import { authApi } from '@/src/api/authApi';
import { ENV } from '@/src/config/env';
import type {
  AuthSession,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from '@/src/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isSubmitting: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isInitializing: true,
  isSubmitting: false,
  error: null,
};

function persistSession(session: AuthSession): void {
  try {
    localStorage.setItem(ENV.sessionStorageKey, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

function clearStoredSession(): void {
  try {
    localStorage.removeItem(ENV.sessionStorageKey);
  } catch {
    // Ignore storage errors
  }
}

export const restoreSession = createAsyncThunk<AuthSession | null>(
  'auth/restoreSession',
  async () => {
    try {
      const raw = localStorage.getItem(ENV.sessionStorageKey);
      if (!raw) return null;
      const saved = JSON.parse(raw) as AuthSession;
      if (!saved?.token || (saved.expiresAt && new Date(saved.expiresAt).getTime() <= Date.now())) {
        clearStoredSession();
        return null;
      }
      const user = await authApi.getCurrentUser();
      const refreshed: AuthSession = { ...saved, user };
      persistSession(refreshed);
      return refreshed;
    } catch {
      clearStoredSession();
      return null;
    }
  }
);

export const loginUser = createAsyncThunk<AuthSession, LoginPayload, { rejectValue: string }>(
  'auth/login',
  async (payload, { rejectWithValue }) => {
    try {
      const session = await authApi.login(payload);
      persistSession(session);
      return session;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  }
);

export const registerUser = createAsyncThunk<
  AuthSession,
  RegisterPayload,
  { rejectValue: string }
>('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const session = await authApi.register(payload);
    persistSession(session);
    return session;
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Unable to create account.');
  }
});

export const updateUserProfile = createAsyncThunk<
  User,
  UpdateProfilePayload,
  { rejectValue: string }
>('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    const updatedUser = await authApi.updateProfile(payload);
    const raw = localStorage.getItem(ENV.sessionStorageKey);
    if (raw) {
      const session = JSON.parse(raw) as AuthSession;
      persistSession({ ...session, user: updatedUser });
    }
    return updatedUser;
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Unable to update profile.');
  }
});

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try {
    await authApi.logout();
  } finally {
    clearStoredSession();
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
    setAuthSession(state, action: PayloadAction<AuthSession>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.isInitializing = false;
      state.error = null;
      persistSession(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.isInitializing = true;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.isInitializing = false;
        if (action.payload) {
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.isAuthenticated = true;
        } else {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }
      })
      .addCase(restoreSession.rejected, (state) => {
        state.isInitializing = false;
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
      })
      .addCase(loginUser.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Sign in failed.';
      })
      .addCase(registerUser.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Registration failed.';
      })
      .addCase(updateUserProfile.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.user = action.payload;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Profile update failed.';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = null;
      });
  },
});

export const { clearAuthError, setUser, setAuthSession } = authSlice.actions;
export default authSlice.reducer;
