import apiClient from '@/infrastructure/http/apiClient';
import type { LoginRequest, RegisterRequest, ExternalLoginRequest, AuthResponse, User, ForgotPasswordRequest, ResetPasswordRequest, ResendVerificationRequest } from '@/domain/entities/auth';

export const authService = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    const res = await apiClient.post('/auth/login', data);
    return res.data;
  },
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const res = await apiClient.post('/auth/register', data);
    return res.data;
  },
  async externalLogin(data: ExternalLoginRequest): Promise<AuthResponse> {
    const res = await apiClient.post('/auth/external-login', data);
    return res.data;
  },
  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const res = await apiClient.post('/auth/refresh-token', { refreshToken });
    return res.data;
  },
  async logout(refreshToken?: string): Promise<void> {
    await apiClient.post('/auth/logout', { refreshToken: refreshToken ?? '' });
  },
  async getProfile(): Promise<User> {
    const res = await apiClient.get('/auth/profile');
    return res.data;
  },
  async forgotPassword(data: ForgotPasswordRequest): Promise<{ message: string }> {
    const clientUrl = data.clientUrl || (typeof window !== 'undefined' ? window.location.origin : undefined);
    const res = await apiClient.post('/auth/forgot-password', { ...data, clientUrl });
    return res.data;
  },
  async resetPassword(data: ResetPasswordRequest): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/reset-password', data);
    return res.data;
  },
  async resendVerification(data: ResendVerificationRequest): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/resend-verification', data);
    return res.data;
  },
  async verifyEmail(token: string): Promise<{ message: string }> {
    const res = await apiClient.get('/auth/verify-email', { params: { token } });
    return res.data;
  },
};
