'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2, AlertTriangle, LogIn, ShieldCheck, Store, GraduationCap } from 'lucide-react';
import { useAppStore } from '@/store';

const DEMO_ACCOUNTS = [
  {
    label: 'Student',
    email: 'student@amrita.demo',
    roleDesc: 'Amrita Chennai · Demo Mode',
    icon: GraduationCap,
  },
  {
    label: 'Restaurant Partner',
    email: 'partner@amrita.demo',
    roleDesc: 'Owns Biryani Bliss · Demo Mode',
    icon: Store,
  },
  {
    label: 'Campus Admin',
    email: 'admin@amrita.demo',
    roleDesc: 'Amrita Admin & Demo Reset',
    icon: ShieldCheck,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, isSyncing } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await login(email.trim(), password);
    if (!res.ok || !res.user) {
      setError(res.error ?? 'Invalid email or password.');
      return;
    }
    if (res.user.role === 'campus_admin') router.push('/admin');
    else if (res.user.role === 'restaurant_partner') router.push('/restaurant');
    else router.push('/');
  };

  return (
    <div className="mx-auto max-w-md space-y-5">
      <div className="text-center space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--swiggy-soft)] px-3 py-1 text-[11px] font-bold text-[#FC8019]">
          <Sparkles className="h-3.5 w-3.5" />
          Swiggy CampusCrave
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">Sign in</h1>
        <p className="text-xs text-[var(--muted-foreground)]">
          Server-verified session authentication with role & campus isolation.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm"
      >
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div>
          <label className="text-xs font-semibold">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@campus.edu"
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>

        <button
          type="submit"
          disabled={isSyncing}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/20 disabled:opacity-60"
        >
          {isSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign in
        </button>

        <p className="text-center text-xs text-[var(--muted-foreground)]">
          New to CampusCrave?{' '}
          <Link href="/register" className="font-bold text-[#FC8019] hover:underline">
            Create an account
          </Link>
        </p>
      </form>

      {/* Evaluator Demo Accounts */}
      <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold">Seeded Demo Accounts</p>
          <span className="rounded-full bg-[var(--card)] px-2 py-0.5 font-mono text-[10px] font-semibold">
            Password: CampusDemo@123
          </span>
        </div>
        <div className="space-y-2">
          {DEMO_ACCOUNTS.map(({ label, email: demoEmail, roleDesc, icon: Icon }) => (
            <button
              key={demoEmail}
              type="button"
              onClick={() => {
                setEmail(demoEmail);
                setPassword('CampusDemo@123');
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-left text-xs transition hover:border-[#FC8019]/60"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-[#FC8019]" />
                <div>
                  <p className="font-bold">{label}</p>
                  <p className="text-[10px] text-[var(--muted-foreground)]">{roleDesc}</p>
                </div>
              </div>
              <span className="font-mono text-[10px] text-[var(--muted-foreground)]">
                {demoEmail}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
