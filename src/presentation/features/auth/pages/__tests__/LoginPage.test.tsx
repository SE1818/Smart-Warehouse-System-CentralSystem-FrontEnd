import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { LoginPage } from '../LoginPage';

// Mock authService and tenantService
vi.mock('@/infrastructure', () => ({
  authService: {
    login: vi.fn(),
    logout: vi.fn(),
    resendVerification: vi.fn(),
  },
  tenantService: {
    resolveUserTenant: vi.fn().mockResolvedValue(null),
  },
  robotService: {
    getEdgeNodeInfo: vi.fn().mockResolvedValue({ isEdgeNode: false }),
  },
}));

// Mock the Icons component
vi.mock('@/presentation/components/common/Icons', () => ({
  Icons: {
    Robot: () => <span data-testid="robot-icon">RobotIcon</span>,
    AlertWarning: () => <span data-testid="alert-warning-icon">AlertIcon</span>,
    Spinner: () => <span data-testid="spinner-icon">SpinnerIcon</span>,
  },
}));

import { authService, robotService } from '@/infrastructure';

const renderLoginPage = () => {
  render(
    <BrowserRouter>
      <LoginPage />
    </BrowserRouter>
  );
};

const getEmailInput = () => screen.getByPlaceholderText('nhanvien@vora.vn');
const getPasswordInput = () => screen.getByPlaceholderText('••••••••');

const submitForm = async () => {
  const form = screen.getByPlaceholderText('nhanvien@vora.vn').closest('form')!;
  fireEvent.submit(form);
};

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('should render login form elements', () => {
    renderLoginPage();
    expect(screen.getByText('VORA')).toBeInTheDocument();
    expect(screen.getByText(/Hệ Thống Quản Trị & Vận Hành AMR/i)).toBeInTheDocument();
    expect(getEmailInput()).toBeInTheDocument();
    expect(getPasswordInput()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Đăng nhập hệ thống/i })).toBeInTheDocument();
  });

  it('should show validation errors for empty fields', async () => {
    renderLoginPage();
    await submitForm();
    expect(await screen.findByText('Email không được để trống.')).toBeInTheDocument();
  });

  it('should validate email format', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(getEmailInput(), 'invalid-email');
    await user.type(getPasswordInput(), 'password123');
    await submitForm();

    expect(await screen.findByText('Email không đúng định dạng.')).toBeInTheDocument();
  });

  it('should validate minimum password length', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(getEmailInput(), 'test@example.com');
    await user.type(getPasswordInput(), '12345');
    await submitForm();

    expect(await screen.findByText('Mật khẩu phải có ít nhất 6 ký tự.')).toBeInTheDocument();
  });

  it('[B] accepts exact minimum boundary password length (6 characters)', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockResolvedValueOnce({
      accessToken: 'mock.eyJzdWIiOiIxMjMiLCJyb2xlIjoic3RhZmYifQ==.token',
      refreshToken: 'rt-min',
      accessTokenExpiresIn: '3600',
      role: 'staff',
      email: 'test@example.com',
    });

    renderLoginPage();
    await user.type(getEmailInput(), 'test@example.com');
    await user.type(getPasswordInput(), '123456');
    await submitForm();

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: '123456',
      });
    });
  });

  it('should show loading state during login', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockImplementation(() => new Promise(() => {}));

    renderLoginPage();

    await user.type(getEmailInput(), 'test@example.com');
    await user.type(getPasswordInput(), 'password123');
    await user.click(screen.getByRole('button', { name: /Đăng nhập hệ thống/i }));

    expect(screen.getByText('Đang xác thực hệ thống...')).toBeInTheDocument();
  });

  it('should store token after successful login', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockResolvedValueOnce({
      accessToken: 'mock.eyJzdWIiOiIxMjMiLCJyb2xlIjoidGVjaG5pY2FsIn0=.token',
      refreshToken: 'mock-refresh',
      accessTokenExpiresIn: '3600',
      role: 'technical',
      email: 'engineer@vora.vn',
    });

    renderLoginPage();

    await user.type(getEmailInput(), 'engineer@vora.vn');
    await user.type(getPasswordInput(), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Đăng nhập hệ thống/i }));

    await waitFor(() => {
      expect(localStorage.getItem('authToken')).toBe('mock.eyJzdWIiOiIxMjMiLCJyb2xlIjoidGVjaG5pY2FsIn0=.token');
      expect(localStorage.getItem('refreshToken')).toBe('mock-refresh');
    });
  });

  it('should handle login error', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockRejectedValueOnce({
      response: { data: { message: 'Sai email hoặc mật khẩu' } },
    });

    renderLoginPage();

    await user.type(getEmailInput(), 'test@example.com');
    await user.type(getPasswordInput(), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /Đăng nhập hệ thống/i }));

    expect(await screen.findByText('Sai email hoặc mật khẩu')).toBeInTheDocument();
  });

  it('should populate credentials when quick role buttons are clicked', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const techBtn = screen.getByRole('button', { name: /Kỹ Sư Kỹ Thuật/i });
    await user.click(techBtn);

    expect(getEmailInput()).toHaveValue('engineer@vora.vn');
    expect(getPasswordInput()).toHaveValue('Password123!');

    const staffBtn = screen.getByRole('button', { name: /Nhân Viên Vận Hành/i });
    await user.click(staffBtn);

    expect(getEmailInput()).toHaveValue('staff@vora.vn');
    expect(getPasswordInput()).toHaveValue('Password123!');
  });

  it('should display password reset success message from navigation state', async () => {
    const { MemoryRouter } = await import('react-router-dom');
    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { passwordResetSuccess: true } }]}>
        <LoginPage />
      </MemoryRouter>
    );
    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('Đổi mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.');
    expect(banner.className).toContain('bg-emerald-50');
  });

  it('toggles password visibility via the eye icon button', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const passwordInput = getPasswordInput();
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('should handle resend verification email', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockRejectedValueOnce({
      response: { data: { code: 'EMAIL_NOT_VERIFIED', message: 'Email chưa xác minh.' } },
    });
    vi.mocked(authService.resendVerification).mockResolvedValueOnce({ message: 'Success' });

    renderLoginPage();

    await user.type(getEmailInput(), 'test@example.com');
    await user.type(getPasswordInput(), 'password123');
    await user.click(screen.getByRole('button', { name: /Đăng nhập hệ thống/i }));

    const resendBtn = await screen.findByRole('button', { name: 'Gửi lại email xác minh' });
    expect(resendBtn).toBeInTheDocument();

    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    await user.click(resendBtn);
    expect(authService.resendVerification).toHaveBeenCalledWith({ email: 'test@example.com' });
    expect(alertSpy).toHaveBeenCalledWith('Email xác thực mới đã được gửi. Vui lòng kiểm tra hộp thư của bạn.');
    alertSpy.mockRestore();
  });

  it('should block login when user tenant does not match edge node tenant', async () => {
    const user = userEvent.setup();
    vi.mocked(robotService.getEdgeNodeInfo).mockResolvedValue({
      isEdgeNode: true,
      subdomain: 'goldenbbq',
      restaurantName: 'Nhà Hàng Golden BBQ',
    });

    const payload = btoa(JSON.stringify({ sub: '123', role: 'staff', subdomain: 'dmitryslovaski' }));
    vi.mocked(authService.login).mockResolvedValueOnce({
      accessToken: `mock.${payload}.token`,
      refreshToken: 'mock-refresh',
      accessTokenExpiresIn: '3600',
      role: 'staff',
    });

    renderLoginPage();

    await user.type(getEmailInput(), 'dmitry@other.com');
    await user.type(getPasswordInput(), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Đăng nhập hệ thống/i }));

    expect(await screen.findByText(/Truy cập bị từ chối: Thiết bị tại quán này thuộc nhà hàng 'Nhà Hàng Golden BBQ'/i)).toBeInTheDocument();
    expect(localStorage.getItem('authToken')).toBeNull();
  });

  it('should allow login when user tenant matches edge node tenant', async () => {
    const user = userEvent.setup();
    vi.mocked(robotService.getEdgeNodeInfo).mockResolvedValue({
      isEdgeNode: true,
      subdomain: 'goldenbbq',
      restaurantName: 'Nhà Hàng Golden BBQ',
    });

    const payload = btoa(JSON.stringify({ sub: '123', role: 'staff', subdomain: 'goldenbbq' }));
    vi.mocked(authService.login).mockResolvedValueOnce({
      accessToken: `mock.${payload}.token`,
      refreshToken: 'mock-refresh',
      accessTokenExpiresIn: '3600',
      role: 'staff',
    });

    renderLoginPage();

    await user.type(getEmailInput(), 'staff@goldenbbq.com');
    await user.type(getPasswordInput(), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Đăng nhập hệ thống/i }));

    await waitFor(() => {
      expect(localStorage.getItem('authToken')).toBe(`mock.${payload}.token`);
    });
  });
});
