'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  Users,
  Star,
  CheckCircle2,
  Flame,
  Copy,
  Check,
  Store,
  Plus,
  Truck,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { getWindowProgressPercent, getWindowStatus } from '@/lib/demand-engine';
import { getCuisineColor } from '@/data/demand';
import { formatPrice, formatTime, cn } from '@/lib/utils';
import { CampusPulseInsightCard } from '@/components/meal-window/CampusPulseInsightCard';
import { FriendsJoinedStrip } from '@/components/meal-window/FriendsJoinedStrip';
import { WindowStatusBadges } from '@/components/meal-window/WindowStatusBadge';

export default function MealWindowDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    db,
    demand,
    getWindowById,
    getWindowCost,
    getWindowRecommendation,
    leaveWindow,
    isSyncing,
  } = useAppStore();

  const [copied, setCopied] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Scheduled');
  const [windowStatus, setWindowStatus] = useState<'upcoming' | 'live' | 'expired'>('upcoming');

  const windowData = getWindowById(params.id);

  useEffect(() => {
    if (!windowData) return;
    const status = getWindowStatus(windowData);
    setWindowStatus(status);
    const now = Date.now();
    if (status === 'expired') {
      setStatusLabel('Closed');
    } else if (status === 'live') {
      const minsLeft = Math.max(1, Math.round((new Date(windowData.endTime).getTime() - now) / 60000));
      setStatusLabel(`Live · ${minsLeft}m left`);
    } else {
      const minsUntil = Math.max(1, Math.round((new Date(windowData.startTime).getTime() - now) / 60000));
      setStatusLabel(
        minsUntil >= 60
          ? `Starts in ${Math.floor(minsUntil / 60)}h ${minsUntil % 60}m`
          : `Starts in ${minsUntil}m`
      );
    }
  }, [windowData]);

  if (!db) return null;

  if (!windowData) {
    return (
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-8 text-center">
        <p className="text-lg font-bold">Meal Window not found</p>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          This ID does not match any active or scheduled window.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#FC8019] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Pulse
        </Link>
      </div>
    );
  }

  const restaurants = db.restaurants.filter((r) => windowData.participatingRestaurants.includes(r.id));
  const popularItems = db.menuItems.filter((item) => windowData.popularItems.includes(item.id));
  const isJoined = windowData.participants.some((p) => p.userId === db.currentUser.id);
  const isFull = windowData.participants.length >= windowData.maxParticipants;
  const progress = getWindowProgressPercent(windowData);
  const thresholdMet = windowData.participants.length >= windowData.minParticipants;
  const cost = getWindowCost(windowData);
  const recommendation = getWindowRecommendation(windowData);
  const primaryCuisineDemand = demand?.topCuisines.find((c) =>
    windowData.cuisines.includes(c.cuisine)
  );

  const handleCopyInvite = () => {
    if (!windowData.inviteCode) return;
    navigator.clipboard?.writeText(windowData.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5 pb-20">
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold transition hover:border-[#FC8019]/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <Link
          href="/create-window"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#FC8019] hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          Start similar window
        </Link>
      </div>

      {/* Hero Summary */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {windowStatus === 'live' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-600 dark:text-red-400">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                {statusLabel}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--muted)] px-3 py-1 text-xs font-semibold">
                <Clock className="h-3.5 w-3.5 text-[#FC8019]" />
                {statusLabel}
              </span>
            )}
            {isJoined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                You&apos;re in
              </span>
            )}
          </div>

          {cost && cost.savingsPerStudent > 0 && (
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              Estimated Savings {formatPrice(cost.savingsPerStudent)} ({cost.savingsPercent}%)
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight">{windowData.title}</h1>
        <WindowStatusBadges window={windowData} cost={cost} max={3} className="mt-2" />
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
          {windowData.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
          <span className="font-semibold text-[var(--foreground)]">
            {formatTime(windowData.startTime)} – {formatTime(windowData.endTime)}
          </span>
          <span>•</span>
          {windowData.cuisines.map((c) => (
            <span
              key={c}
              className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-medium', getCuisineColor(c))}
            >
              {c}
            </span>
          ))}
        </div>

        {windowData.isPrivate && windowData.inviteCode && (
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-purple-500/30 bg-purple-500/10 px-4 py-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                Private Invite Code
              </p>
              <p className="font-mono text-sm font-bold">{windowData.inviteCode}</p>
            </div>
            <button
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}

        {/* Group Threshold Progress & Delivery Cost Model */}
        <div className="mt-5 rounded-2xl bg-[var(--muted)] p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#FC8019]" />
              <span className="text-sm font-bold">
                {windowData.participants.length} joined
              </span>
            </div>
            <span
              className={cn(
                'text-xs font-bold',
                thresholdMet
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              )}
            >
              {thresholdMet
                ? 'Batch Threshold Met'
                : `${windowData.minParticipants - windowData.participants.length} more needed`}
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--card)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className={cn(
                'h-full rounded-full',
                thresholdMet
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-[#FC8019] to-amber-400'
              )}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
            <span>Min threshold: {windowData.minParticipants}</span>
            <span>Capacity: {windowData.maxParticipants} students</span>
          </div>

          {cost && (
            <div className="mt-3.5 space-y-2 border-t border-[var(--border)] pt-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-[var(--muted-foreground)]">
                    Estimated Individual Delivery Cost
                  </p>
                  <p className="text-sm font-semibold line-through text-[var(--muted-foreground)]">
                    {formatPrice(cost.individualEstimatedFee)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--muted-foreground)]">
                    Estimated Coordinated Delivery Cost
                  </p>
                  <p className="text-base font-extrabold text-[#FC8019]">
                    {formatPrice(cost.coordinatedEstimatedFee)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--muted-foreground)]">
                    Estimated Total Batch Savings
                  </p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {formatPrice(cost.totalEstimatedSavings)}
                  </p>
                </div>
              </div>
              <p className="flex items-center justify-center gap-1.5 text-[10px] text-[var(--muted-foreground)]">
                <Truck className="h-3 w-3 text-[#FC8019]" />
                {cost.formulaSummary} · Saves {cost.riderTripsSaved} rider trip
                {cost.riderTripsSaved === 1 ? '' : 's'} (prototype estimate)
              </p>
            </div>
          )}
        </div>
      </motion.section>

      {/* Explainable Demand Insight Card */}
      <CampusPulseInsightCard
        window={windowData}
        recommendation={recommendation}
        primaryCuisineDemand={primaryCuisineDemand}
      />

      {/* Real Persisted Participants */}
      <FriendsJoinedStrip participants={windowData.participants} />

      {/* Participating Restaurants */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-[#FC8019]" />
          <h2 className="text-base font-bold tracking-tight">
            Participating Restaurants ({restaurants.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {restaurants.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 shadow-sm"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--muted)]">
                <img src={r.image} alt={r.name} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{r.name}</p>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                    <Star className="h-3 w-3 fill-current" />
                    {r.rating}
                  </span>
                  <span>·</span>
                  <span>{r.avgPrepMinutes}m prep</span>
                  <span>·</span>
                  <span>{r.distanceToCampusKm[windowData.campusId]?.toFixed(1) ?? '2.5'} km</span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[var(--muted-foreground)]">
                  {r.cuisines.slice(0, 2).join(', ')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Items */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-[#FC8019]" />
          <h2 className="text-base font-bold tracking-tight">Popular Items in this Window</h2>
        </div>

        <div className="space-y-2.5">
          {popularItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-sm"
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--muted)]">
                <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border',
                      item.isVeg ? 'border-emerald-600' : 'border-red-600'
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                      )}
                    />
                  </span>
                  <p className="truncate text-sm font-bold">{item.name}</p>
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted-foreground)]">
                  {item.description}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm font-bold">{formatPrice(item.price)}</span>
                  <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                    {item.spiceLevel}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sticky Action Bar */}
      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-[var(--border)] bg-[var(--card)]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[var(--muted-foreground)]">Est. coordinated fee</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-[#FC8019]">
                {formatPrice(cost?.coordinatedEstimatedFee ?? 0)}
              </span>
              {cost && cost.individualEstimatedFee > cost.coordinatedEstimatedFee && (
                <span className="text-xs text-[var(--muted-foreground)] line-through">
                  {formatPrice(cost.individualEstimatedFee)}
                </span>
              )}
            </div>
          </div>

          {windowStatus === 'expired' ? (
            <span className="rounded-2xl bg-[var(--muted)] px-5 py-3 text-sm font-bold text-[var(--muted-foreground)]">
              Window Closed
            </span>
          ) : isJoined ? (
            <div className="flex items-center gap-2">
              <button
                disabled={isSyncing}
                onClick={() => leaveWindow(windowData.id)}
                className="rounded-2xl border border-[var(--border)] bg-[var(--muted)] px-4 py-3 text-xs font-semibold transition hover:border-red-400 hover:text-red-500 disabled:opacity-60"
              >
                Leave Slot
              </button>
              <Link
                href={`/join/${windowData.id}`}
                className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
              >
                View Pass
              </Link>
            </div>
          ) : isFull ? (
            <span className="rounded-2xl bg-[var(--muted)] px-5 py-3 text-sm font-bold text-[var(--muted-foreground)]">
              Window Full
            </span>
          ) : (
            <Link
              href={`/join/${windowData.id}`}
              className="flex-1 max-w-[240px] rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] px-6 py-3 text-center text-sm font-bold text-white shadow-md shadow-orange-500/25 transition hover:opacity-95"
            >
              Join this Window
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
