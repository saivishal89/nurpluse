import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Mail,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail
} from '../utils/auth';

interface LoginPageProps {
  onContinueAsGuest: () => void;
}

export function LoginPage({ onContinueAsGuest }: LoginPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('auth_error');
    if (authError) {
      setError(`Google Sign-In failed: ${authError}`);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(name, email, password);
      } else {
        await sendPasswordReset(email);
        setInfo('Password reset link sent. Check your inbox.');
        setMode('signin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mesh flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[390px] sm:max-w-md space-y-6 py-4">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-16 h-16 rounded-2xl neu-btn-primary flex items-center justify-center">
            <Flame className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
              NutriPulse <span className="text-blue-600">AI</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Precision AI nutrition, macros &amp; workout coach
            </p>
          </div>
        </div>

        {/* Soft Neumorphic Auth Card */}
        <div className="glass-card rounded-[28px] p-5 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {mode === 'signin'
                  ? 'Welcome Back'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Reset Password'}
              </h2>
              <p className="text-xs text-slate-500">
                {mode === 'signin'
                  ? 'Sync your daily plan'
                  : mode === 'signup'
                    ? 'Start your personalized plan'
                    : 'Enter email for recovery'}
              </p>
            </div>
            {mode !== 'reset' && (
              <div className="inline-flex p-1 rounded-full inset-surface text-xs font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`px-3 py-1 rounded-full transition-all ${
                    mode === 'signin' ? 'neu-btn-primary text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`px-3 py-1 rounded-full transition-all ${
                    mode === 'signup' ? 'neu-btn-primary text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {/* Underline-style inputs matching Stitch UI */}
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {mode === 'signup' && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Full Name</span>
                <div className="relative border-b-2 border-slate-300/80 focus-within:border-blue-500 transition-colors pb-1">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full pr-8 py-1.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <UserIcon className="w-4 h-4 text-slate-400 absolute right-1 top-2" />
                </div>
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Email</span>
              <div className="relative border-b-2 border-slate-300/80 focus-within:border-blue-500 transition-colors pb-1">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="username@mail.com"
                  className="w-full pr-8 py-1.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-1 top-2" />
              </div>
            </label>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Password</span>
                  <div className="relative border-b-2 border-slate-300/80 focus-within:border-blue-500 transition-colors pb-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pr-8 py-1.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="text-slate-400 hover:text-slate-600 absolute right-1 top-2"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                {mode === 'signin' && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                      }}
                      className="text-xs font-semibold text-blue-600 hover:underline underline-offset-2"
                    >
                      Forget Password?
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="pt-1 flex justify-center">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full neu-btn-primary text-sm font-semibold transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Sign Up'
                      : 'Send Reset Link'}
              </button>
            </div>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="w-full text-xs text-slate-500 hover:text-slate-800 py-1"
              >
                Back to Login
              </button>
            )}
          </form>

          {/* Divider */}
          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-slate-300/70" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              or
            </span>
            <div className="flex-grow border-t border-slate-300/70" />
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full py-3 px-4 rounded-full neu-btn-soft text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 21.4 7.4 24 12 24z"
              />
            </svg>
            Continue with Google
          </button>

          {/* Local Guest Mode */}
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="w-full py-1.5 rounded-full text-xs font-semibold text-blue-600 hover:underline transition-colors"
          >
            Continue in Local Guest Mode →
          </button>
        </div>

        <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <span>Your biometrics &amp; food logs stay private on your device.</span>
        </div>
      </div>
    </div>
  );
}
