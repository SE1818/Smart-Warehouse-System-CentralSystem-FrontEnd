import type {
  AuthResponse,
  ExternalLoginRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResendVerificationRequest,
  ResetPasswordRequest,
  User,
} from '../entities/auth';

export interface IAuthGateway {
  login(data: LoginRequest): Promise<AuthResponse>;
  register(data: RegisterRequest): Promise<AuthResponse>;
  externalLogin(data: ExternalLoginRequest): Promise<AuthResponse>;
  getProfile(): Promise<User>;
  logout(refreshToken?: string): Promise<void>;
  forgotPassword(data: ForgotPasswordRequest): Promise<void>;
  resetPassword(data: ResetPasswordRequest): Promise<void>;
  resendVerification(data: ResendVerificationRequest): Promise<void>;
}
