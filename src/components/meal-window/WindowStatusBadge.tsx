import React from 'react';
import { Flame, CheckCircle2, Zap, AlertCircle } from 'lucide-react';
import type { DeliveryCostBreakdown, SmartMealWindow } from '@/types';
import { getWindowStatus } from '@/lib/demand-engine';
import { cn } from '@/lib/utils';

export type WindowBadgeKind =
  | 'almost_full'
  | 'filling_fast'
  | 'just_started'
  | 'guaranteed_low_fee';

export interface WindowBadgeMeta {
  kind: WindowBadgeKind;
  label: string;
  className: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Derive dynamic status badges strictly from live window participant count,
 * capacity, status, and computed DeliveryCostBreakdown.
 */
export function getWindowStatusBadges(
  w: SmartMealWindow,
  cost?: DeliveryCostBreakdown | null
): WindowBadgeMeta[] {
  const badges: WindowBadgeMeta[] = [];
  const count = w.participants.length;
  const fillRatio = w.maxParticipants > 0 ? count / w.maxParticipants : 0;
  const thresholdMet = count >= w.minParticipants;
  const status = getWindowStatus(w);

  if (fillRatio >= 0.8) {
    badges.push({
      kind: 'almost_full',
      label: 'Almost Full',
      className:
        'bg-red-500/12 text-red-600 border-red-500/25 dark:text-red-400 dark:border-red-400/30',
      icon: AlertCircle,
    });
  } else if (fillRatio >= 0.5 || (status === 'live' && thresholdMet)) {
    badges.push({
      kind: 'filling_fast',
      label: 'Filling Fast',
      className:
        'bg-orange-500/12 text-[#E0531F] border-orange-500/25 dark:text-orange-300 dark:border-orange-400/30',
      icon: Flame,
    });
  }

  if (status === 'live') {
    badges.push({
      kind: 'just_started',
      label: 'Open Now',
      className:
        'bg-blue-500/12 text-blue-600 border-blue-500/25 dark:text-blue-300 dark:border-blue-400/30',
      icon: Zap,
    });
  }

  if (thresholdMet && cost && cost.savingsPercent >= 25) {
    badges.push({
      kind: 'guaranteed_low_fee',
      label: 'Threshold Met · Low Fee Est.',
      className:
        'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/30',
      icon: CheckCircle2,
    });
  }

  return badges;
}

export function WindowStatusBadges({
  window: w,
  cost,
  max = 2,
  className,
}: {
  window: SmartMealWindow;
  cost?: DeliveryCostBreakdown | null;
  max?: number;
  className?: string;
}) {
  const badges = getWindowStatusBadges(w, cost).slice(0, max);
  if (badges.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {badges.map(({ kind, label, className: badgeCls, icon: Icon }) => (
        <span
          key={kind}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tight',
            badgeCls
          )}
        >
          <Icon className="h-3 w-3" />
          {label}
        </span>
      ))}
    </div>
  );
}
