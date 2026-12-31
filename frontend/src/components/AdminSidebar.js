'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import {
  LayoutDashboard,
  ReceiptText,
  ScrollText,
  BarChart2,
  GitCompare,
  Settings,
  LogOut,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export default function AdminSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) return null;

  const navItems = [
    { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Journal des opérations', href: '/transactions', icon: ReceiptText },
    { label: 'Traites à payer', href: '/traites', icon: ScrollText },
    { label: 'Rapports & Analytics', href: '/reports', icon: BarChart2 },
    { label: 'Rapprochement', href: '/reconciliations', icon: GitCompare },
    { label: 'Comptes & Accès', href: '/manage', icon: Building2 },
    { label: 'Paramètres', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#122C1F] text-white border-r border-white/10 z-40 select-none">
      {/* Brand Header */}
      <div className="px-5 h-18 flex items-center border-b border-white/10">
        <BrandLogo variant="dark" subtitle="Espace Comptable" />
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7DA48E]/70">
          Navigation
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-white text-[#122C1F] shadow-md shadow-black/20'
                  : 'text-[#C5DBD0] hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#122C1F] stroke-[2.4px]' : 'text-[#8CD4AE] stroke-[1.9px]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom User Card + Sign Out */}
      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-white/[0.06] border border-white/10">
          <div className="w-8 h-8 rounded-xl bg-[#1F5038] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#8CD4AE]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-white truncate">
              {user.fullName || user.username}
            </p>
            <p className="text-[10px] text-[#8EB39D] font-medium truncate">
              Administrateur
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-bold text-[#F3B5A8] hover:bg-[#9A4632]/30 hover:text-white transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Se déconnecter</span>
        </button>
      </div>
    </aside>
  );
}
