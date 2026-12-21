'use client';

import React from 'react';
import { Users } from 'lucide-react';
import type { WindowParticipant } from '@/types';
import { cn } from '@/lib/utils';

interface FriendsJoinedStripProps {
  participants: WindowParticipant[];
  className?: string;
}

/**
 * Renders the ACTUAL persisted participants inside a Smart Meal Window.
 * Never invents fake student names outside the database state.
 */
export function FriendsJoinedStrip({ participants, className }: FriendsJoinedStripProps) {
  if (participants.length === 0) {
    return (
      <div
        className={cn(
          'flex items-center gap-2.5 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] p-3.5 text-xs text-[var(--muted-foreground)]',
          className
        )}
      >
        <Users className="h-4 w-4 text-[#FC8019]" />
        <span>No students have joined yet. Be the first to start this batch!</span>
      </div>
    );
  }

  const visible = participants.slice(0, 4);
  const othersCount = Math.max(0, participants.length - 2);
  const leadNames = visible
    .slice(0, 2)
    .map((p) => p.name.split(' ')[0])
    .join(', ');
  const hostelCount = new Set(participants.map((p) => p.hostelClusterId)).size;

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-sm',
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex -space-x-2.5 shrink-0">
          {visible.map((p) => (
            <div
              key={p.userId}
              className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#FC8019]/15 text-xs font-bold text-[#FC8019] ring-2 ring-[var(--card)]"
              title={`${p.name} · ${p.hostelName}`}
            >
              {p.avatar ? (
                <img src={p.avatar} alt={p.name} className="h-full w-full object-cover" />
              ) : (
                p.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
              )}
            </div>
          ))}
          {participants.length > 4 && (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--swiggy-soft)] text-[10px] font-bold text-[#FC8019] ring-2 ring-[var(--card)]">
              +{participants.length - 4}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-xs font-bold">
            {participants.length === 1
              ? `${leadNames} joined`
              : participants.length === 2
              ? `${leadNames} joined`
              : `${leadNames} + ${othersCount} ${othersCount === 1 ? 'other' : 'others'} joined`}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--muted-foreground)]">
            <Users className="h-3 w-3 text-[#FC8019]" />
            Across {hostelCount} hostel {hostelCount === 1 ? 'cluster' : 'clusters'}
          </p>
        </div>
      </div>
    </div>
  );
}
