'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Users, ArrowRight, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import type { DeliveryCostBreakdown, SmartMealWindow, WindowRecommendation } from '@/types';
import { getWindowProgressPercent, getWindowStatus } from '@/lib/demand-engine';
import { formatPrice, formatTime, cn } from '@/lib/utils';
import { getCuisineColor } from '@/data/demand';
import { WindowStatusBadges } from '@/components/meal-window/WindowStatusBadge';

interface MealWindowCardProps {
  window: SmartMealWindow;
  cost: DeliveryCostBreakdown | null;
  recommendation?: WindowRecommendation | null;
  isJoined?: boolean;
  index?: number;
}

export function MealWindowCard({
  window: w,
  cost,
  recommendation,
  isJoined = false,
  index = 0,
}: MealWindowCardProps) {
  const count = w.participants.length;
  const progress = getWindowProgressPercent(w);
  const thresholdMet = count >= w.minParticipants;
  const [statusInfo, setStatusInfo] = useState<{
    status: 'upcoming' | 'live' | 'expired';
    label: string;
  }>({ status: 'upcoming', label: 'Scheduled' });

  useEffect(() => {
    const status = getWindowStatus(w);
    const now = Date.now();
    let label = 'Scheduled';
    if (status === 'expired') {
      label = 'Closed';
    } else if (status === 'live') {
      const minsLeft = Math.max(1, Math.round((new Date(w.endTime).getTime() - now) / 60000));
      label = `Live · ${minsLeft}m left`;
    } else {
      const minsUntil = Math.max(1, Math.round((new Date(w.startTime).getTime() - now) / 60000));
      label =
        minsUntil >= 60
          ? `Starts in ${Math.floor(minsUntil / 60)}h ${minsUntil % 60}m`
          : `Starts in ${minsUntil}m`;
    }
    setStatusInfo({ status, label });
  }, [w]);

  const coordinatedFee = cost?.coordinatedEstimatedFee ?? 0;
  const individualFee = cost?.individualEstimatedFee ?? 0;
  const savings = cost?.savingsPerStudent ?? 0;
  const savingsPct = cost?.savingsPercent ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
    >
      <Link
        href={`/meal-window/${w.id}`}
        className={cn(
          'group block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#FC8019]/50 hover:shadow-md',
          statusInfo.status === 'expired' && 'opacity-70'
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {statusInfo.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                {statusInfo.label}
              </span>
            ) : statusInfo.status === 'expired' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-500/15 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500">
                {statusInfo.label}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                <Clock className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}

            {w.isPrivate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 px-2 py-0.5 text-[11px] font-semibold text-purple-600 dark:text-purple-300">
                <Lock className="h-3 w-3" />
                Private
              </span>
            )}

            {isJoined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                Joined
              </span>
            )}
          </div>

          {savings > 0 && (
            <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              Est. Savings {savingsPct}%
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <h3 className="text-base font-bold tracking-tight group-hover:text-[#FC8019] transition-colors">
            {w.title}
          </h3>
          <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
            {formatTime(w.startTime)} – {formatTime(w.endTime)}
          </span>
        </div>

        <WindowStatusBadges window={w} cost={cost} max={2} className="mt-2" />

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
          {w.description}
        </p>

        {/* Explainable recommendation snippet */}
        {recommendation && recommendation.reasons.length > 0 && (
          <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-[var(--swiggy-soft)] px-2.5 py-1.5 text-[11px] text-[#C85600] dark:text-orange-200">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
            <span className="line-clamp-1">{recommendation.reasons[0]}</span>
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {w.cuisines.slice(0, 3).map((cuisine) => (
            <span
              key={cuisine}
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                getCuisineColor(cuisine)
              )}
            >
              {cuisine}
            </span>
          ))}
        </div>

        {/* Dynamic Participation Progress */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-medium">
              <Users className="h-3.5 w-3.5 text-[#FC8019]" />
              {count} joined
              <span className="text-[var(--muted-foreground)]">(min {w.minParticipants})</span>
            </span>
            <span
              className={cn(
                'font-semibold',
                thresholdMet
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              )}
            >
              {thresholdMet
                ? 'Batch Threshold Met'
                : `${w.minParticipants - count} more needed`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--muted)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className={cn(
                'h-full rounded-full',
                thresholdMet
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-[#FC8019] to-amber-400'
              )}
            />
          </div>
        </div>

        {/* Computed Fee Breakdown */}
        <div className="mt-3.5 flex items-center justify-between border-t border-[var(--border)] pt-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-[11px] text-[var(--muted-foreground)]">Est. Coordinated</span>
            <span className="text-base font-bold text-[#FC8019]">
              {formatPrice(coordinatedFee)}
            </span>
            {individualFee > coordinatedFee && (
              <span className="text-xs text-[var(--muted-foreground)] line-through">
                {formatPrice(individualFee)}
              </span>
            )}
            {savings > 0 && (
              <span className="hidden sm:inline text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                (Est. Savings {formatPrice(savings)})
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FC8019] transition-transform group-hover:translate-x-0.5">
            {statusInfo.status === 'expired' ? 'Closed' : isJoined ? 'View' : 'Join'}
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
