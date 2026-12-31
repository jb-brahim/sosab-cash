'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  User,
  ShieldCheck,
  EyeOff,
  Eye,
  LogOut,
  Coins,
  Clock,
  CheckCircle2,
  ChevronLeft,
} from 'lucide-react';

export default function SettingsPage() {
  const { user, loading, logout, isAdmin } = useAuth();
  const router = useRouter();
  const [hideBalanceDefault, setHideBalanceDefault] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHideBalanceDefault(localStorage.getItem('hide_balance_default') === 'true');
    }
  }, []);

  function toggleHideBalanceDefault() {
    const next = !hideBalanceDefault;
    setHideBalanceDefault(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('hide_balance_default', String(next));
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#163323] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto sm:max-w-3xl px-4 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-5 animate-page-in">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <button
          onClick={() => router.push('/dashboard')}
          className="w-9 h-9 rounded-full bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] hover:bg-[#EEF3EF] transition shadow-2xs"
          title="Retour"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2px]" />
        </button>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6C7F74]">
            Espace Personnel
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#12231A] tracking-tight">
            Paramètres
          </h2>
        </div>
      </div>

      {/* Profile Card */}
      <div className="rounded-[2rem] bg-[#163323] text-white p-6 shadow-xl shadow-[#163323]/20 flex items-center space-x-4">
        <div className="w-14 h-14 rounded-2xl bg-[#224834] border border-white/15 flex items-center justify-center shrink-0">
          {isAdmin ? (
            <ShieldCheck className="w-7 h-7 text-[#74C69D]" />
          ) : (
            <User className="w-7 h-7 text-[#74C69D]" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-black truncate">{user.fullName || user.username}</h3>
          <p className="text-xs text-[#CBD9CE] font-medium">@{user.username}</p>
          <span className="inline-flex items-center mt-2 text-[10px] font-bold uppercase tracking-wider bg-[#224834] text-[#74C69D] px-2.5 py-0.5 rounded-full border border-white/10">
            {isAdmin ? 'Comptable • Administrateur' : 'Direction • Lecture Seule'}
          </span>
        </div>
      </div>

      {/* Display Preferences */}
      <div className="bg-white border border-[#E3ECE5] rounded-3xl overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-[#F0F4F1]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C7F74]">
            Préférences d'affichage
          </h3>
        </div>

        <div className="divide-y divide-[#F0F4F1]">
          {/* Privacy Mode Toggle */}
          <div className="p-4 sm:p-5 flex items-center justify-between">
            <div className="flex items-center space-x-3 pr-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EEF3EF] text-[#163323] flex items-center justify-center shrink-0">
                {hideBalanceDefault ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-[#12231A]">Masquer les soldes par défaut</p>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  Cache les montants à l'ouverture du tableau de bord
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={hideBalanceDefault}
              onClick={toggleHideBalanceDefault}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                hideBalanceDefault ? 'bg-[#163323]' : 'bg-[#DEE8E1]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 mt-1 ${
                  hideBalanceDefault ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Currency Info */}
          <div className="p-4 sm:p-5 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EEF3EF] text-[#163323] flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#12231A]">Devise principale</p>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  Précision comptable en millimes (3 décimales)
                </p>
              </div>
            </div>
            <span className="text-xs font-extrabold text-[#163323] bg-[#EEF3EF] px-3 py-1 rounded-full">
              TND
            </span>
          </div>
        </div>
      </div>

      {/* Session & Security Info */}
      <div className="bg-white border border-[#E3ECE5] rounded-3xl overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-[#F0F4F1]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C7F74]">
            Sécurité & Session
          </h3>
        </div>

        <div className="divide-y divide-[#F0F4F1]">
          <div className="p-4 sm:p-5 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-[#E8F4EC] text-[#1D4330] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#12231A]">Statut du compte</p>
                <p className="text-[11px] text-[#6C7F74] font-medium">Connexion JWT sécurisée</p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#1D4330] bg-[#E8F4EC] px-2.5 py-0.5 rounded-full">
              Actif
            </span>
          </div>

          {user.lastLogin && (
            <div className="p-4 sm:p-5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-[#EEF3EF] text-[#163323] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#12231A]">Dernière connexion</p>
                  <p className="text-[11px] text-[#6C7F74] font-medium">
                    {new Date(user.lastLogin).toLocaleString('fr-TN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Logout Button */}
      <button
        onClick={logout}
        className="w-full py-3.5 px-4 rounded-2xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 font-extrabold text-sm shadow-2xs transition flex items-center justify-center space-x-2 active:scale-98"
      >
        <LogOut className="w-4 h-4 stroke-[2.2px]" />
        <span>Se déconnecter</span>
      </button>
    </div>
  );
}
