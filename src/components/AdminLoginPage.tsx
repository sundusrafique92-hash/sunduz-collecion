import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { AdminAuthStatus, AdminUser } from '../types';

interface AdminLoginPageProps {
  authStatus: AdminAuthStatus | null;
  statusLoading: boolean;
  sessionNotice?: string | null;
  onAuthenticated: (token: string, admin: AdminUser) => void;
  onBackToStore: () => void;
}

export function AdminLoginPage({
  authStatus,
  statusLoading,
  sessionNotice,
  onAuthenticated,
  onBackToStore,
}: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetupMode = Boolean(authStatus?.setupRequired);
  const isEnvMissing = Boolean(authStatus?.envRequired);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid administrator email address.');
      return;
    }

    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    if (isSetupMode) {
      if (password.length < 8) {
        setError('Please choose a strong password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter the same password.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isSetupMode ? '/api/admin/setup' : '/api/admin/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? ((await response.json().catch(() => ({}))) as {
            token?: string;
            admin?: AdminUser;
            error?: string;
          })
        : {};

      if (!response.ok || !data.token || !data.admin) {
        setError(
          data.error ||
            (!contentType.includes('application/json')
              ? 'Admin authentication endpoint is unavailable on this host. Deploy via Git with netlify.toml and configure ADMIN_EMAIL and ADMIN_PASSWORD in environment variables.'
              : 'Unable to sign in. Please verify your credentials and try again.'),
        );
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.admin);
    } catch {
      setError('Unable to reach the authentication server. Please check your connection and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#fdfbf6] via-[#f7f0e1] to-[#fdfbf6] px-4 py-12 text-[#221c14]">
      <div className="w-full max-w-md border border-[#d4af37] bg-white p-7 shadow-[0_14px_40px_rgba(200,157,40,0.16)] sm:p-9">
        <div className="flex flex-col items-center text-center">
          <img
            src="/src/assets/images/sunduz_pure_gold_logo_1798286009945.jpg"
            alt="Sunduz Collection golden logo"
            referrerPolicy="no-referrer"
            className="h-20 w-28 object-contain mix-blend-multiply"
          />
          <div className="mt-2 inline-flex items-center gap-1.5 border border-[#e4cfa0] bg-[#fdfbf6] px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#8f6814]">
            <Lock className="h-3 w-3 text-[#b88b1e]" aria-hidden="true" />
            RESTRICTED ADMIN PORTAL
          </div>
          <h1 className="gold-heading mt-4 font-serif text-3xl font-semibold">
            {isSetupMode ? 'Admin Account Setup' : 'Administrator Sign In'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5f5443]">
            {isSetupMode
              ? 'First-run setup: create your administrator email and password. Once saved, setup locks automatically.'
              : 'Sign in with your verified administrator credentials to manage products, orders, and customer messages.'}
          </p>
        </div>

        {statusLoading ? (
          <div className="my-10 flex items-center justify-center gap-2 text-xs text-[#5f5443]">
            <Loader2 className="h-4 w-4 animate-spin text-[#c99d28]" aria-hidden="true" />
            <span>Checking admin security status...</span>
          </div>
        ) : isEnvMissing ? (
          <div className="mt-6 space-y-4 border border-[#d4af37]/80 bg-[#fdfbf6] p-5 text-xs leading-relaxed text-[#4a4134]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9c7316]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#7c590f]">Environment Variables Required</p>
                <p className="mt-1">
                  To enable protected <code className="font-mono text-[11px]">/admin</code> access on Netlify, add these variables under <strong>Site configuration → Environment variables</strong> and redeploy:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 font-mono text-[11px] text-[#221c14]">
                  <li>ADMIN_EMAIL</li>
                  <li>ADMIN_PASSWORD</li>
                  <li>ADMIN_SESSION_SECRET</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            {sessionNotice && !error && (
              <div className="border border-[#e4cfa0] bg-[#f7f0e1] px-3.5 py-2.5 text-xs text-[#7c590f]">
                {sessionNotice}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 border border-[#e9bcbc] bg-[#fdf2f2] px-3.5 py-2.5 text-xs text-[#991b1b]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#221c14]">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sunduzcollection.com"
                className="mt-1.5 h-11 w-full border border-[#d4af37]/80 bg-[#fdfbf6] px-3.5 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#221c14]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetupMode ? 'Minimum 8 characters' : 'Enter administrator password'}
                  className="h-11 w-full border border-[#d4af37]/80 bg-[#fdfbf6] pl-3.5 pr-10 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7c590f] hover:text-[#221c14]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div>
                <label htmlFor="admin-confirm-password" className="block text-xs font-semibold text-[#221c14]">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 h-11 w-full border border-[#d4af37]/80 bg-[#fdfbf6] px-3.5 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="gold-btn mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 text-xs font-semibold tracking-wider"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{isSetupMode ? 'Creating Account...' : 'Verifying...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{isSetupMode ? 'Create Admin Account & Sign In' : 'Sign In to Dashboard'}</span>
                </>
              )}
            </button>

            <p className="pt-1 text-center text-[11px] leading-relaxed text-[#5f5443]">
              Sessions are verified server-side and kept only in memory—closing this tab signs you out automatically.
            </p>
          </form>
        )}

        <div className="mt-7 border-t border-[#e4cfa0] pt-5 text-center">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f6814] transition-colors hover:text-[#221c14]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to Sunduz Collection Storefront
          </button>
        </div>
      </div>
    </div>
  );
}
