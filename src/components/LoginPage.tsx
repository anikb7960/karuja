import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';

export type LoginRole = 'customer' | 'admin';

interface LoginPageProps {
  initialRole?: LoginRole;
  onCustomerAuthenticated: () => void;
  onAdminAuthenticated: () => void;
}

export function LoginPage({
  initialRole = 'customer',
  onCustomerAuthenticated,
  onAdminAuthenticated,
}: LoginPageProps) {
  const {
    user,
    authError,
    clearAuthError,
    signInWithGoogle,
    logOut,
    adminSession,
    adminAuthReady,
    adminConfigured,
    adminAuthError,
    clearAdminAuthError,
    adminSignIn,
    adminSetup,
  } = useAuth();

  const [role, setRole] = useState<LoginRole>(initialRole);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSwitch = (next: LoginRole) => {
    setRole(next);
    setLocalError(null);
    clearAuthError();
    clearAdminAuthError();
  };

  const handleCustomerLogin = async () => {
    setLocalError(null);
    clearAuthError();
    setSubmitting(true);
    const signedIn = await signInWithGoogle();
    setSubmitting(false);
    if (signedIn) {
      onCustomerAuthenticated();
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAdminAuthError();

    const cleanUser = adminUsername.trim();
    if (!cleanUser || !adminPassword) {
      setLocalError('Please enter both username and password.');
      return;
    }

    if (!adminConfigured) {
      if (cleanUser.length < 3) {
        setLocalError('Username must be at least 3 characters.');
        return;
      }
      if (adminPassword.length < 8) {
        setLocalError('Password must be at least 8 characters.');
        return;
      }
      if (adminPassword !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const ok = await adminSetup(cleanUser, adminPassword);
      setSubmitting(false);
      if (ok) {
        setAdminPassword('');
        setConfirmPassword('');
        onAdminAuthenticated();
      }
      return;
    }

    setSubmitting(true);
    const ok = await adminSignIn(cleanUser, adminPassword);
    setSubmitting(false);
    if (ok) {
      setAdminPassword('');
      onAdminAuthenticated();
    }
  };

  const isFirstRunSetup = !adminConfigured;
  const activeError =
    localError || (role === 'customer' ? authError : adminAuthError);

  return (
    <section className="max-w-md mx-auto px-4 md:px-6 py-12 md:py-20">
      <div className="text-center mb-7">
        <div className="w-12 h-12 mx-auto mb-5 bg-[#F3F1ED] border border-[#1F1D1B]/10 flex items-center justify-center text-[#7A232E]">
          {role === 'customer' ? (
            <User className="w-5 h-5" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <p className="text-xs text-[#6B655E] mb-2">Katha &amp; Loom Account</p>
        <h1 className="font-serif text-4xl font-semibold text-[#1F1D1B] mb-2.5">
          {role === 'customer'
            ? 'Customer Sign In'
            : isFirstRunSetup
              ? 'Claim Admin Account'
              : 'Admin Sign In'}
        </h1>
        <p className="text-sm text-[#6B655E] leading-relaxed">
          {role === 'customer'
            ? 'Sign in with your Google account to track orders, save drapes to your wishlist, and write reviews.'
            : isFirstRunSetup
              ? 'Create your admin username and password to secure the fulfillment console.'
              : 'Sign in with your administrator username and password to manage listings and dispatch orders.'}
        </p>
      </div>

      {/* Role Switcher */}
      <div
        role="tablist"
        aria-label="Choose sign in type"
        className="grid grid-cols-2 p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10 mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={role === 'customer'}
          onClick={() => handleRoleSwitch('customer')}
          className={`min-h-[42px] px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
            role === 'customer'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          Customer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === 'admin'}
          onClick={() => handleRoleSwitch('admin')}
          className={`min-h-[42px] px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
            role === 'admin'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          Admin
        </button>
      </div>

      {/* Customer Sign-In Panel (Google Account ONLY) */}
      {role === 'customer' && (
        <div className="bg-white border border-[#1F1D1B]/10 p-6 sm:p-8 space-y-5">
          {user ? (
            <div className="space-y-4 text-center">
              <div>
                <p className="text-xs text-[#6B655E] mb-1">Signed in with Google</p>
                <p className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                  {user.displayName || 'Welcome back'}
                </p>
                <p className="text-xs text-[#6B655E] mt-0.5">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={onCustomerAuthenticated}
                className="w-full min-h-[46px] px-6 py-3 text-sm font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] transition-colors cursor-pointer"
              >
                Open My Account
              </button>
              <button
                type="button"
                onClick={() => void logOut()}
                className="w-full min-h-[44px] px-6 py-2.5 text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <GoogleSignInButton
                label="Continue with Google"
                loading={submitting}
                onClick={() => void handleCustomerLogin()}
              />
              <p className="text-[11px] text-[#6B655E] text-center leading-relaxed">
                Customer accounts sign in securely with Google only—no password required.
              </p>
            </>
          )}

          {activeError && (
            <p role="alert" className="text-xs text-[#7A232E] text-center leading-relaxed">
              {activeError}
            </p>
          )}
        </div>
      )}

      {/* Admin Sign-In Panel (Username & Password ONLY) */}
      {role === 'admin' && (
        <div className="bg-white border border-[#1F1D1B]/10 p-6 sm:p-8">
          {!adminAuthReady ? (
            <p className="text-sm text-[#6B655E] text-center py-6">
              Checking administrator session…
            </p>
          ) : adminSession ? (
            <div className="space-y-4 text-center">
              <div>
                <p className="text-xs text-[#6B655E] mb-1">Admin session active</p>
                <p className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                  {adminSession.username}
                </p>
              </div>
              <button
                type="button"
                onClick={onAdminAuthenticated}
                className="w-full min-h-[46px] px-6 py-3 text-sm font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] transition-colors cursor-pointer"
              >
                Open Admin Console
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleAdminSubmit(e)} className="space-y-5">
              <div>
                <label
                  htmlFor="login-admin-username"
                  className="block text-xs font-medium text-[#1F1D1B] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="login-admin-username"
                  type="text"
                  required
                  autoComplete="username"
                  maxLength={40}
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  placeholder={isFirstRunSetup ? 'Choose an admin username' : 'Enter username'}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 text-[#1F1D1B] focus:outline-none focus:border-[#7A232E]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-admin-password"
                  className="block text-xs font-medium text-[#1F1D1B] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                    maxLength={128}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder={isFirstRunSetup ? 'Minimum 8 characters' : 'Enter password'}
                    className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 text-[#1F1D1B] focus:outline-none focus:border-[#7A232E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 top-0 bottom-0 w-11 flex items-center justify-center text-[#6B655E] hover:text-[#1F1D1B] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {isFirstRunSetup && (
                <div>
                  <label
                    htmlFor="login-admin-confirm"
                    className="block text-xs font-medium text-[#1F1D1B] mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="login-admin-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 text-[#1F1D1B] focus:outline-none focus:border-[#7A232E]"
                  />
                </div>
              )}

              {activeError && (
                <p role="alert" className="text-xs text-[#7A232E] leading-relaxed">
                  {activeError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-6 py-3 text-sm font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] transition-colors cursor-pointer"
              >
                {submitting
                  ? isFirstRunSetup
                    ? 'Saving Credentials…'
                    : 'Signing In…'
                  : isFirstRunSetup
                    ? 'Create Admin & Continue'
                    : 'Sign In to Admin'}
              </button>

              {isFirstRunSetup && (
                <p className="text-[11px] text-[#6B655E] text-center leading-relaxed">
                  Tip: You can also configure ADMIN_USERNAME and ADMIN_PASSWORD in Settings → Secrets.
                </p>
              )}
            </form>
          )}
        </div>
      )}
    </section>
  );
}
