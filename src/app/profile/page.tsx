'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Wallet,
  Bell,
  Check,
  Sparkles,
  Utensils,
  Moon,
  Sun,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { cuisineOptions } from '@/data/user';
import { formatPrice, cn } from '@/lib/utils';
import type { Cuisine } from '@/types';

export default function ProfilePage() {
  const {
    db,
    getCurrentCampus,
    selectHostelCluster,
    updatePreferences,
    getJoinedWindows,
    getWindowCost,
    getTotalDeliverySavings,
    resetDemoData,
    isDarkMode,
    toggleDarkMode,
  } = useAppStore();

  const [savedToast, setSavedToast] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetStatus, setResetStatus] = useState<'idle' | 'resetting' | 'success' | 'error'>('idle');
  const [resetMessage, setResetMessage] = useState('');

  const campus = getCurrentCampus();
  const user = db?.currentUser;
  if (!db || !campus || !user) return null;

  const joinedWindows = getJoinedWindows();
  const totalSavings = getTotalDeliverySavings();
  const prefs = user.preferences;

  const flashSaved = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1600);
  };

  const toggleCuisine = async (c: Cuisine) => {
    const next = prefs.preferredCuisines.includes(c)
      ? prefs.preferredCuisines.filter((item) => item !== c)
      : [...prefs.preferredCuisines, c];
    await updatePreferences({ preferredCuisines: next });
    flashSaved();
  };

  return (
    <div className="space-y-5">
      <section className="flex items-center gap-4 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[var(--muted)] ring-2 ring-[#FC8019]/40">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-lg font-bold text-[#FC8019]">
              {user.name[0]}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{user.name}</h1>
          <p className="truncate text-xs text-[var(--muted-foreground)]">{user.email}</p>
          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--swiggy-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[#FC8019]">
            <Sparkles className="h-3 w-3" />
            {campus.shortName} Student (Demo Profile)
          </p>
        </div>
        {savedToast && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <Check className="h-3 w-3" />
            Saved
          </span>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Wallet className="h-4 w-4" />
            <span>Estimated Savings</span>
          </div>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {formatPrice(totalSavings)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
            <Utensils className="h-4 w-4 text-[#FC8019]" />
            <span>Joined Windows</span>
          </div>
          <p className="mt-1 text-2xl font-extrabold">{joinedWindows.length}</p>
        </div>
      </div>

      {/* Hostel Cluster Selector */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <label className="flex items-center gap-2 text-sm font-bold">
          <MapPin className="h-4 w-4 text-[#FC8019]" />
          Hostel / Delivery Cluster ({campus.shortName})
        </label>
        <select
          value={prefs.hostelClusterId}
          onChange={async (e) => {
            await selectHostelCluster(e.target.value);
            flashSaved();
          }}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm font-medium outline-none focus:border-[#FC8019]"
        >
          {campus.clusters.map((cl) => (
            <option key={cl.id} value={cl.id}>
              {cl.name} · {cl.zone} ({cl.distanceFromGateKm} km)
            </option>
          ))}
        </select>
      </section>

      {/* Budget Range */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Saved Meal Budget</span>
          <span className="rounded-full bg-[var(--swiggy-soft)] px-2.5 py-0.5 text-xs font-bold text-[#FC8019]">
            ₹{prefs.budgetRange[0]} – ₹{prefs.budgetRange[1]}
          </span>
        </div>
        <div className="space-y-2">
          <input
            type="range"
            min={100}
            max={600}
            step={25}
            value={prefs.budgetRange[1]}
            onChange={async (e) => {
              const max = Number(e.target.value);
              await updatePreferences({ budgetRange: [Math.min(100, max - 50), max] });
              flashSaved();
            }}
            className="w-full accent-[#FC8019]"
          />
          <div className="flex justify-between text-[11px] text-[var(--muted-foreground)]">
            <span>₹100 (Budget)</span>
            <span>₹350 (Regular)</span>
            <span>₹600 (Treat)</span>
          </div>
        </div>
      </section>

      {/* Preferred Cuisines */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <h2 className="text-sm font-bold">Preferred Cuisines</h2>
        <div className="flex flex-wrap gap-2">
          {cuisineOptions.slice(0, 12).map((cuisine) => {
            const active = prefs.preferredCuisines.includes(cuisine);
            return (
              <button
                key={cuisine}
                onClick={() => toggleCuisine(cuisine)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-[#FC8019] bg-[#FC8019] text-white'
                    : 'border-[var(--border)] hover:border-[#FC8019]/50'
                )}
              >
                {cuisine}
              </button>
            );
          })}
        </div>
      </section>

      {/* Toggles */}
      <section className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--card)]">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-[#FC8019]" />
            <div>
              <p className="text-sm font-semibold">Demand Pulse Alerts</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Notify when cluster batch thresholds are met
              </p>
            </div>
          </div>
          <button
            onClick={async () => {
              await updatePreferences({ notificationsEnabled: !prefs.notificationsEnabled });
              flashSaved();
            }}
            className={cn(
              'relative h-6 w-11 rounded-full transition',
              prefs.notificationsEnabled ? 'bg-[#FC8019]' : 'bg-[var(--muted)]'
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                prefs.notificationsEnabled ? 'translate-x-5' : 'translate-x-0.5'
              )}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2.5">
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-[#FC8019]" />
            )}
            <div>
              <p className="text-sm font-semibold">Dark Mode</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Persisted to backend profile
              </p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className={cn(
              'relative h-6 w-11 rounded-full transition',
              isDarkMode ? 'bg-[#FC8019]' : 'bg-[var(--muted)]'
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                isDarkMode ? 'translate-x-5' : 'translate-x-0.5'
              )}
            />
          </button>
        </div>
      </section>

      {joinedWindows.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold">Your Joined Windows</h2>
          {joinedWindows.map((w) => {
            const cost = getWindowCost(w);
            return (
              <Link
                key={w.id}
                href={`/meal-window/${w.id}`}
                className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3.5 transition hover:border-[#FC8019]/50"
              >
                <div>
                  <p className="text-sm font-bold">{w.title}</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {w.participants.length} joined · est.{' '}
                    {formatPrice(cost?.coordinatedEstimatedFee ?? 0)} delivery
                  </p>
                </div>
                {cost && cost.savingsPerStudent > 0 && (
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Est. Savings {formatPrice(cost.savingsPerStudent)}
                  </span>
                )}
              </Link>
            );
          })}
        </section>
      )}

      {/* Prominent Demo Controls & Confirmed Reset (Demo Admins Only) */}
      {user.role === 'campus_admin' && user.mode === 'demo' && (
        <section className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <h2 className="text-sm font-bold">Reset Demo Database to Seeded State</h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Reset all demonstration data to its original seeded state before starting a new demo.
                Authorized Demo Administrators only — Manual Mode data is never modified.
              </p>
            </div>
          </div>

          {resetStatus === 'success' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {resetMessage}
            </div>
          )}
          {resetStatus === 'error' && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
              {resetMessage}
            </div>
          )}

          {confirmingReset ? (
            <div className="space-y-2 rounded-xl border border-red-500/30 bg-[var(--card)] p-3">
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                Confirm reset? All Demo Mode joined windows, custom slots, and prep commitments will
                revert to the seeded baseline. Manual Mode records remain intact.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={resetStatus === 'resetting'}
                  onClick={async () => {
                    setResetStatus('resetting');
                    setResetMessage('');
                    try {
                      await resetDemoData();
                      setResetStatus('success');
                      setResetMessage('Demo Mode database successfully reset to seeded state.');
                      setConfirmingReset(false);
                      flashSaved();
                    } catch {
                      setResetStatus('error');
                      setResetMessage('Failed to reset demonstration database. Please try again.');
                    }
                  }}
                  className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {resetStatus === 'resetting' ? 'Resetting...' : 'Confirm Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--muted)] py-2 text-xs font-bold transition hover:border-[var(--foreground)]/40"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setResetStatus('idle');
                setConfirmingReset(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-[var(--card)] py-2.5 text-xs font-bold text-amber-700 dark:text-amber-300 transition hover:border-red-400 hover:text-red-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Database to Seeded State
            </button>
          )}
        </section>
      )}
    </div>
  );
}
