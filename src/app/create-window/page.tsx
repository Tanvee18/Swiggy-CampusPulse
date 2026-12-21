'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  PlusCircle,
  Lock,
  Globe,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Users,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { cuisineOptions } from '@/data/user';
import { cn } from '@/lib/utils';
import type { Cuisine, SmartMealWindow } from '@/types';

export default function CreateWindowPage() {
  const { db, getCurrentCampus, createWindow, isSyncing } = useAppStore();
  const campus = getCurrentCampus();
  const user = db?.currentUser;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCuisines, setSelectedCuisines] = useState<Cuisine[]>(['Biryani', 'Chinese']);
  const [selectedClusterId, setSelectedClusterId] = useState<string>(
    user?.preferences.hostelClusterId ?? campus?.clusters[0]?.id ?? ''
  );
  const [minParticipants, setMinParticipants] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [isPrivate, setIsPrivate] = useState(false);
  const [created, setCreated] = useState<SmartMealWindow | null>(null);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!db || !campus || !user) return null;

  const activeClusterId =
    campus.clusters.some((cl) => cl.id === selectedClusterId)
      ? selectedClusterId
      : campus.clusters[0]?.id ?? '';

  const toggleCuisine = (c: Cuisine) => {
    setSelectedCuisines((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Please enter a window title (at least 3 characters).');
      return;
    }
    if (selectedCuisines.length === 0) {
      setFormError('Select at least one cuisine.');
      return;
    }

    const res = await createWindow({
      title: title.trim(),
      description: description.trim(),
      cuisines: selectedCuisines,
      minParticipants,
      maxParticipants: Math.max(minParticipants * 2, 12),
      durationMinutes,
      isPrivate,
      hostelClusterIds: activeClusterId ? [activeClusterId] : [],
    });

    if (!res.ok || !res.window) {
      setFormError(res.error ?? 'Failed to create meal window.');
      return;
    }
    setCreated(res.window);
  };

  const copyCode = () => {
    if (!created?.inviteCode) return;
    navigator.clipboard?.writeText(created.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (created) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-4"
      >
        <div className="rounded-3xl bg-gradient-to-br from-[#FC8019] to-[#E0531F] p-6 text-center text-white shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold">Smart Window Created!</h1>
          <p className="mt-1 text-sm text-orange-100">
            {created.title} is now persisted on {campus.shortName} and visible to partner kitchens.
          </p>

          {created.inviteCode && (
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/15 px-4 py-3 text-left">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-orange-100">Invite Code</p>
                <p className="font-mono text-lg font-bold">{created.inviteCode}</p>
              </div>
              <button
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#FC8019]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setCreated(null);
              setTitle('');
              setDescription('');
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] py-3.5 text-sm font-bold"
          >
            Create Another
          </button>
          <Link
            href={`/meal-window/${created.id}`}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--foreground)] py-3.5 text-sm font-bold text-[var(--background)]"
          >
            Open Window
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <PlusCircle className="h-6 w-6 text-[#FC8019]" />
          Create Meal Window
        </h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Launch a coordinated batch for {campus.name}. Participating restaurants and fees are
          matched automatically.
        </p>
      </div>

      {formError && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {formError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setIsPrivate(false)}
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition',
            !isPrivate
              ? 'border-[#FC8019] bg-[var(--swiggy-soft)]'
              : 'border-[var(--border)] bg-[var(--card)]'
          )}
        >
          <Globe className={cn('h-5 w-5', !isPrivate ? 'text-[#FC8019]' : 'text-[var(--muted-foreground)]')} />
          <div>
            <p className="text-sm font-bold">Campus Open</p>
            <p className="text-[11px] text-[var(--muted-foreground)]">Anyone can join</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsPrivate(true)}
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition',
            isPrivate
              ? 'border-[#FC8019] bg-[var(--swiggy-soft)]'
              : 'border-[var(--border)] bg-[var(--card)]'
          )}
        >
          <Lock className={cn('h-5 w-5', isPrivate ? 'text-[#FC8019]' : 'text-[var(--muted-foreground)]')} />
          <div>
            <p className="text-sm font-bold">Friends Only</p>
            <p className="text-[11px] text-[var(--muted-foreground)]">Invite code generated</p>
          </div>
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <div>
          <label className="text-xs font-semibold">Window Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Ganga Hostel Late Night Biryani"
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#FC8019]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Hostel / Delivery Cluster</label>
          <select
            value={activeClusterId}
            onChange={(e) => setSelectedClusterId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-[#FC8019]"
          >
            {campus.clusters.map((cl) => (
              <option key={cl.id} value={cl.id}>
                {cl.name} ({cl.zone} · {cl.distanceFromGateKm} km from gate)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold">Short Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Drop point, vibe, or combo suggestions..."
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#FC8019]"
          />
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <label className="text-xs font-semibold">Select Cuisines *</label>
        <div className="flex flex-wrap gap-2">
          {cuisineOptions.slice(0, 10).map((cuisine) => {
            const active = selectedCuisines.includes(cuisine);
            return (
              <button
                type="button"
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
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#FC8019]" />
              Min Students
            </span>
            <span className="text-[#FC8019]">{minParticipants}</span>
          </div>
          <input
            type="range"
            min={2}
            max={20}
            value={minParticipants}
            onChange={(e) => setMinParticipants(Number(e.target.value))}
            className="mt-3 w-full accent-[#FC8019]"
          />
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Duration</span>
            <span className="text-[#FC8019]">{durationMinutes}m</span>
          </div>
          <select
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="mt-2.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-xs font-semibold outline-none focus:border-[#FC8019]"
          >
            <option value={45}>45 mins</option>
            <option value={60}>60 mins</option>
            <option value={90}>90 mins</option>
            <option value={120}>2 hours</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSyncing}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] py-4 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:opacity-95 disabled:opacity-60"
      >
        {isSyncing && <Loader2 className="h-4 w-4 animate-spin" />}
        Launch Smart Meal Window
      </button>
    </form>
  );
}
