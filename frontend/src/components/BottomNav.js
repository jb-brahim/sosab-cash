'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Home, BarChart2, ScrollText, ReceiptText, Settings } from 'lucide-react';

function BottomNavInner() {
  const pathname = usePathname();
  const { user, isAdmin } = useAuth();

  if (!user) return null;

  const navItems = [
    {
      label: 'Home',
      href: '/dashboard',
      icon: Home,
      active: pathname === '/dashboard',
    },
    {
      label: 'Traites',
      href: '/traites',
      icon: ScrollText,
      active: pathname === '/traites',
    },
    {
      label: 'Journal',
      href: '/transactions',
      icon: ReceiptText,
      active: pathname === '/transactions',
    },
    isAdmin
      ? {
          label: 'Analytics',
          href: '/reports',
          icon: BarChart2,
          active: pathname === '/reports',
        }
      : {
          label: 'Paramètres',
          href: '/settings',
          icon: Settings,
          active: pathname === '/settings',
        },
  ];

  const foundIndex = navItems.findIndex((item) => item.active);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 sm:hidden border-t border-[#E8EEE9] bg-white/95 backdrop-blur-xl px-2 pb-safe shadow-[0_-6px_24px_rgba(22,51,35,0.06)]">
      {/* Subtle top fade so scrolled content never harshly clips at the bar edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 left-0 right-0 h-6 bg-gradient-to-t from-[#F7F8F5] to-transparent"
      />

      <div className="relative grid grid-cols-4 items-center h-[68px] max-w-md mx-auto">
        {/* Smoothly sliding round dark-green circle (contained cleanly inside the bar) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-1/4 h-full flex justify-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.25,0.64,1)]"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        >
          <div className="mt-[6px] w-10 h-10 rounded-full bg-[#163323] shadow-md shadow-[#163323]/30" />
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.active;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative z-10 flex flex-col items-center justify-end h-full pb-[6px] select-none"
            >
              <span
                className={`absolute top-[16px] flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.25,0.64,1)] ${
                  isActive ? 'text-white scale-105' : 'text-[#8A9C91] scale-100'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2px]' : 'stroke-[1.8px]'}`} />
              </span>

              <span
                className={`text-[10px] leading-[14px] tracking-tight transition-colors duration-200 ${
                  isActive ? 'text-[#163323] font-black' : 'text-[#8A9C91] font-medium'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function BottomNav() {
  return (
    <Suspense fallback={null}>
      <BottomNavInner />
    </Suspense>
  );
}
