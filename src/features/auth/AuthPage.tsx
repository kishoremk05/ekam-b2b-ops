import { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { ROLES_META } from '../../lib/permissions';
import type { AppRole } from '../../types/erp';

const SIGNUP_ROLES: AppRole[] = ['desk', 'prod', 'dispatch', 'sales', 'ca'];

export function AuthPage() {
  const { signIn, signUp, resetPassword } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<AppRole>('desk');
  const [citiesText, setCitiesText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await signIn(email.trim(), password);
        if (res.error) setError(res.error);
      } else if (mode === 'forgot') {
        const res = await resetPassword(email.trim());
        if (res.error) {
          setError(res.error);
        } else {
          setNotice(
            'If an account exists for that email, a password reset link has been sent.',
          );
          setMode('login');
        }
      } else {
        const allowedCities = !citiesText.trim()
          ? null
          : citiesText
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean);

        const res = await signUp({
          email: email.trim(),
          password,
          name: name.trim(),
          role,
          allowedCities,
        });
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailConfirm) {
          setNotice(
            'Account created! Please check your email inbox to confirm your address, then sign in.',
          );
          setMode('login');
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-10 text-[var(--ink)]">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-6 shadow-sm">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--pri-50)] text-[var(--pri)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--pri)]">
            Kunafa Bros ERP
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--ink)]">
            {mode === 'login'
              ? 'Sign in to your workspace'
              : mode === 'forgot'
                ? 'Reset your password'
                : 'Create staff account'}
          </h1>
          <p className="mt-1 text-xs text-[var(--mut)]">
            Role-based access &amp; city isolation enforced via Supabase Auth + Postgres RLS.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setNotice(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              mode === 'login' ? 'bg-[var(--pri)] text-white' : 'text-[var(--mut)]'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
              setNotice(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              mode === 'signup' ? 'bg-[var(--pri)] text-white' : 'text-[var(--mut)]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Sign Up
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-[var(--rose)]/40 bg-[var(--rose-50)] px-3.5 py-2.5 text-xs font-semibold text-[var(--rose)]">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-xl border border-[var(--pis)]/40 bg-[var(--pis-50)] px-3.5 py-2.5 text-xs font-semibold text-[var(--pis)]">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-[var(--ink2)]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Manmeet / Rohit"
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--ink2)]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@ekamfoods.in"
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[var(--ink2)]">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-[11px] font-semibold text-[var(--pri)] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative mt-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] py-2.5 pl-3.5 pr-10 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as AppRole)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                >
                  {SIGNUP_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLES_META[r].name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[var(--mut)]">{ROLES_META[role].desc}</p>
              </div>

              {role !== 'owner' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Allowed Cities (optional, comma-separated)
                  </label>
                  <input
                    type="text"
                    value={citiesText}
                    onChange={(e) => setCitiesText(e.target.value)}
                    placeholder="Leave blank for all cities, or e.g. Lucknow, Kanpur"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                  />
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--pri)] py-3 text-sm font-bold text-white transition hover:bg-[var(--pri-d)] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'forgot'
                  ? 'Send Reset Link'
                  : 'Create Account'}
          </button>
          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className="w-full text-center text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
            >
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
