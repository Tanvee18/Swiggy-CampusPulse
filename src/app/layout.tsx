import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'Swiggy CampusCrave — Demand Intelligence & Smart Meal Windows',
  description:
    'Transparent campus food demand intelligence and coordinated Smart Meal Windows for students, restaurants, and campus administrators.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
        <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
