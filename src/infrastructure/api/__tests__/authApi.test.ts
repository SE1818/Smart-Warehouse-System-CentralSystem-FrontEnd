import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/infrastructure/http/apiClient', () => ({
  __esModule: true,
  default: { post: vi.fn(), get: vi.fn() },
}));

import apiClient from '@/infrastructure/http/apiClient';
import { authService } from '@/infrastructure/api/authApi';

const mockPost = apiClient.post as ReturnType<typeof vi.fn>;
const mockGet = apiClient.get as ReturnType<typeof vi.fn>;

beforeEach(() => { vi.clearAllMocks(); });

describe('authService', () => {
  it('login posts credentials and returns token', async () => {
    mockPost.mockResolvedValue({ data: { accessToken: 't1', refreshToken: 'r1', accessTokenExpiresIn: '3600s', role: 'Customer', email: 'u@t.com' } });
    const res = await authService.login({ email: 'u@t.com', password: 'pass' });
    expect(res.accessToken).toBe('t1');
  });

  it('register returns accessToken', async () => {
    mockPost.mockResolvedValue({ data: { accessToken: 't1', refreshToken: 'r1', accessTokenExpiresIn: '3600s', role: 'Customer', email: 'n@t.com' } });
    const res = await authService.register({ email: 'n@t.com', password: 'p', username: 'New User' });
    expect(res.accessToken).toBe('t1');
  });

  it('externalLogin with Google', async () => {
    mockPost.mockResolvedValue({ data: { accessToken: 't1', refreshToken: 'r1', accessTokenExpiresIn: '3600s', role: 'Customer' } });
    await authService.externalLogin({ provider: 'Google', idToken: 'gt' });
    expect(mockPost).toHaveBeenCalledWith('/auth/external-login', { provider: 'Google', idToken: 'gt' });
  });

  it('refreshToken', async () => {
    mockPost.mockResolvedValue({ data: { accessToken: 'new', refreshToken: 'r2', accessTokenExpiresIn: '3600s', role: 'Customer' } });
    const res = await authService.refreshToken('rt');
    expect(res.accessToken).toBe('new');
    expect(mockPost).toHaveBeenCalledWith('/auth/refresh-token', { refreshToken: 'rt' });
  });

  it('logout', async () => {
    mockPost.mockResolvedValue({ data: {} });
    await authService.logout('rt');
    expect(mockPost).toHaveBeenCalledWith('/auth/logout', { refreshToken: 'rt' });
  });

  it('getProfile returns User', async () => {
    mockGet.mockResolvedValue({ data: { id: 'u1', username: 'User', email: 'u@t.com', role: 'Customer', isActive: true, createdAt: '2024-01-01' } });
    const res = await authService.getProfile();
    expect(mockGet).toHaveBeenCalledWith('/auth/profile');
    expect(res.username).toBe('User');
  });

  it('forgotPassword', async () => {
    mockPost.mockResolvedValue({ data: { message: 'Email sent' } });
    const res = await authService.forgotPassword({ email: 'u@t.com' });
    expect(res.message).toBe('Email sent');
  });

  it('resetPassword', async () => {
    mockPost.mockResolvedValue({ data: { message: 'Reset ok' } });
    const res = await authService.resetPassword({ email: 'u@t.com', token: 'tk', newPassword: 'np' });
    expect(res.message).toBe('Reset ok');
  });

  it('resendVerification', async () => {
    mockPost.mockResolvedValue({ data: { message: 'Sent' } });
    const res = await authService.resendVerification({ email: 'u@t.com' });
    expect(res.message).toBe('Sent');
  });

  it('verifyEmail with token via query params', async () => {
    mockGet.mockResolvedValue({ data: { message: 'Verified' } });
    const res = await authService.verifyEmail('token123');
    expect(mockGet).toHaveBeenCalledWith('/auth/verify-email', { params: { token: 'token123' } });
    expect(res.message).toBe('Verified');
  });
});
