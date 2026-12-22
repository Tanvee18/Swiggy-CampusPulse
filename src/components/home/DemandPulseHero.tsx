'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Users, Clock, Zap, Info, ChevronDown } from 'lucide-react';
import type { Campus, CampusDemandSummary } from '@/types';
import { formatPrice } from '@/lib/utils';

interface DemandPulseHeroProps {
  campus: Campus;
  demand: CampusDemandSummary;
}

const LEVEL_META: Record<CampusDemandSummary['overallDemand'], { label: string }> = {
  very_high: { label: 'Very High' },
  high: { label: 'High Demand' },
  medium: { label: 'Moderate' },
  low: { label: 'Low Demand' },
};

export function DemandPulseHero({ campus, demand }: DemandPulseHeroProps) {
  const [showFormula, setShowFormula] = useState(true);
  const topCuisineObj = demand.topCuisines[0];
  const topTwo =
    demand.topCuisines
      .slice(0, 2)
      .map((c) => c.cuisine)
      .join(' & ') || 'Campus Favorites';
  const meta = LEVEL_META[demand.overallDemand];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1B1917] via-[#271C14] to-[#3B1F0B] p-5 text-white shadow-lg"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#FC8019]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-amber-500/20 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#FC8019] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FC8019]" />
            </span>
            <span>CAMPUS DEMAND PULSE</span>
          </div>

          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-orange-400/30 bg-orange-500/20 px-2.5 py-1 text-[11px] font-semibold text-orange-200 transition hover:bg-orange-500/30"
          >
            <Info className="h-3 w-3" />
            Rule-Based · {meta.label} ({demand.overallScore})
            <ChevronDown className={`h-3 w-3 transition ${showFormula ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div>
          <h1 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">
            {meta.label} for <span className="text-[#FF9D4D]">{topTwo}</span>
          </h1>
            <p className="mt-1 text-sm text-zinc-300">
            Peak window: <span className="font-semibold text-white">{demand.peakPeriodLabel}</span>
            {campus.occasionNote ? ` · Context: ${campus.occasionNote}` : ''}. Computed from{' '}
            {demand.totalActiveParticipants} unique active participants and{' '}
            {demand.totalCampusStudents} registered {campus.shortName} profiles.
          </p>
        </div>

        <AnimatePresence initial={false}>
          {showFormula && topCuisineObj && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-2 rounded-2xl border border-white/15 bg-black/25 p-3 text-[11px] leading-relaxed text-zinc-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-orange-200">
                    Transparent Factor Breakdown · {topCuisineObj.cuisine} ({topCuisineObj.score}/100)
                  </p>
                  <span className="text-[10px] text-zinc-400">
                    {demand.historicalDataAvailable ? 'Rule-based, not ML' : 'No history yet · Estimate'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {topCuisineObj.factors.map((f) => (
                    <div key={f.label} className="rounded-xl bg-white/5 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] text-zinc-300">
                          {f.label} ({Math.round(f.weight * 100)}%)
                        </span>
                        <span className="shrink-0 font-bold text-[#FF9D4D]">+{f.contribution}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[9px] text-zinc-400">{f.rawSignal}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Computed Metrics */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-300">
              <Users className="h-3.5 w-3.5 text-[#FF9D4D]" />
              <span>Active</span>
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums">{demand.totalActiveParticipants}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-300">
              <Zap className="h-3.5 w-3.5 text-[#FF9D4D]" />
              <span>Open Slots</span>
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {demand.activeWindowCount + demand.upcomingWindowCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-[#FF9D4D]" />
              <span>Est. Avg Fee</span>
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {formatPrice(demand.averageEstimatedDeliveryFee)}
            </p>
          </div>
        </div>

        {/* Top 3 Computed Cuisine Scores */}
        <div className="pt-1">
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-zinc-300">
            <span className="flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-[#FF9D4D]" />
              Weighted cuisine demand score
            </span>
            <span>
              Est. Savings per Student: {formatPrice(demand.averageEstimatedSavings)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {demand.topCuisines.slice(0, 3).map((item) => (
              <div key={item.cuisine} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="truncate font-medium text-white">{item.cuisine}</span>
                  <span className="tabular-nums text-orange-300">{item.score}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.score}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-[#FC8019] to-amber-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
