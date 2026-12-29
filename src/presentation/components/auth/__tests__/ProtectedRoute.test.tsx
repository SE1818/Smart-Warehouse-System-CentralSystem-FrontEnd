import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

vi.mock('@/infrastructure', () => ({
  robotService: {
    getEdgeNodeInfo: vi.fn().mockResolvedValue({ isEdgeNode: false }),
  },
}));

import { robotService } from '@/infrastructure';
import { ProtectedRoute, isSuperAdminUser } from '../ProtectedRoute';

function LoginCapture() {
  const loc = useLocation();
  const reason = (loc.state as { accessDeniedReason?: string } | null)?.accessDeniedReason;
  return (
    <div data-testid="login-route">
      Login Route{reason ? ` | ${reason}` : ''}
    </div>
  );
}

const renderProtected = (allowedRoles?: string[], children: React.ReactNode = <div data-testid="protected-content">Protected Content</div>) => {
  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route
          path="/protected"
          element={<ProtectedRoute allowedRoles={allowedRoles}>{children}</ProtectedRoute>}
        />
        <Route path="/login" element={<LoginCapture />} />
        <Route path="/unauthorized" element={<div data-testid="unauthorized-route">Unauthorized Route</div>} />
      </Routes>
    </MemoryRouter>
  );
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(robotService.getEdgeNodeInfo).mockResolvedValue({ isEdgeNode: false });
  });

  it('[N] renders children when authenticated', () => {
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'Admin', name: 'Test User' }));

    renderProtected();
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('[A] redirects to /login when authToken and refreshToken are both missing', () => {
    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'Admin' }));

    renderProtected();
    expect(screen.getByTestId('login-route')).toBeInTheDocument();
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
  });

  it('[A] redirects to /login when user data is missing even with token', () => {
    localStorage.setItem('authToken', 'valid-token');

    renderProtected();
    expect(screen.getByTestId('login-route')).toBeInTheDocument();
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
  });

  it('[A] redirects to /unauthorized when user role is not allowed', () => {
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'user', name: 'Guest' }));

    renderProtected(['Admin']);
    expect(screen.getByTestId('unauthorized-route')).toBeInTheDocument();
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
  });

  it('[N] allows access for matching role and Vietnamese diacritic staff/technical roles', () => {
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'Phục Vụ Bàn' }));

    const { unmount } = renderProtected(['staff']);
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    unmount();

    localStorage.setItem('user', JSON.stringify({ id: '2', role: 'Kỹ Thuật Viên' }));
    renderProtected(['technical']);
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('[B] allows access when allowedRoles is omitted', () => {
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'user' }));

    renderProtected(undefined);
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('[A] clears corrupted user JSON and redirects cleanly to /login without crashing', () => {
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', 'invalid-json');

    renderProtected();

    expect(screen.getByTestId('login-route')).toBeInTheDocument();
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('[A] redirects to /unauthorized when tenant is suspended or terminated', () => {
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'Staff', isSuspended: true }));

    const { unmount } = renderProtected(['staff']);
    expect(screen.getByTestId('unauthorized-route')).toBeInTheDocument();
    unmount();

    localStorage.setItem('user', JSON.stringify({ id: '1', role: 'Staff', tenantStatus: 'Terminated' }));
    renderProtected(['staff']);
    expect(screen.getByTestId('unauthorized-route')).toBeInTheDocument();
  });

  it('[N] grants SuperAdmin universal access to restricted routes and handles null in isSuperAdminUser', () => {
    expect(isSuperAdminUser(null)).toBe(false);
    expect(isSuperAdminUser({ isSuperAdmin: true })).toBe(true);
    expect(isSuperAdminUser({ role: 'super_admin' })).toBe(true);

    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '0', role: 'SuperAdmin' }));

    renderProtected(['staff']);
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('[A] clears session and redirects to /login with reason when Edge Node tenant mismatches (BR-01)', async () => {
    vi.mocked(robotService.getEdgeNodeInfo).mockResolvedValueOnce({
      isEdgeNode: true,
      subdomain: 'goldenbbq',
      restaurantName: 'Golden BBQ',
    });
    localStorage.setItem('authToken', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ id: '5', role: 'Staff', subdomain: 'otherstore' }));

    renderProtected(['staff']);

    await waitFor(() => {
      expect(screen.getByTestId('login-route')).toHaveTextContent("Golden BBQ");
    });
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});
