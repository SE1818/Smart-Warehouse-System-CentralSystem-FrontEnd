/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/presentation/components/common/Icons', () => ({
  Icons: {
    LockReset: () => <span data-testid="lock-reset-icon" />,
    Spinner: () => <span data-testid="spinner-icon" />,
    Check: () => <span data-testid="check-icon" />,
    AlertWarning: () => <span data-testid="alert-warning-icon" />,
  },
}));

vi.mock('@/infrastructure', () => ({
  authService: {
    resetPassword: vi.fn(),
  },
}));

import { ResetPasswordPage } from '../ResetPasswordPage';
import { authService } from '@/infrastructure';

function renderResetPassword(entries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={entries}>
      <ResetPasswordPage />
    </MemoryRouter>
  );
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.mocked(authService.resetPassword).mockReset();
  });

  it('shows error when no token in URL', async () => {
    renderResetPassword(['/reset-password?email=test@example.com']);
    expect(await screen.findByText('Invalid or incomplete reset link.')).toBeDefined();
  });

  it('shows error when no email in URL', async () => {
    renderResetPassword(['/reset-password?token=some-token']);
    expect(await screen.findByText('Invalid or incomplete reset link.')).toBeDefined();
  });

  it('renders form when token and email present', async () => {
    renderResetPassword(['/reset-password?token=valid-token&email=test@example.com']);
    expect(await screen.findByText('Đặt lại mật khẩu')).toBeDefined();
    const pws = screen.getAllByPlaceholderText('••••••••');
    expect(pws.length).toBe(2);
  });

  it('shows error when passwords do not match', async () => {
    renderResetPassword(['/reset-password?token=valid-token&email=test@example.com']);
    await waitFor(() => expect(screen.getAllByPlaceholderText('••••••••').length).toBe(2));
    const [pw1, pw2] = screen.getAllByPlaceholderText('••••••••');
    fireEvent.change(pw1, { target: { value: 'password123' } });
    fireEvent.change(pw2, { target: { value: 'different' } });
    const form = (pw2 as HTMLElement).closest('form')!;
    fireEvent.submit(form);
    expect(await screen.findByText('Passwords do not match.')).toBeDefined();
  });

  it('[B] shows error when password is 7 chars (just below 8-char lower boundary)', async () => {
    renderResetPassword(['/reset-password?token=valid-token&email=test@example.com']);
    await waitFor(() => expect(screen.getAllByPlaceholderText('••••••••').length).toBe(2));
    const [pw1, pw2] = screen.getAllByPlaceholderText('••••••••');
    fireEvent.change(pw1, { target: { value: '1234567' } });
    fireEvent.change(pw2, { target: { value: '1234567' } });
    const form = (pw2 as HTMLElement).closest('form')!;
    fireEvent.submit(form);
    expect(await screen.findByText('Password must be at least 8 characters.')).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('[B] accepts exact 8-char password boundary and calls resetPassword with expected payload', async () => {
    vi.mocked(authService.resetPassword).mockResolvedValueOnce({ message: 'success' });
    renderResetPassword(['/reset-password?token=valid-token&email=test@example.com']);
    await waitFor(() => expect(screen.getAllByPlaceholderText('••••••••').length).toBe(2));
    const [pw1, pw2] = screen.getAllByPlaceholderText('••••••••');
    fireEvent.change(pw1, { target: { value: '12345678' } });
    fireEvent.change(pw2, { target: { value: '12345678' } });
    const form = (pw2 as HTMLElement).closest('form')!;
    fireEvent.submit(form);
    expect(await screen.findByText((content) => content.includes('Password reset successfully'))).toBeInTheDocument();
    expect(authService.resetPassword).toHaveBeenCalledWith({
      email: 'test@example.com',
      token: 'valid-token',
      newPassword: '12345678',
    });
  });
});
