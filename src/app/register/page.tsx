'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Loader2,
  AlertTriangle,
  UserPlus,
  GraduationCap,
  Store,
  ShieldCheck,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { cuisineOptions } from '@/data/user';
import { cn } from '@/lib/utils';
import type { AppMode, Cuisine, UserRole } from '@/types';

interface CampusOption {
  id: string;
  name: string;
  shortName: string;
  location: string;
  mode: AppMode;
  clusters: { id: string; name: string; zone: string }[];
}

export default function RegisterPage() {
  const router = useRouter();
  const { register, isSyncing } = useAppStore();

  const [mode, setMode] = useState<AppMode>('demo');
  const [role, setRole] = useState<UserRole>('student');
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [campusId, setCampusId] = useState('');
  const [hostelClusterId, setHostelClusterId] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredCuisines, setPreferredCuisines] = useState<Cuisine[]>(['Biryani', 'South Indian']);

  // Manual Admin campus fields
  const [campusName, setCampusName] = useState('');
  const [campusLocation, setCampusLocation] = useState('');
  const [hostels, setHostels] = useState('Block A Hostel, Block B Hostel');
  const [departments, setDepartments] = useState('CSE, ECE, Mechanical');

  // Restaurant Partner fields
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantLocation, setRestaurantLocation] = useState('');

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/campuses?mode=${mode}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const list: CampusOption[] = data.campuses ?? [];
        setCampuses(list);
        const first = list[0];
        setCampusId(first?.id ?? '');
        setHostelClusterId(first?.clusters[0]?.id ?? '');
      })
      .catch(() => {
        if (!cancelled) setCampuses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const activeCampus = campuses.find((c) => c.id === campusId) ?? campuses[0];

  const toggleCuisine = (c: Cuisine) => {
    setPreferredCuisines((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      role,
      mode,
      campusId: activeCampus?.id,
      hostelClusterId: activeCampus?.clusters.some((cl) => cl.id === hostelClusterId)
        ? hostelClusterId
        : activeCampus?.clusters[0]?.id,
      campusName,
      campusLocation,
      hostels,
      departments,
      restaurantName,
      restaurantLocation,
      cuisines: preferredCuisines,
      preferredCuisines,
    });

    if (!res.ok || !res.user) {
      setError(res.error ?? 'Registration failed.');
      return;
    }

    if (res.user.role === 'campus_admin') router.push('/admin');
    else if (res.user.role === 'restaurant_partner') router.push('/restaurant');
    else router.push('/');
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-lg space-y-5">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">Create CampusCrave Account</h1>
        <p className="text-xs text-[var(--muted-foreground)]">
          Choose Demo Mode (pre-seeded Amrita Chennai) or Manual Mode (create your own campus).
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Mode Selection */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setMode('demo');
            if (role === 'campus_admin') setRole('student');
          }}
          className={cn(
            'rounded-2xl border p-3.5 text-left transition',
            mode === 'demo'
              ? 'border-[#FC8019] bg-[var(--swiggy-soft)]'
              : 'border-[var(--border)] bg-[var(--card)]'
          )}
        >
          <p className="text-sm font-bold">Demo Mode</p>
          <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
            Pre-seeded Amrita Chennai & demo campuses.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setMode('manual')}
          className={cn(
            'rounded-2xl border p-3.5 text-left transition',
            mode === 'manual'
              ? 'border-emerald-600 bg-emerald-500/10'
              : 'border-[var(--border)] bg-[var(--card)]'
          )}
        >
          <p className="text-sm font-bold">Manual Mode</p>
          <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
            Configure a real campus with zero fake history.
          </p>
        </button>
      </div>

      {/* Role Selection */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'student' as UserRole, label: 'Student', icon: GraduationCap, disabled: false },
          {
            id: 'restaurant_partner' as UserRole,
            label: 'Restaurant',
            icon: Store,
            disabled: false,
          },
          {
            id: 'campus_admin' as UserRole,
            label: 'Campus Admin',
            icon: ShieldCheck,
            disabled: mode === 'demo',
          },
        ].map(({ id, label, icon: Icon, disabled }) => (
          <button
            key={id}
            type="button"
            disabled={disabled}
            onClick={() => setRole(id)}
            className={cn(
              'flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-bold transition disabled:opacity-40',
              role === id
                ? 'border-[#FC8019] bg-[var(--swiggy-soft)] text-[#FC8019]'
                : 'border-[var(--border)] bg-[var(--card)]'
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      {mode === 'demo' && (
        <p className="text-[11px] text-[var(--muted-foreground)]">
          Demo Mode admin accounts are pre-seeded (see login page). Switch to{' '}
          <span className="font-semibold">Manual Mode</span> to register as a Campus Administrator.
        </p>
      )}

      {/* Account Credentials */}
      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <div>
          <label className="text-xs font-semibold">Full Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@campus.edu"
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Password * (min 6 chars)</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a secure password"
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>
      </div>

      {/* Campus Configuration or Selection */}
      {mode === 'manual' && role === 'campus_admin' ? (
        <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
            Configure New Campus (Manual Mode)
          </p>
          <input
            type="text"
            required
            value={campusName}
            onChange={(e) => setCampusName(e.target.value)}
            placeholder="Campus Name (e.g., Anna University Guindy)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
          <input
            type="text"
            required
            value={campusLocation}
            onChange={(e) => setCampusLocation(e.target.value)}
            placeholder="City / Location (e.g., Chennai, Tamil Nadu)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
          <input
            type="text"
            value={hostels}
            onChange={(e) => setHostels(e.target.value)}
            placeholder="Hostels / clusters (comma separated)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
          <input
            type="text"
            value={departments}
            onChange={(e) => setDepartments(e.target.value)}
            placeholder="Departments (comma separated)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <label className="text-xs font-semibold">Select Campus</label>
          {campuses.length === 0 ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              No Manual Mode campuses exist yet. Register as a <strong>Campus Admin</strong> in
              Manual Mode first to create one.
            </p>
          ) : (
            <>
              <select
                value={activeCampus?.id ?? ''}
                onChange={(e) => {
                  setCampusId(e.target.value);
                  const chosen = campuses.find((c) => c.id === e.target.value);
                  setHostelClusterId(chosen?.clusters[0]?.id ?? '');
                }}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
              >
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.location})
                  </option>
                ))}
              </select>

              {activeCampus && activeCampus.clusters.length > 0 && (
                <div>
                  <label className="text-xs font-semibold">Hostel / Delivery Cluster</label>
                  <select
                    value={hostelClusterId}
                    onChange={(e) => setHostelClusterId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
                  >
                    {activeCampus.clusters.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name} · {cl.zone}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Restaurant Partner Fields */}
      {role === 'restaurant_partner' && (
        <div className="space-y-3 rounded-2xl border border-[#FC8019]/30 bg-[var(--swiggy-soft)]/50 p-4">
          <p className="text-xs font-bold text-[#FC8019]">Restaurant Partner Details</p>
          <input
            type="text"
            required
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            placeholder="Restaurant Name *"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
          <input
            type="text"
            value={restaurantLocation}
            onChange={(e) => setRestaurantLocation(e.target.value)}
            placeholder="Restaurant Address / Near Gate"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[#FC8019]"
          />
        </div>
      )}

      {/* Preferred Cuisines */}
      <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <label className="text-xs font-semibold">
          {role === 'restaurant_partner' ? 'Cuisines Offered' : 'Preferred Cuisines'}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {cuisineOptions.slice(0, 8).map((c) => {
            const active = preferredCuisines.includes(c);
            return (
              <button
                type="button"
                key={c}
                onClick={() => toggleCuisine(c)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold transition',
                  active
                    ? 'border-[#FC8019] bg-[#FC8019] text-white'
                    : 'border-[var(--border)] hover:border-[#FC8019]/50'
                )}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSyncing || (mode === 'manual' && role !== 'campus_admin' && campuses.length === 0)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E0531F] py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/20 disabled:opacity-60"
      >
        {isSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
        Create Account
      </button>

      <p className="text-center text-xs text-[var(--muted-foreground)]">
        Already have an account?{' '}
        <Link href="/login" className="font-bold text-[#FC8019] hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
