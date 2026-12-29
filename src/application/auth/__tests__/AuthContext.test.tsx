import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { useContext } from 'react';

vi.mock('@/infrastructure/api/authApi', () => ({
  __esModule: true,
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    externalLogin: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
    getProfile: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    resendVerification: vi.fn(),
    verifyEmail: vi.fn(),
  },
}));

import { authService } from '@/infrastructure/api/authApi';
import type { User, AuthResponse } from '@/domain/entities/auth';
import { AuthProvider, AuthContext, type AuthContextType } from '@/application/auth/AuthContext';

const mockLogin = vi.mocked(authService.login);
const mockRegister = vi.mocked(authService.register);
const mockLogout = vi.mocked(authService.logout);
const mockGetProfile = vi.mocked(authService.getProfile);

const sampleUser: User = {
  id: '99',
  username: 'testuser',
  email: 'test@vora.vn',
  role: 'Staff',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
};

const sampleAuthResponse: AuthResponse = {
  accessToken: 'at-mock-token',
  refreshToken: 'rt-mock-token',
  accessTokenExpiresIn: '3600',
  role: 'Staff',
  email: 'test@vora.vn',
};

function renderWithAuth(onContext?: (ctx: AuthContextType | null) => void) {
  let latestCtx: AuthContextType | null = null;
  function Consumer() {
    const ctx = useContext(AuthContext);
    latestCtx = ctx;
    onContext?.(ctx);
    return (
      <div>
        <span data-testid="loading">{String(ctx?.loading)}</span>
        <span data-testid="username">{ctx?.user?.username ?? 'null'}</span>
      </div>
    );
  }
  const view = render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );
  return { ...view, getCtx: () => latestCtx };
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('[N] renders children without throwing', async () => {
    render(
      <AuthProvider>
        <div>child content</div>
      </AuthProvider>
    );
    expect(screen.getByText('child content')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('child content')).toBeInTheDocument());
  });

  it('[B] settles from loading=true to loading=false with user=null when localStorage is empty', async () => {
    const seenLoading: boolean[] = [];
    renderWithAuth((ctx) => {
      if (ctx) seenLoading.push(ctx.loading);
    });

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(seenLoading[0]).toBe(true);
    expect(screen.getByTestId('username')).toHaveTextContent('null');
  });

  it('[N] restores valid user from localStorage on mount', async () => {
    localStorage.setItem('user', JSON.stringify({ ...sampleUser, username: 'restored-staff' }));

    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
      expect(screen.getByTestId('username')).toHaveTextContent('restored-staff');
    });
  });

  it('[A] removes malformed user JSON from localStorage on mount', async () => {
    localStorage.setItem('user', 'not-valid-json{"broken":');

    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('username')).toHaveTextContent('null');
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('[N] login calls authService.login then getProfile and persists tokens and user', async () => {
    mockLogin.mockResolvedValueOnce(sampleAuthResponse);
    mockGetProfile.mockResolvedValueOnce(sampleUser);

    const { getCtx } = renderWithAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await act(async () => {
      await getCtx()!.login('test@vora.vn', 'Password123!');
    });

    expect(mockLogin).toHaveBeenCalledWith({ email: 'test@vora.vn', password: 'Password123!' });
    expect(mockGetProfile).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('authToken')).toBe('at-mock-token');
    expect(localStorage.getItem('refreshToken')).toBe('rt-mock-token');
    expect(screen.getByTestId('username')).toHaveTextContent('testuser');
  });

  it('[N] register calls authService.register then getProfile and persists tokens', async () => {
    mockRegister.mockResolvedValueOnce({ ...sampleAuthResponse, accessToken: 'at-reg' });
    mockGetProfile.mockResolvedValueOnce({ ...sampleUser, username: 'newstaff' });

    const { getCtx } = renderWithAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await act(async () => {
      await getCtx()!.register('newstaff', 'new@vora.vn', 'SecurePass1!');
    });

    expect(mockRegister).toHaveBeenCalledWith({
      username: 'newstaff',
      email: 'new@vora.vn',
      password: 'SecurePass1!',
    });
    expect(mockGetProfile).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('authToken')).toBe('at-reg');
    expect(screen.getByTestId('username')).toHaveTextContent('newstaff');
  });

  it('[N] logout calls API and clears authToken, refreshToken, and user from localStorage', async () => {
    mockLogout.mockResolvedValueOnce(undefined);
    localStorage.setItem('authToken', 'old-token');
    localStorage.setItem('refreshToken', 'old-rt');
    localStorage.setItem('user', JSON.stringify(sampleUser));

    const { getCtx } = renderWithAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await act(async () => {
      await getCtx()!.logout();
    });

    expect(mockLogout).toHaveBeenCalledWith('old-rt');
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByTestId('username')).toHaveTextContent('null');
  });

  it('[A] logout still clears storage when API rejects', async () => {
    mockLogout.mockRejectedValueOnce(new Error('Network error'));
    localStorage.setItem('authToken', 'tok');
    localStorage.setItem('user', JSON.stringify(sampleUser));

    const { getCtx } = renderWithAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await act(async () => {
      try {
        await getCtx()!.logout();
      } catch {
        // expected rejection
      }
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('[N] refreshUser fetches profile and persists updated user to localStorage', async () => {
    const refreshed: User = { ...sampleUser, id: '7', username: 'refreshed-user' };
    mockGetProfile.mockResolvedValueOnce(refreshed);

    const { getCtx } = renderWithAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await act(async () => {
      await getCtx()!.refreshUser();
    });

    expect(mockGetProfile).toHaveBeenCalledTimes(1);
    expect(JSON.parse(localStorage.getItem('user') || '{}')).toEqual(refreshed);
    expect(screen.getByTestId('username')).toHaveTextContent('refreshed-user');
  });

  it('[A] refreshUser clears authToken, refreshToken, and user on 401 error', async () => {
    mockGetProfile.mockRejectedValueOnce(new Error('401 Unauthorized'));
    localStorage.setItem('authToken', 'expired-token');
    localStorage.setItem('refreshToken', 'expired-rt');
    localStorage.setItem('user', JSON.stringify(sampleUser));

    const { getCtx } = renderWithAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await act(async () => {
      await getCtx()!.refreshUser();
    });

    expect(mockGetProfile).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByTestId('username')).toHaveTextContent('null');
  });
});
