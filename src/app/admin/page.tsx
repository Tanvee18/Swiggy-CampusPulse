'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  MapPin,
  Store,
  Users,
  Check,
  AlertTriangle,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/store';
import type { SafeUser } from '@/types';

export default function AdminDashboardPage() {
  const {
    db,
    demand,
    getCurrentCampus,
    updateCampusAdmin,
    addAdminRestaurant,
    resetDemoData,
    isSyncing,
  } = useAppStore();

  const campus = getCurrentCampus();
  const user = db?.currentUser;

  const [campusUsers, setCampusUsers] = useState<SafeUser[]>([]);
  const [occasionNote, setOccasionNote] = useState('');
  const [clusterName, setClusterName] = useState('');
  const [clusterZone, setClusterZone] = useState('');
  const [clusterDist, setClusterDist] = useState('0.7');
  const [restName, setRestName] = useState('');
  const [restLocation, setRestLocation] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (campus?.occasionNote !== undefined) setOccasionNote(campus.occasionNote ?? '');
  }, [campus?.occasionNote]);

  useEffect(() => {
    if (!user || user.role !== 'campus_admin') return;
    fetch('/api/admin/users', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.users)) setCampusUsers(data.users);
      })
      .catch(() => {});
  }, [user, campus?.id]);

  if (!db || !user || !campus) return null;

  if (user.role !== 'campus_admin') {
    return (
      <div className="rounded-3xl border border-red-500/30 bg-red-500/5 p-8 text-center space-y-2">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
        <h1 className="text-lg font-bold">Campus Administrator Access Required</h1>
        <p className="text-xs text-[var(--muted-foreground)]">
          Your current role ({user.role.replace('_', ' ')}) does not have permission to manage
          campus configuration or users.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--swiggy-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[#FC8019]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Campus Admin · {user.mode.toUpperCase()} MODE
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">{campus.name}</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            {campus.location} · Scoped strictly to your campus & mode.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback.type === 'ok' ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          {feedback.text}
        </div>
      )}

      {/* Campus KPI Snapshot */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 text-center">
          <p className="text-[10px] text-[var(--muted-foreground)]">Hostel Clusters</p>
          <p className="mt-1 text-xl font-extrabold">{campus.clusters.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 text-center">
          <p className="text-[10px] text-[var(--muted-foreground)]">Restaurants</p>
          <p className="mt-1 text-xl font-extrabold">{db.restaurants.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 text-center">
          <p className="text-[10px] text-[var(--muted-foreground)]">Active Students</p>
          <p className="mt-1 text-xl font-extrabold text-[#FC8019]">
            {demand?.totalActiveParticipants ?? 0}
          </p>
        </div>
      </div>

      {/* Campus Context / Occasion Note */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 className="text-sm font-bold">Campus Context & Occasion</h2>
        <p className="text-[11px] text-[var(--muted-foreground)]">
          Used in the 15% Meal Timing & Campus Context factor of the demand engine.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={occasionNote}
            onChange={(e) => setOccasionNote(e.target.value)}
            placeholder="e.g., Lab Week, Tech Fest, Exam Season"
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[#FC8019]"
          />
          <button
            disabled={isSyncing}
            onClick={async () => {
              const res = await updateCampusAdmin({ occasionNote });
              setFeedback(
                res.ok
                  ? { type: 'ok', text: 'Campus context updated.' }
                  : { type: 'err', text: res.error ?? 'Update failed.' }
              );
            }}
            className="rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-bold text-white"
          >
            Save
          </button>
        </div>
      </section>

      {/* Add Hostel / Residential Cluster */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <MapPin className="h-4 w-4 text-[#FC8019]" />
          Hostel & Delivery Clusters ({campus.clusters.length})
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {campus.clusters.map((cl) => (
            <span
              key={cl.id}
              className="rounded-full bg-[var(--muted)] px-3 py-1 text-[11px] font-semibold"
            >
              {cl.name} ({cl.distanceFromGateKm} km)
            </span>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={clusterName}
            onChange={(e) => setClusterName(e.target.value)}
            placeholder="New hostel name"
            className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[#FC8019]"
          />
          <input
            type="text"
            value={clusterZone}
            onChange={(e) => setClusterZone(e.target.value)}
            placeholder="Zone (e.g. North Wing)"
            className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[#FC8019]"
          />
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={clusterDist}
            onChange={(e) => setClusterDist(e.target.value)}
            placeholder="km from gate"
            className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[#FC8019]"
          />
        </div>
        <button
          disabled={isSyncing || clusterName.trim().length < 2}
          onClick={async () => {
            const res = await updateCampusAdmin({
              newCluster: {
                name: clusterName.trim(),
                zone: clusterZone.trim() || undefined,
                distanceFromGateKm: Number(clusterDist) || 0.7,
              },
            });
            if (res.ok) {
              setClusterName('');
              setClusterZone('');
              setFeedback({ type: 'ok', text: 'Hostel cluster added to campus.' });
            } else {
              setFeedback({ type: 'err', text: res.error ?? 'Failed to add cluster.' });
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--foreground)] px-4 py-2 text-xs font-bold text-[var(--background)] disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Hostel Cluster
        </button>
      </section>

      {/* Add Restaurant */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <Store className="h-4 w-4 text-[#FC8019]" />
          Campus Restaurants ({db.restaurants.length})
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={restName}
            onChange={(e) => setRestName(e.target.value)}
            placeholder="Restaurant name"
            className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[#FC8019]"
          />
          <input
            type="text"
            value={restLocation}
            onChange={(e) => setRestLocation(e.target.value)}
            placeholder="Location near campus"
            className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[#FC8019]"
          />
        </div>
        <button
          disabled={isSyncing || restName.trim().length < 2}
          onClick={async () => {
            const res = await addAdminRestaurant({
              name: restName.trim(),
              location: restLocation.trim(),
            });
            if (res.ok) {
              setRestName('');
              setRestLocation('');
              setFeedback({ type: 'ok', text: 'Restaurant registered for this campus.' });
            } else {
              setFeedback({ type: 'err', text: res.error ?? 'Failed to add restaurant.' });
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Restaurant
        </button>
      </section>

      {/* Registered Users in This Campus */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <Users className="h-4 w-4 text-[#FC8019]" />
          Campus Users ({campusUsers.length})
        </h2>
        <div className="space-y-1.5">
          {campusUsers.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-xl bg-[var(--muted)] px-3 py-2 text-xs"
            >
              <div>
                <p className="font-bold">{u.name}</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">{u.email}</p>
              </div>
              <span className="rounded-full bg-[var(--card)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#FC8019]">
                {u.role.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Demo-Only Reset (Strictly disabled in Manual Mode) */}
      {user.mode === 'demo' && (
        <section className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-4 space-y-2.5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <RotateCcw className="h-4 w-4 text-amber-600" />
            Reset Demo Database to Seeded State
          </h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Authorized Demo Admin action. Resets ONLY Demo Mode records; Manual Mode campuses and
            users are never modified.
          </p>
          {confirmReset ? (
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  try {
                    await resetDemoData();
                    setConfirmReset(false);
                    setFeedback({
                      type: 'ok',
                      text: 'Demo Mode reset complete. Manual Mode records preserved.',
                    });
                  } catch {
                    setFeedback({ type: 'err', text: 'Demo reset failed.' });
                  }
                }}
                className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--card)] py-2 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full rounded-xl border border-amber-500/40 bg-[var(--card)] py-2 text-xs font-bold text-amber-700 dark:text-amber-300"
            >
              Reset Demo Database to Seeded State
            </button>
          )}
        </section>
      )}
    </div>
  );
}
