import type { Cuisine } from '@/types';

/**
 * Pure UI badge styling helper for cuisine pills.
 * Contains no hardcoded demand or business data.
 */
export const getCuisineColor = (cuisine: Cuisine): string => {
  const colors: Partial<Record<Cuisine, string>> = {
    'North Indian': 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
    'South Indian': 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200',
    Chinese: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
    Italian: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
    Mexican: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
    Thai: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
    Japanese: 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200',
    Continental: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
    Biryani: 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200',
    'Fast Food': 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200',
    Desserts: 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200',
    Beverages: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-200',
    Healthy: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200',
    'Street Food': 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
  };
  return colors[cuisine] || 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200';
};
