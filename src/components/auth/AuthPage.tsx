import React, { FormEvent, useState } from 'react';
import { Eye, EyeOff, Leaf, LockKeyhole } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

type AuthMode = 'login' | 'signup';

const inputClassName = 'w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/15';

export const AuthPage: React.FC = () => {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signup');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'signup') {
        await signup(firstName, lastName, email, password);
      } else {
        await login(email, password);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#111312] px-4 py-5 text-stone-100 sm:px-8 sm:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-2.5rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#191b1a] shadow-2xl shadow-black/30 md:min-h-[calc(100vh-4rem)] md:grid-cols-[0.95fr_1.05fr]">
        <section className="relative min-h-[260px] overflow-hidden bg-[#28312d] p-6 sm:min-h-[340px] sm:p-9 md:min-h-full">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_22%_20%,rgba(226,177,116,0.42),transparent_35%),linear-gradient(155deg,#6e725e_0%,#3f5149_38%,#25302d_70%,#1a201f_100%)]" />
          <div className="absolute -right-10 top-12 h-36 w-36 rounded-full bg-amber-100/20 blur-3xl" />
          <div className="absolute left-[12%] top-[24%] h-24 w-24 rounded-full border border-amber-100/15 bg-amber-100/10 shadow-[0_0_80px_rgba(225,183,124,0.24)]" />
          <div
            className="absolute inset-x-0 bottom-0 h-[55%] bg-[#242b29]"
            style={{ clipPath: 'polygon(0 42%, 24% 18%, 42% 34%, 62% 0, 100% 34%, 100% 100%, 0 100%)' }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-br from-[#515748] via-[#343b35] to-[#202522]"
            style={{ clipPath: 'polygon(0 18%, 28% 42%, 58% 10%, 80% 34%, 100% 17%, 100% 100%, 0 100%)' }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/5" />

          <div className="relative z-10 flex h-full min-h-[215px] flex-col justify-between sm:min-h-[280px] md:min-h-[calc(100vh-8rem)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-xs font-black tracking-wide text-[#222623]">
                FT
              </span>
              <span className="text-sm font-semibold tracking-[0.16em] text-white">FINANCE TRACKER</span>
            </div>

            <div className="max-w-sm pb-2">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/15 px-3 py-1.5 text-[11px] font-medium text-stone-100/80 backdrop-blur">
                <Leaf className="h-3.5 w-3.5 text-emerald-200" />
                A little more clarity, every day
              </div>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
                Make room for what matters.
              </h1>
              <p className="mt-3 max-w-xs text-sm leading-6 text-stone-100/75">
                A gentler way to understand your money and plan what comes next.
              </p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-amber-200">
                <LockKeyhole className="h-4 w-4" />
              </div>
              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-[2.1rem]">
                {mode === 'signup' ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="mt-2 text-sm text-stone-400">
                {mode === 'signup' ? 'Start with a clean slate. Your finance data stays with your account.' : 'Sign in to pick up where you left off.'}
              </p>
              <p className="mt-4 text-sm text-stone-400">
                {mode === 'signup' ? 'Already have an account?' : 'New to Finance Tracker?'}{' '}
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup')}
                  className="font-medium text-amber-200 underline decoration-amber-200/40 underline-offset-4 transition hover:text-amber-100"
                >
                  {mode === 'signup' ? 'Log in' : 'Create an account'}
                </button>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-medium text-stone-300">
                    First name
                    <input
                      className={inputClassName}
                      autoComplete="given-name"
                      maxLength={80}
                      required
                      value={firstName}
                      onChange={event => setFirstName(event.target.value)}
                      placeholder="First name"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-medium text-stone-300">
                    Last name
                    <input
                      className={inputClassName}
                      autoComplete="family-name"
                      maxLength={80}
                      required
                      value={lastName}
                      onChange={event => setLastName(event.target.value)}
                      placeholder="Last name"
                    />
                  </label>
                </div>
              )}

              <label className="block space-y-1.5 text-xs font-medium text-stone-300">
                Email
                <input
                  className={inputClassName}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-stone-300">
                Password
                <span className="relative block">
                  <input
                    className={`${inputClassName} pr-12`}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    minLength={mode === 'signup' ? 10 : undefined}
                    maxLength={128}
                    required
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    placeholder={mode === 'signup' ? 'At least 10 characters' : 'Enter your password'}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(value => !value)}
                    className="absolute inset-y-0 right-0 flex items-center px-4 text-stone-400 transition hover:text-stone-100"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </label>

              {mode === 'signup' && (
                <p className="text-xs leading-5 text-stone-500">
                  Use 10–128 characters. Your password is stored as a secure one-way hash.
                </p>
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center rounded-xl bg-amber-200 px-4 py-3.5 text-sm font-semibold text-[#24241e] transition hover:bg-amber-100 disabled:cursor-wait disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Please wait…'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Log in'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-stone-500">
              Your financial records are saved privately to your account and available when you sign in.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};
