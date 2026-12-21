'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import type { Campus, ClusterDemandBreakdown } from '@/types';
import { cn } from '@/lib/utils';

interface CampusMapPanelProps {
  campus: Campus;
  clusters: ClusterDemandBreakdown[];
  selectedClusterId: string;
  onSelectCluster: (clusterId: string) => void;
}

/**
 * Clearly labelled SIMULATED campus cluster map (no Google Maps API key required).
 * Positions and demand intensity are derived directly from the campus cluster data
 * and actual active Meal Window participant counts.
 */
export function CampusMapPanel({
  campus,
  clusters,
  selectedClusterId,
  onSelectCluster,
}: CampusMapPanelProps) {
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#FC8019]" />
          <h2 className="text-sm font-bold">{campus.shortName} Hostel Cluster Map</h2>
        </div>
        <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted-foreground)]">
          Simulated Map
        </span>
      </div>

      {/* Simulated Canvas */}
      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--muted)]">
        {/* Subtle campus grid lines */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(252,128,25,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(252,128,25,0.2) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Campus Gate marker */}
        <div className="absolute bottom-2 left-3 rounded-full bg-[var(--card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted-foreground)] shadow-sm">
          Main Gate
        </div>

        {/* Cluster pins */}
        {clusters.map((cl) => {
          const isSelected = cl.clusterId === selectedClusterId;
          const intensity =
            cl.demandScore >= 70
              ? 'bg-[#FC8019] text-white'
              : cl.demandScore >= 40
              ? 'bg-amber-500 text-white'
              : 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)]';

          return (
            <button
              key={cl.clusterId}
              type="button"
              onClick={() => onSelectCluster(cl.clusterId)}
              style={{ left: `${cl.mapX}%`, top: `${cl.mapY}%` }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-md transition hover:scale-105 whitespace-nowrap',
                intensity,
                isSelected && 'ring-2 ring-[#FC8019] ring-offset-2 ring-offset-[var(--muted)] scale-110'
              )}
              title={`${cl.clusterName} · ${cl.activeParticipants} active participants`}
            >
              {cl.clusterName.replace(' Hostel', '')} · {cl.activeParticipants}
            </button>
          );
        })}
      </div>

      {/* Cluster quick selector */}
      <div className="flex flex-wrap gap-1.5">
        {clusters.map((cl) => {
          const active = cl.clusterId === selectedClusterId;
          return (
            <button
              key={cl.clusterId}
              type="button"
              onClick={() => onSelectCluster(cl.clusterId)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition',
                active
                  ? 'border-[#FC8019] bg-[var(--swiggy-soft)] text-[#FC8019]'
                  : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[#FC8019]/50'
              )}
            >
              {cl.clusterName} ({cl.activeParticipants})
            </button>
          );
        })}
      </div>
    </section>
  );
}
