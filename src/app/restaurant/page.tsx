'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  IndianRupee,
  ShoppingBag,
  ChefHat,
  CheckCircle2,
  Users,
  Info,
  Clock,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatPrice, formatTime, cn } from '@/lib/utils';

export default function RestaurantDemandPage() {
  const {
    db,
    demand,
    getCurrentCampus,
    getRestaurantForecast,
    togglePrepCommitment,
    isSyncing,
  } = useAppStore();

  const campus = getCurrentCampus();
  const campusRestaurants = useMemo(() => {
    if (!db || !campus) return [];
    return db.restaurants.filter((r) => r.campusIds.includes(campus.id));
  }, [db, campus]);

  const [selectedId, setSelectedId] = useState<string>('');

  if (!db || !campus || !demand) return null;

  const activeRestaurant =
    campusRestaurants.find((r) => r.id === selectedId) ?? campusRestaurants[0];
  const forecast = activeRestaurant ? getRestaurantForecast(activeRestaurant.id) : null;

  const maxHourOrders = Math.max(
    ...(forecast?.hourlyDemand.map((h) => h.orders) ?? [1]),
    1
  );

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--swiggy-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[#FC8019]">
            Swiggy Partner View
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
            Campus Demand Forecast
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
            Synchronized with live student windows on{' '}
            <span className="font-semibold">{campus.name}</span>
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FC8019]/10 text-[#FC8019]">
          <BarChart3 className="h-5 w-5" />
        </div>
      </div>

      {/* Campus Cuisine Demand Snapshot */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
            Top Campus Cuisines (Rule-Based Score)
          </h2>
          <span className="text-[11px] font-semibold text-[#FC8019]">
            {demand.totalActiveParticipants} unique active students
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {demand.topCuisines.slice(0, 5).map((c) => (
            <span
              key={c.cuisine}
              className="rounded-full bg-[var(--muted)] px-3 py-1 text-xs font-semibold"
            >
              {c.cuisine} <span className="text-[#FC8019]">{c.score}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Restaurant Selector */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {campusRestaurants.map((r) => {
          const active = r.id === activeRestaurant?.id;
          return (
            <button
              key={r.id}
              onClick={() => setSelectedId(r.id)}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                active
                  ? 'border-[#FC8019] bg-[#FC8019] text-white shadow-sm'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:border-[#FC8019]/50'
              )}
            >
              {r.name}
            </button>
          );
        })}
      </div>

      {activeRestaurant && forecast && (
        <motion.div
          key={activeRestaurant.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Clear Actual vs Forecast KPI Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                <span>ACTUAL JOINED</span>
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                {forecast.actualActiveParticipants}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                Est. value {formatPrice(forecast.actualJoinedOrderValue)}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--muted-foreground)]">
                <ShoppingBag className="h-3.5 w-3.5 text-[#FC8019]" />
                <span>FORECASTED ORDERS</span>
              </div>
              <p className="mt-1.5 text-2xl font-extrabold">{forecast.forecastedOrders}</p>
              <p className="mt-0.5 flex items-center gap-0.5 text-[11px] text-[var(--muted-foreground)]">
                <IndianRupee className="h-3 w-3" />
                {formatPrice(forecast.forecastedRevenue)} est. opportunity
              </p>
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-[var(--muted)] px-3 py-2 text-[11px] text-[var(--muted-foreground)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
            <span>{forecast.forecastNote}</span>
          </p>

          {/* Upcoming Windows linked to this restaurant */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3 shadow-sm">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#FC8019]" />
              Active & Upcoming Meal Windows ({forecast.upcomingWindows.length})
            </h2>
            {forecast.upcomingWindows.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                No active windows currently include {activeRestaurant.name}.
              </p>
            ) : (
              <div className="space-y-2">
                {forecast.upcomingWindows.map((w) => (
                  <Link
                    key={w.windowId}
                    href={`/meal-window/${w.windowId}`}
                    className="flex items-center justify-between rounded-xl bg-[var(--muted)] px-3.5 py-2.5 text-xs transition hover:bg-[var(--swiggy-soft)]"
                  >
                    <div>
                      <p className="font-bold">{w.title}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {formatTime(w.startTime)} – {formatTime(w.endTime)} · {w.status}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#FC8019]">{w.currentParticipants} joined</p>
                      <p className="text-[10px] text-[var(--muted-foreground)]">
                        ~{w.expectedParticipants} expected
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Hourly Demand Chart */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#FC8019]" />
                <h2 className="text-sm font-bold">Demand by Time Period</h2>
              </div>
              <span className="text-[11px] text-[var(--muted-foreground)]">Orders / hr</span>
            </div>

            <div className="flex h-36 items-end justify-between gap-2 px-1">
              {forecast.hourlyDemand.map((slot) => {
                const heightPct =
                  slot.orders === 0 ? 6 : Math.max(14, Math.round((slot.orders / maxHourOrders) * 100));
                const isPeak = slot.orders > 0 && slot.orders === maxHourOrders;
                return (
                  <div key={slot.hour} className="flex flex-1 flex-col items-center gap-1.5">
                    <span
                      className={cn(
                        'text-[10px] font-bold tabular-nums',
                        isPeak ? 'text-[#FC8019]' : 'text-[var(--muted-foreground)]'
                      )}
                    >
                      {slot.orders}
                    </span>
                    <div className="flex h-24 w-full items-end justify-center">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className={cn(
                          'w-full max-w-[34px] rounded-t-xl',
                          isPeak
                            ? 'bg-gradient-to-t from-[#FC8019] to-amber-400'
                            : slot.isActualHeavy
                            ? 'bg-[#FC8019]/50'
                            : 'bg-[var(--muted)]'
                        )}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[var(--muted-foreground)]">
                      {slot.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Suggested Prep Quantities */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-[#FC8019]" />
              <h2 className="text-sm font-bold">Suggested Batch Prep Quantities</h2>
            </div>

            <div className="space-y-2">
              {forecast.suggestedPrep.map((item) => (
                <div
                  key={item.itemId}
                  className="flex items-center justify-between rounded-2xl bg-[var(--muted)] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">{item.basis}</p>
                  </div>
                  <span className="rounded-full bg-[var(--card)] px-3 py-1 text-xs font-bold text-[#FC8019]">
                    {item.quantity} qty
                  </span>
                </div>
              ))}
            </div>

            <button
              disabled={isSyncing}
              onClick={() =>
                togglePrepCommitment(
                  activeRestaurant.id,
                  campus.id,
                  forecast.upcomingWindows[0]?.windowId ?? 'next-window',
                  forecast.suggestedPrep.map((i) => ({ itemId: i.itemId, quantity: i.quantity }))
                )
              }
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold transition disabled:opacity-60',
                forecast.isCommitted
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#FC8019] text-white hover:bg-[#E06B0A]'
              )}
            >
              <CheckCircle2 className="h-4 w-4" />
              {forecast.isCommitted
                ? 'Batch Prep Committed (Saved)'
                : 'Commit Batch Prep to Kitchen'}
            </button>
          </section>
        </motion.div>
      )}
    </div>
  );
}
