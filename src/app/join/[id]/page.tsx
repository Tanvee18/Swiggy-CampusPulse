'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Wallet,
  MapPin,
  Clock,
  Share2,
  Check,
  Users,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { cuisineOptions, spiceLevelOptions, dietaryOptions } from '@/data/user';
import { getWindowStatus } from '@/lib/demand-engine';
import { formatPrice, formatTime, cn } from '@/lib/utils';
import type { Cuisine, DeliveryCostBreakdown, Dietary, SpiceLevel } from '@/types';

const BUDGET_PRESETS: { label: string; range: [number, number] }[] = [
  { label: 'Under ₹150', range: [50, 150] },
  { label: '₹150 – ₹250', range: [150, 250] },
  { label: '₹250 – ₹400', range: [250, 400] },
  { label: '₹400+', range: [400, 700] },
];

export default function JoinWindowPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { db, getWindowById, getWindowCost, joinWindow, isSyncing } = useAppStore();

  const windowData = getWindowById(params.id);
  const user = db?.currentUser;
  const alreadyJoined =
    Boolean(user && windowData?.participants.some((p) => p.userId === user.id));

  const [confirmed, setConfirmed] = useState(alreadyJoined);
  const [confirmCost, setConfirmCost] = useState<DeliveryCostBreakdown | null>(null);
  const [shared, setShared] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [budgetRange, setBudgetRange] = useState<[number, number]>(
    user?.preferences.budgetRange ?? [150, 250]
  );
  const [selectedCuisines, setSelectedCuisines] = useState<Cuisine[]>(
    windowData?.cuisines.slice(0, 2) ?? ['Biryani']
  );
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(
    user?.preferences.spiceLevel ?? 'Medium'
  );
  const [dietary, setDietary] = useState<Dietary[]>(
    user?.preferences.dietary ?? ['None']
  );

  if (!db || !user) return null;

  if (!windowData) {
    return (
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-8 text-center">
        <p className="text-lg font-bold">Meal Window not found</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#FC8019] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Pulse
        </Link>
      </div>
    );
  }

  const expired = getWindowStatus(windowData) === 'expired';
  const liveCost = confirmCost ?? getWindowCost(windowData);
  const savings = liveCost?.savingsPerStudent ?? 0;

  const toggleCuisine = (c: Cuisine) => {
    setSelectedCuisines((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const toggleDietary = (d: Dietary) => {
    if (d === 'None') {
      setDietary(['None']);
      return;
    }
    setDietary((prev) => {
      const cleaned = prev.filter((item) => item !== 'None');
      return cleaned.includes(d)
        ? cleaned.filter((item) => item !== d)
        : [...cleaned, d];
    });
  };

  const handleConfirm = async () => {
    setLocalError(null);
    const result = await joinWindow(windowData.id, {
      budgetRange,
      selectedCuisines,
      spiceLevel,
      dietary: dietary.length > 0 ? dietary : ['None'],
    });
    if (!result.ok) {
      setLocalError(result.error ?? 'Could not join this window.');
      return;
    }
    if (result.costBreakdown) setConfirmCost(result.costBreakdown);
    setConfirmed(true);
  };

  const handleShare = () => {
    const shareText = `Join "${windowData.title}" on Swiggy CampusPulse — Estimated Coordinated Delivery Cost ${formatPrice(
      liveCost?.coordinatedEstimatedFee ?? 0
    )} (Estimated Savings per Student: ${formatPrice(savings)}). Prototype estimate.`;
    navigator.clipboard?.writeText(shareText);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold transition hover:border-[#FC8019]/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <span className="text-xs font-semibold text-[var(--muted-foreground)]">
          {confirmed || alreadyJoined ? 'Window Confirmed' : 'Preferences & Join'}
        </span>
      </div>

      {localError && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {localError}
        </div>
      )}

      <AnimatePresence mode="wait">
        {confirmed || alreadyJoined ? (
          <motion.div
            key="confirmed"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-6 text-white shadow-lg">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />

              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                  <CheckCircle2 className="h-10 w-10 text-white" />
                </div>

                <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
                  You&apos;re in the Window!
                </h1>
                <p className="mt-1 text-sm text-emerald-100">
                  {windowData.title} · {formatTime(windowData.startTime)} –{' '}
                  {formatTime(windowData.endTime)}
                </p>

                {liveCost && (
                  <div className="mt-5 w-full space-y-3 rounded-2xl bg-white p-4 text-[#141414] shadow-md">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Estimated Individual Delivery Cost
                        </p>
                        <p className="mt-1 text-lg font-bold text-zinc-400 line-through">
                          {formatPrice(liveCost.individualEstimatedFee)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-left">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Estimated Coordinated Delivery Cost
                        </p>
                        <p className="mt-1 text-lg font-extrabold text-emerald-700">
                          {formatPrice(liveCost.coordinatedEstimatedFee)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-emerald-600/10 py-3 px-4 text-center">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        Estimated Savings per Student
                      </p>
                      <p className="text-2xl font-black tracking-tight text-emerald-600">
                        {formatPrice(liveCost.savingsPerStudent)}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                        Estimated Total Batch Savings: {formatPrice(liveCost.totalEstimatedSavings)} ·{' '}
                        {liveCost.riderTripsSaved} rider trip
                        {liveCost.riderTripsSaved === 1 ? '' : 's'} reduced
                      </p>
                    </div>

                    <p className="text-[10px] text-zinc-500">
                      Prototype estimate based on {liveCost.formulaSummary}. Not an actual Swiggy
                      delivery quotation.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3 shadow-sm">
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="h-4 w-4 text-[#FC8019] shrink-0" />
                <div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Hostel Drop Cluster</p>
                  <p className="font-semibold">{user.preferences.hostelLocation}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Clock className="h-4 w-4 text-[#FC8019] shrink-0" />
                <div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Window Closes</p>
                  <p className="font-semibold">{formatTime(windowData.endTime)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Users className="h-4 w-4 text-[#FC8019] shrink-0" />
                <div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Persisted Group Size</p>
                  <p className="font-semibold">
                    {windowData.participants.length} students participating
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Wallet className="h-4 w-4 text-[#FC8019] shrink-0" />
                <div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Saved Preferences</p>
                  <p className="font-semibold">
                    ₹{budgetRange[0]}–₹{budgetRange[1]} · {spiceLevel} spice · {dietary.join(', ')}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleShare}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] py-3.5 text-sm font-bold transition hover:border-[#FC8019]/50"
              >
                {shared ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Share2 className="h-4 w-4 text-[#FC8019]" />
                )}
                {shared ? 'Copied!' : 'Invite Friends'}
              </button>
              <Link
                href="/"
                className="flex items-center justify-center rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/20"
              >
                Back to Pulse
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-5"
          >
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FC8019]">
                    Joining Smart Meal Window
                  </p>
                  <h1 className="text-xl font-bold tracking-tight">{windowData.title}</h1>
                </div>
                {liveCost && liveCost.savingsPerStudent > 0 && (
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Estimated Savings {formatPrice(liveCost.savingsPerStudent)}
                  </span>
                )}
              </div>
            </div>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
              <h2 className="text-sm font-bold">1. Budget per meal</h2>
              <div className="grid grid-cols-2 gap-2">
                {BUDGET_PRESETS.map((preset) => {
                  const active =
                    budgetRange[0] === preset.range[0] && budgetRange[1] === preset.range[1];
                  return (
                    <button
                      key={preset.label}
                      onClick={() => setBudgetRange(preset.range)}
                      className={cn(
                        'rounded-xl border px-3 py-2.5 text-xs font-semibold transition',
                        active
                          ? 'border-[#FC8019] bg-[var(--swiggy-soft)] text-[#FC8019]'
                          : 'border-[var(--border)] hover:border-[#FC8019]/40'
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
              <h2 className="text-sm font-bold">2. Craving cuisines</h2>
              <div className="flex flex-wrap gap-2">
                {cuisineOptions.slice(0, 10).map((cuisine) => {
                  const active = selectedCuisines.includes(cuisine);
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

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
              <h2 className="text-sm font-bold">3. Spice level</h2>
              <div className="grid grid-cols-4 gap-2">
                {spiceLevelOptions.map((level) => {
                  const active = spiceLevel === level;
                  return (
                    <button
                      key={level}
                      onClick={() => setSpiceLevel(level)}
                      className={cn(
                        'rounded-xl border py-2 text-xs font-semibold transition',
                        active
                          ? 'border-[#FC8019] bg-[var(--swiggy-soft)] text-[#FC8019]'
                          : 'border-[var(--border)] hover:border-[#FC8019]/40'
                      )}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
              <h2 className="text-sm font-bold">4. Dietary preferences</h2>
              <div className="flex flex-wrap gap-2">
                {dietaryOptions.map((d) => {
                  const active = dietary.includes(d);
                  return (
                    <button
                      key={d}
                      onClick={() => toggleDietary(d)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[var(--border)] hover:border-emerald-500/50'
                      )}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </section>

            <button
              disabled={isSyncing || expired}
              onClick={handleConfirm}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] py-4 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:opacity-95 disabled:opacity-60"
            >
              {isSyncing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {expired
                ? 'Window Closed'
                : `Confirm & Join (Est. ${formatPrice(
                    liveCost?.coordinatedEstimatedFee ?? 0
                  )} fee)`}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
