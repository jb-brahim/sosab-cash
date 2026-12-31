'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import BottomNav from '@/components/BottomNav';
import AdminSidebar from '@/components/AdminSidebar';

export default function AppShell({ children }) {
  const { user, isAdmin } = useAuth();
  const pathname = usePathname();

  // Login screen has no chrome
  if (!user || pathname === '/login') {
    return <main className="flex-1">{children}</main>;
  }

  // Accountant (Admin) -> Dedicated PC Desktop Workstation with persistent sidebar
  if (isAdmin) {
    return (
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F7F4]">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
          {/* Show mobile navbar only below lg breakpoint for admin */}
          <div className="lg:hidden">
            <Navbar />
          </div>
          <main className="flex-1 pb-28 lg:pb-10">{children}</main>
          <div className="lg:hidden">
            <BottomNav />
          </div>
        </div>
      </div>
    );
  }

  // Boss (Viewer) -> Untouched clean phone-first layout
  return (
    <>
      <Navbar />
      <main className="flex-1 pb-28 sm:pb-12">{children}</main>
      <BottomNav />
    </>
  );
}
