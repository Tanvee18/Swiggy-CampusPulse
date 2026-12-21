'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Wallet, Plus, Flame, Store, Database } from 'lucide-react';
import { useAppStore } from '@/store';
import { DemandPulseHero } from '@/components/home/DemandPulseHero';
import { MealWindowCard } from '@/components/home/MealWindowCard';
import { CampusMapPanel } from '@/components/home/CampusMapPanel';
import { getWindowStatus } from '@/lib/demand-engine';
import { formatPrice, cn } from '@/lib/utils';

const QUICK_FILTERS = ['All', 'Live Now', 'My Hostel', 'Biryani', 'Chinese', 'South Indian', 'Healthy', 'Street Food'] as const;

export default function HomePage() {
  const {
    db,
    demand,
    mcpStatus,
    selectHostelCluster,
    getCurrentCampus,
    getCampusWindows,
    getWindowCost,
    getWindowRecommendation,
    getJoinedWindows,
    getTotalDeliverySavings,
  } = useAppStore();

  const [selectedFilter, setSelectedFilter] = useState<(typeof QUICK_FILTERS)[number]>('All');

  const campus = getCurrentCampus();
  const user = db?.currentUser;
  const campusWindows = getCampusWindows();
  const joinedIds = useMemo(
    () => new Set(getJoinedWindows().map((w) => w.id)),
    [getJoinedWindows]
  );
  const totalSavings = getTotalDeliverySavings();

  const recommended = useMemo(() => {
    return campusWindows
      .filter((w) => getWindowStatus(w) !== 'expired')
      .map((w) => ({ window: w, rec: getWindowRecommendation(w) }))
      .sort((a, b) => (b.rec?.matchScore ?? 0) - (a.rec?.matchScore ?? 0))
      .slice(0, 3);
  }, [campusWindows, getWindowRecommendation]);

  const filteredWindows = useMemo(() => {
    if (selectedFilter === 'All') return campusWindows;
    if (selectedFilter === 'Live Now') {
      return campusWindows.filter((w) => getWindowStatus(w) === 'live');
    }
    if (selectedFilter === 'My Hostel') {
      if (!user) return campusWindows;
      return campusWindows.filter(
        (w) =>
          w.hostelClusterIds.length === 0 ||
          w.hostelClusterIds.includes(user.preferences.hostelClusterId)
      );
    }
    return campusWindows.filter((w) => w.cuisines.includes(selectedFilter));
  }, [campusWindows, selectedFilter, user]);

  const nearbyRestaurants = useMemo(() => {
    if (!db || !campus) return [];
    return db.restaurants
      .filter((r) => r.campusIds.includes(campus.id))
      .sort(
        (a, b) =>
          (a.distanceToCampusKm[campus.id] ?? 99) - (b.distanceToCampusKm[campus.id] ?? 99)
      )
      .slice(0, 4);
  }, [db, campus]);

  if (!db || !campus || !demand || !user) return null;

  return (
    <div className="space-y-6">
      {/* Greeting & Actual Savings Strip */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--muted-foreground)]">
            Welcome back, {user.name.split(' ')[0]}
          </p>
          <p className="truncate text-sm font-semibold">{user.preferences.hostelLocation}</p>
        </div>

        <Link
          href="/profile"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition hover:bg-emerald-500/20"
        >
          <Wallet className="h-3.5 w-3.5" />
          <span>Estimated Savings: {formatPrice(totalSavings)}</span>
        </Link>
      </div>

      {/* Live Demand Pulse Hero (100% computed) */}
      <DemandPulseHero campus={campus} demand={demand} />

      {/* Actual Active Participant Counter (Zero Math.random) */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-xs font-medium shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>
            <span className="font-bold tabular-nums">{demand.totalActiveParticipants}</span>{' '}
            <span className="text-[var(--muted-foreground)]">
              unique students in active {campus.shortName} windows
            </span>
          </span>
        </div>

        {mcpStatus && !mcpStatus.live && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
            <Database className="h-3 w-3" />
            Demo dataset (MCP offline)
          </span>
        )}
      </div>

      {/* Simulated Campus & Hostel Cluster Map */}
      <CampusMapPanel
        campus={campus}
        clusters={demand.clusterDistribution}
        selectedClusterId={user.preferences.hostelClusterId}
        onSelectCluster={selectHostelCluster}
      />

      {/* Explainable Personalized Recommendations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#FC8019]" />
            <h2 className="text-base font-bold tracking-tight">Recommended for You</h2>
          </div>
          <span className="text-[11px] font-medium text-[var(--muted-foreground)]">
            Budget ₹{user.preferences.budgetRange[0]}–₹{user.preferences.budgetRange[1]}
          </span>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
          {recommended.map(({ window: w, rec }, idx) => (
            <div key={w.id} className="w-[86%] shrink-0 sm:w-[320px]">
              <MealWindowCard
                window={w}
                cost={getWindowCost(w)}
                recommendation={rec}
                index={idx}
                isJoined={joinedIds.has(w.id)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Filter Pills + Full Window Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#FC8019]" />
            <h2 className="text-base font-bold tracking-tight">Smart Meal Windows</h2>
          </div>
          <Link
            href="/create-window"
            className="inline-flex items-center gap-1 rounded-full bg-[#FC8019] px-3 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-[#E06B0A]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Slot
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {QUICK_FILTERS.map((filter) => {
            const active = selectedFilter === filter;
            return (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={cn(
                  'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-[#FC8019] bg-[#FC8019] text-white shadow-sm'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:border-[#FC8019]/50 hover:text-[var(--foreground)]'
                )}
              >
                {filter}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {filteredWindows.length > 0 ? (
            filteredWindows.map((w, idx) => (
              <MealWindowCard
                key={w.id}
                window={w}
                cost={getWindowCost(w)}
                recommendation={getWindowRecommendation(w)}
                index={idx}
                isJoined={joinedIds.has(w.id)}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center">
              <p className="text-sm font-semibold">No windows match “{selectedFilter}”</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Start a new Smart Meal Window for {campus.shortName}.
              </p>
              <Link
                href="/create-window"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FC8019] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Start a Window
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Nearby Campus Restaurants */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-[#FC8019]" />
            <h2 className="text-base font-bold tracking-tight">Nearby Restaurants</h2>
          </div>
          <Link href="/restaurant" className="text-xs font-semibold text-[#FC8019] hover:underline">
            Partner Demand View
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {nearbyRestaurants.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 shadow-sm"
            >
              <p className="truncate text-sm font-bold">{r.name}</p>
              <p className="mt-0.5 truncate text-[11px] text-[var(--muted-foreground)]">
                {r.cuisines.slice(0, 2).join(', ')}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold text-[#FC8019]">
                {r.distanceToCampusKm[campus.id]?.toFixed(1)} km · {r.avgPrepMinutes}m prep
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
