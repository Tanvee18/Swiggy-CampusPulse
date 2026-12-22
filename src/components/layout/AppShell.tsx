'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Flame,
  PlusCircle,
  BarChart3,
  User,
  MapPin,
  Moon,
  Sun,
  ChevronDown,
  Sparkles,
  Loader2,
  AlertTriangle,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';

const PUBLIC_PATHS = ['/login', '/register'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    db,
    authChecked,
    isLoading,
    error,
    hydrate,
    logout,
    selectCampus,
    isDarkMode,
    toggleDarkMode,
    getCurrentCampus,
  } = useAppStore();
  const [campusMenuOpen, setCampusMenuOpen] = useState(false);

  const isPublicPath = PUBLIC_PATHS.includes(pathname);
  const currentCampus = getCurrentCampus();
  const user = db?.currentUser;
  const campuses = db?.campuses ?? [];

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDarkMode]);

  const navItems = React.useMemo(() => {
    const role = user?.role;
    if (role === 'campus_admin') {
      return [
        { href: '/', label: 'Pulse', icon: Flame },
        { href: '/admin', label: 'Admin', icon: ShieldCheck },
        { href: '/restaurant', label: 'Kitchens', icon: BarChart3 },
        { href: '/profile', label: 'Profile', icon: User },
      ];
    }
    if (role === 'restaurant_partner') {
      return [
        { href: '/restaurant', label: 'Partner', icon: BarChart3 },
        { href: '/', label: 'Pulse', icon: Flame },
        { href: '/profile', label: 'Profile', icon: User },
      ];
    }
    return [
      { href: '/', label: 'Pulse', icon: Flame },
      { href: '/create-window', label: 'Create', icon: PlusCircle },
      { href: '/restaurant', label: 'Partner', icon: BarChart3 },
      { href: '/profile', label: 'Profile', icon: User },
    ];
  }, [user?.role]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  // Public auth screens render cleanly without the authenticated bottom nav
  if (isPublicPath) {
    return (
      <div className="min-h-screen flex flex-col items-center bg-[var(--background)]">
        <header className="w-full border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
            <Link href="/login" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#FC8019] to-[#E0531F] text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FC8019]">
                  Swiggy
                </p>
                <p className="text-sm font-bold tracking-tight">CampusCrave</p>
              </div>
            </Link>

            <button
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--muted)]"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>
        <main className="w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
      </div>
    );
  }

  // Unauthenticated users on protected routes see a clean CampusCrave welcome / login gate
  if (authChecked && !db) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--background)] px-4 py-12">
        <div className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FC8019] to-[#E0531F] text-white shadow-md shadow-orange-500/25">
            <Sparkles className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
              Swiggy Food for Thought 2.0
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">CampusCrave</h1>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Transparent campus food demand intelligence and coordinated Smart Meal Windows for
              students, restaurants, and campus administrators.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-left text-[11px]">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-3">
              <p className="font-bold text-[#FC8019]">Demo Mode</p>
              <p className="mt-0.5 text-[var(--muted-foreground)]">
                Pre-seeded Amrita Chennai campus with students, hostels & orders.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-3">
              <p className="font-bold text-emerald-600 dark:text-emerald-400">Manual Mode</p>
              <p className="mt-0.5 text-[var(--muted-foreground)]">
                Create your own campus, hostels, restaurants & Meal Windows.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <Link
              href="/login"
              className="w-full rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/20"
            >
              Sign in to CampusCrave
            </Link>
            <Link
              href="/register"
              className="w-full rounded-2xl border border-[var(--border)] bg-[var(--muted)] py-3 text-sm font-bold transition hover:border-[#FC8019]/50"
            >
              Create Account (Demo or Manual)
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center bg-[var(--background)]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FC8019] to-[#E0531F] text-white shadow-sm shadow-orange-500/30">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FC8019]">
                  Swiggy
                </p>
                <p className="text-sm font-bold tracking-tight">CampusCrave</p>
              </div>
            </Link>

            <div className="relative min-w-0">
              <button
                onClick={() => setCampusMenuOpen((o) => !o)}
                disabled={!currentCampus || user?.mode === 'manual'}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)] px-3 py-1.5 text-left text-xs font-medium transition hover:border-[#FC8019]/50 disabled:opacity-80"
                title={
                  user?.mode === 'manual'
                    ? 'Manual Mode accounts are scoped to their own campus'
                    : 'Switch Demo Campus'
                }
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
                <span className="max-w-[115px] truncate sm:max-w-[165px]">
                  {currentCampus?.shortName ?? 'Campus'}
                </span>
                {user?.mode === 'demo' && <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />}
              </button>

              <AnimatePresence>
                {campusMenuOpen && user?.mode === 'demo' && campuses.length > 0 && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setCampusMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 top-11 z-50 w-72 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-xl"
                    >
                      <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                        Switch Demo Campus
                      </p>
                      {campuses.map((campus) => {
                        const active = campus.id === currentCampus?.id;
                        return (
                          <button
                            key={campus.id}
                            onClick={() => {
                              selectCampus(campus.id);
                              setCampusMenuOpen(false);
                            }}
                            className={cn(
                              'flex w-full flex-col rounded-xl px-3 py-2 text-left transition',
                              active
                                ? 'bg-[var(--swiggy-soft)] text-[#FC8019]'
                                : 'hover:bg-[var(--muted)]'
                            )}
                          >
                            <span className="text-sm font-semibold">{campus.name}</span>
                            <span className="text-[11px] text-[var(--muted-foreground)]">
                              {campus.location} · {campus.clusters.length} hostel clusters
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {user && (
              <span
                className={cn(
                  'hidden sm:inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase',
                  user.mode === 'demo'
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                )}
              >
                {user.mode}
              </span>
            )}
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--muted)] transition hover:border-[#FC8019]/50"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--muted)] transition hover:border-red-400 hover:text-red-500"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="w-full max-w-2xl flex-1 px-4 pb-28 pt-5">
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isLoading && !db ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-[var(--muted-foreground)]">
            <Loader2 className="h-6 w-6 animate-spin text-[#FC8019]" />
            <p>Loading CampusCrave...</p>
          </div>
        ) : (
          children
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-around px-2">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 rounded-2xl px-4 py-1.5 text-[11px] font-semibold transition',
                  isActive
                    ? 'text-[#FC8019]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 -z-10 rounded-2xl bg-[var(--swiggy-soft)]"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
