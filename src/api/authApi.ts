import { ENV } from '@/src/config/env';
import { apiRequest, getStoredToken } from '@/src/api/httpClient';
import { mockService } from '@/src/api/mockService';
import type {
  AuthSession,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from '@/src/types';

export const authApi = {
  login(payload: LoginPayload): Promise<AuthSession> {
    if (ENV.useMockApi) {
      return mockService.login(payload);
    }
    return apiRequest<AuthSession>('/auth/login', {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });
  },

  register(payload: RegisterPayload): Promise<AuthSession> {
    if (ENV.useMockApi) {
      return mockService.register(payload);
    }
    return apiRequest<AuthSession>('/auth/register', {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });
  },

  forgotPassword(payload: ForgotPasswordPayload): Promise<{ message: string }> {
    if (ENV.useMockApi) {
      return mockService.forgotPassword(payload);
    }
    return apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });
  },

  getCurrentUser(): Promise<User> {
    if (ENV.useMockApi) {
      return mockService.getCurrentUser(getStoredToken());
    }
    return apiRequest<User>('/auth/me', { method: 'GET' });
  },

  updateProfile(payload: UpdateProfilePayload): Promise<User> {
    if (ENV.useMockApi) {
      return mockService.updateProfile(getStoredToken(), payload);
    }
    return apiRequest<User>('/auth/profile', {
      method: 'PATCH',
      body: payload,
    });
  },

  async logout(): Promise<void> {
    if (ENV.useMockApi) {
      return;
    }
    await apiRequest<void>('/auth/logout', { method: 'POST' });
  },
};
