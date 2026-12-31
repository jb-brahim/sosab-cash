'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { usePeriod } from '@/context/PeriodContext';
import MonthYearPicker from '@/components/MonthYearPicker';
import BrandLogo from '@/components/BrandLogo';

export default function Navbar() {
  const { user } = useAuth();
  const { selectedMonth, selectedYear, setPeriod } = usePeriod();
  const pathname = usePathname();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E8ECE6] bg-[#F6F7F4]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <Link href="/dashboard" className="min-w-0">
          <BrandLogo variant="light" subtitle="Gestion Bancaire Privée" />
        </Link>

        {(pathname === '/dashboard' || pathname === '/transactions') && (
          <div className="shrink-0">
            <MonthYearPicker
              month={selectedMonth}
              year={selectedYear}
              onChange={setPeriod}
            />
          </div>
        )}
      </div>
    </header>
  );
}
