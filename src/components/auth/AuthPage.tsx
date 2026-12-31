import React, { FormEvent, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Eye,
  EyeOff,
  Landmark,
  LockKeyhole,
  WalletCards,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';

type AuthMode = 'login' | 'signup';
type FinancePreviewPeriod = 'week' | 'month';

const cashFlowPreview = {
  week: {
    balance: '₱48,250',
    change: '+6.8%',
    income: '₱12,840',
    spending: '₱7,220',
    bars: [
      { label: 'M', amount: '₱1,450', height: 38 },
      { label: 'T', amount: '₱2,160', height: 56 },
      { label: 'W', amount: '₱1,820', height: 46 },
      { label: 'T', amount: '₱2,740', height: 72 },
      { label: 'F', amount: '₱2,280', height: 60 },
      { label: 'S', amount: '₱3,360', height: 88 },
      { label: 'S', amount: '₱2,940', height: 78 },
    ],
  },
  month: {
    balance: '₱54,680',
    change: '+12.4%',
    income: '₱54,200',
    spending: '₱31,760',
    bars: [
      { label: '1', amount: '₱8,420', height: 44 },
      { label: '5', amount: '₱9,180', height: 54 },
      { label: '10', amount: '₱7,840', height: 42 },
      { label: '15', amount: '₱11,260', height: 70 },
      { label: '20', amount: '₱10,480', height: 64 },
      { label: '25', amount: '₱13,920', height: 90 },
      { label: '30', amount: '₱12,560', height: 82 },
    ],
  },
} as const;

const previewAccounts = [
  { name: 'Everyday bank', balance: '₱24,680', icon: Landmark },
  { name: 'Daily wallet', balance: '₱8,420', icon: WalletCards },
  { name: 'Credit card', balance: '₱32,000', icon: CreditCard },
];

const inputClassName = 'w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/15';

export const AuthPage: React.FC = () => {
  const { login, signup } = useAuth();
  const reduceMotion = useReducedMotion() ?? false;
  const [mode, setMode] = useState<AuthMode>('signup');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPeriod, setPreviewPeriod] = useState<FinancePreviewPeriod>('week');
  const [selectedBar, setSelectedBar] = useState(5);
  const [selectedAccount, setSelectedAccount] = useState(0);
  const [showPreviewBalance, setShowPreviewBalance] = useState(true);

  const currentCashFlow = cashFlowPreview[previewPeriod];
  const currentBar = currentCashFlow.bars[selectedBar];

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
        <section className="relative min-h-[650px] overflow-hidden bg-[#08120c] p-5 sm:min-h-[700px] sm:p-8 md:min-h-full">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_22%_18%,rgba(76,200,81,0.2),transparent_38%),radial-gradient(ellipse_at_82%_82%,rgba(24,116,51,0.28),transparent_42%),linear-gradient(145deg,#101c14_0%,#07100b_72%)]" />
          <motion.div
            aria-hidden="true"
            className="absolute -right-32 top-[22%] h-[32rem] w-[32rem] rounded-full border border-emerald-100/[0.07] bg-emerald-300/[0.025] shadow-[0_0_120px_rgba(76,200,81,0.1)]"
            animate={reduceMotion ? undefined : { scale: [1, 1.04, 1], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div className="relative z-10 mx-auto flex h-full min-h-[600px] max-w-lg flex-col justify-between gap-5 sm:min-h-[640px] md:min-h-[calc(100vh-8rem)]">
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/favicon.svg"
                  alt=""
                  className="h-9 w-9 rounded-lg border border-white/10 bg-[#080908]"
                />
                <span className="text-sm font-semibold tracking-wide text-white">Finance Tracker</span>
              </div>
              <span className="rounded-full border border-emerald-300/15 bg-emerald-300/[0.08] px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] text-emerald-200">
                SAMPLE
              </span>
            </header>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeOut' }}
              className="relative overflow-hidden rounded-[1.6rem] border border-emerald-200/15 bg-gradient-to-br from-emerald-800/45 via-[#102319] to-[#0a1510] p-5 shadow-xl shadow-black/25 sm:p-6"
            >
              <motion.div
                aria-hidden="true"
                className="absolute -right-12 -top-20 h-48 w-48 rounded-full bg-emerald-300/10 blur-3xl"
                animate={reduceMotion ? undefined : { y: [0, 12, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-100/60">
                      Total balance
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={showPreviewBalance ? currentCashFlow.balance : 'hidden'}
                          initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
                          transition={{ duration: reduceMotion ? 0 : 0.18 }}
                          className="text-3xl font-semibold tracking-tight text-white sm:text-4xl"
                        >
                          {showPreviewBalance ? currentCashFlow.balance : '₱••,•••'}
                        </motion.span>
                      </AnimatePresence>
                      <button
                        type="button"
                        aria-label={showPreviewBalance ? 'Hide sample balance' : 'Show sample balance'}
                        onClick={() => setShowPreviewBalance(value => !value)}
                        className="rounded-md p-1.5 text-emerald-100/65 transition hover:bg-white/10 hover:text-white"
                      >
                        {showPreviewBalance ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-full border border-emerald-200/10 bg-black/15 px-3 py-2 text-xs font-semibold text-emerald-100">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    {currentCashFlow.change}
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-emerald-100/55">
                  Across your sample bank, wallet, and credit accounts
                </p>
              </div>
            </motion.div>

            <div className="rounded-[1.6rem] border border-white/10 bg-[#09100c]/75 p-4 shadow-xl shadow-black/20 backdrop-blur-xl sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">Cash flow</h2>
                  <p className="mt-1 text-[11px] text-stone-500">Income and spending over time</p>
                </div>
                <div className="flex rounded-lg bg-black/25 p-1">
                  {(['week', 'month'] as const).map(period => (
                    <button
                      key={period}
                      type="button"
                      aria-pressed={previewPeriod === period}
                      onClick={() => {
                        setPreviewPeriod(period);
                        setSelectedBar(5);
                      }}
                      className={`rounded-md px-3 py-1.5 text-[10px] font-medium capitalize transition-colors ${
                        previewPeriod === period
                          ? 'bg-emerald-300 text-[#0b160e]'
                          : 'text-stone-500 hover:text-stone-200'
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex min-h-7 items-center justify-between border-b border-white/[0.06] pb-2">
                <span className="text-[10px] uppercase tracking-[0.12em] text-stone-500">Selected activity</span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={`${previewPeriod}-${selectedBar}`}
                    initial={reduceMotion ? false : { opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, x: -5 }}
                    transition={{ duration: reduceMotion ? 0 : 0.15 }}
                    aria-live="polite"
                    className="text-xs font-medium text-emerald-100"
                  >
                    {currentBar.label} · {currentBar.amount}
                  </motion.span>
                </AnimatePresence>
              </div>

              <div
                role="group"
                aria-label={`${previewPeriod} cash-flow chart. Select a bar to inspect the sample amount.`}
                className="relative mt-3 flex h-32 items-end gap-2 sm:h-40 sm:gap-3"
              >
                <div aria-hidden="true" className="absolute inset-x-0 bottom-5 top-0 flex flex-col justify-between">
                  <span className="border-t border-white/[0.06]" />
                  <span className="border-t border-white/[0.06]" />
                  <span className="border-t border-white/[0.06]" />
                </div>
                {currentCashFlow.bars.map((bar, index) => (
                  <button
                    key={`${previewPeriod}-${bar.label}-${index}`}
                    type="button"
                    aria-label={`${bar.label}: ${bar.amount}`}
                    aria-pressed={selectedBar === index}
                    onClick={() => setSelectedBar(index)}
                    className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2 rounded-t-md outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70"
                  >
                    <motion.span
                      initial={reduceMotion ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.65,
                        delay: reduceMotion ? 0 : index * 0.05,
                        ease: 'easeOut',
                      }}
                      style={{ height: `${bar.height}%`, originY: 1 }}
                      className={`w-full max-w-9 rounded-t-md transition-[filter] ${
                        selectedBar === index
                          ? 'bg-gradient-to-t from-emerald-600 to-lime-300 shadow-[0_0_16px_rgba(163,230,53,0.3)]'
                          : 'bg-gradient-to-t from-emerald-950 to-emerald-500 group-hover:brightness-125'
                      }`}
                    />
                    <span className={`text-[10px] ${selectedBar === index ? 'text-emerald-200' : 'text-stone-600'}`}>
                      {bar.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                <div className="flex items-center gap-2 text-xs text-stone-400">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-300/10 text-emerald-200">
                    <ArrowDownLeft className="h-4 w-4" />
                  </span>
                  Income
                </div>
                <p className="mt-3 text-lg font-semibold tabular-nums text-white">{currentCashFlow.income}</p>
                <p className="mt-1 text-[10px] text-stone-500">This {previewPeriod}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                <div className="flex items-center gap-2 text-xs text-stone-400">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-200/10 text-amber-100">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                  Spending
                </div>
                <p className="mt-3 text-lg font-semibold tabular-nums text-white">{currentCashFlow.spending}</p>
                <p className="mt-1 text-[10px] text-stone-500">This {previewPeriod}</p>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Bank accounts</h2>
                <span className="text-[10px] text-stone-500">Select an account</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {previewAccounts.map((account, index) => {
                  const AccountIcon = account.icon;
                  const isSelected = selectedAccount === index;
                  return (
                    <motion.button
                      key={account.name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedAccount(index)}
                      whileHover={reduceMotion ? undefined : { y: -3 }}
                      className={`min-w-0 rounded-xl border p-2.5 text-left transition-colors sm:p-3 ${
                        isSelected
                          ? 'border-emerald-300/30 bg-emerald-300/[0.09]'
                          : 'border-white/[0.07] bg-black/15 hover:border-white/15 hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/25 text-emerald-200">
                        <AccountIcon className="h-3.5 w-3.5" />
                      </span>
                      <span className="mt-2 block truncate text-[10px] font-medium text-stone-300 sm:text-[11px]">
                        {account.name}
                      </span>
                      <span className="mt-1 block truncate text-xs font-semibold tabular-nums text-white">
                        {account.balance}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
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
