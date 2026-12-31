'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { usePeriod } from '@/context/PeriodContext';
import { api } from '@/lib/api';
import MoneyDisplay from '@/components/MoneyDisplay';
import { MONTHS_FR } from '@/components/MonthYearPicker';
import AccountantNotesSection from '@/components/AccountantNotesSection';
import AdminDashboardView from '@/components/AdminDashboardView';
import NewTransactionModal from '@/components/NewTransactionModal';
import NewTransferModal from '@/components/NewTransferModal';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  Calendar,
  Plus,
  Send,
  RefreshCw,
  Building,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  EyeOff,
  ChevronRight,
  Search,
  Bell,
  BarChart2,
  MoreHorizontal,
  CreditCard,
  SlidersHorizontal,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const { selectedMonth, selectedYear } = usePeriod();
  const router = useRouter();

  const [summary, setSummary] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loading, setLoading] = useState(true);
  const [showBalance, setShowBalance] = useState(true);

  // Modals for Comptable
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('hide_balance_default') === 'true') {
      setShowBalance(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadAccounts();
    }
  }, [user]);

  useEffect(() => {
    if (user && selectedAccountId) {
      fetchDashboardData(selectedAccountId);
    }
  }, [user, selectedMonth, selectedYear, selectedAccountId]);

  async function loadAccounts() {
    try {
      const res = await api.getAccounts();
      if (res.success && res.data.length > 0) {
        setAccounts(res.data);
        setSelectedAccountId((prev) => prev || res.data[0]._id);
      }
    } catch (err) {
      console.error('Error fetching accounts:', err);
    }
  }

  async function fetchDashboardData(accountIdParam = selectedAccountId) {
    if (!accountIdParam) return;
    setLoading(true);
    try {
      const sumRes = await api.getDashboardSummary({
        month: selectedMonth,
        year: selectedYear,
        accountId: accountIdParam,
      });

      if (sumRes.success) setSummary(sumRes.data);
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || (!user && loading)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#163323] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Dedicated PC Desktop Workstation for the Accountant (Admin)
  if (isAdmin) {
    return <AdminDashboardView />;
  }

  const isFullYear = selectedMonth === 'all';
  const selectedMonthName =
    MONTHS_FR.find((m) => m.num === selectedMonth)?.name || '';
  const selectedPeriodLabel = isFullYear
    ? `Année ${selectedYear}`
    : `${selectedMonthName} ${selectedYear}`;

  const summaryAccounts = summary?.balances?.accounts || [];
  const activeAccount =
    summaryAccounts.find((a) => String(a.accountId) === String(selectedAccountId)) ||
    summaryAccounts[0] ||
    null;
  const fallbackAccount =
    accounts.find((a) => String(a._id) === String(selectedAccountId)) || accounts[0] || null;
  const activeAccountLabel =
    activeAccount?.accountName ||
    fallbackAccount?.name ||
    activeAccount?.bankName ||
    fallbackAccount?.bankName ||
    'Compte';
  const activeAccountBank =
    activeAccount?.bankName || fallbackAccount?.bankName || '';
  const activeAccountBalance =
    activeAccount?.balance ?? fallbackAccount?.calculatedBalance ?? 0;
  const activeAccountIndex = Math.max(
    0,
    accounts.findIndex((a) => String(a._id) === String(selectedAccountId))
  );

  const periodCredit = summary?.currentMonth?.credit ?? summary?.currentMonth?.income ?? 0;
  const periodDebit = summary?.currentMonth?.debit ?? summary?.currentMonth?.expenses ?? 0;
  const periodNet = periodCredit - periodDebit;
  const totalVolume = periodCredit + periodDebit;
  const creditPercent = totalVolume > 0 ? Math.round((periodCredit / totalVolume) * 100) : 50;
  const debitPercent = totalVolume > 0 ? 100 - creditPercent : 50;

  return (
    <div className="max-w-md mx-auto sm:max-w-4xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 animate-page-in">
      {/* 1. LUXURY PRIVATE-BANK BALANCE CARD WITH GLIDING ACCOUNT SWITCHER */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#1C4932] via-[#133424] to-[#0A1E14] text-white p-5 sm:p-7 shadow-[0_18px_45px_-12px_rgba(16,44,30,0.45)] border border-white/10">
        {/* Ambient lighting accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-14 w-52 h-52 rounded-full bg-[#52B788]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 w-48 h-48 rounded-full bg-[#2D6A4F]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-5 w-24 h-24 rounded-full border border-white/[0.06]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-8 right-9 w-16 h-16 rounded-full border border-white/[0.05]"
        />

        <div className="relative z-10 space-y-5">
          {/* Top Row: Gliding Account Switcher + Period Tag */}
          <div className="flex items-center justify-between gap-2">
            {accounts.length > 0 ? (
              <div
                className="relative inline-grid bg-black/25 backdrop-blur-md p-1 rounded-full border border-white/10"
                style={{
                  gridTemplateColumns: `repeat(${accounts.length}, minmax(84px, 1fr))`,
                }}
              >
                {/* Gliding white active pill */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.34,1.25,0.64,1)]"
                  style={{
                    width: `calc(${100 / accounts.length}% - ${8 / accounts.length}px)`,
                    transform: `translateX(${activeAccountIndex * 100}%)`,
                  }}
                />
                {accounts.map((acc) => {
                  const isSelected = String(acc._id) === String(selectedAccountId);
                  return (
                    <button
                      key={acc._id}
                      type="button"
                      onClick={() => setSelectedAccountId(acc._id)}
                      className={`relative z-10 px-3 py-1.5 rounded-full text-xs font-extrabold transition-colors duration-200 truncate ${
                        isSelected ? 'text-[#133424]' : 'text-[#CBE0D3] hover:text-white'
                      }`}
                    >
                      {acc.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="text-xs font-bold text-[#CBE0D3]">{activeAccountLabel}</span>
            )}

            <span className="text-[11px] font-bold text-[#D7EAE0] bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 whitespace-nowrap">
              {selectedPeriodLabel}
            </span>
          </div>

          {/* Centerpiece: Label + Crisp Hero Balance (tap balance to hide/show) */}
          <div
            onClick={() => setShowBalance(!showBalance)}
            className="pt-1 pb-1 cursor-pointer select-none"
            title="Cliquer pour masquer/afficher le solde"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#95D5B2]/80 mb-1.5">
              Solde disponible{activeAccountBank ? ` • ${activeAccountBank}` : ''}
            </p>
            {showBalance ? (
              <MoneyDisplay
                millimes={activeAccountBalance}
                size="xl"
                className="text-white"
                currencyClass="text-sm sm:text-base text-[#74C69D] font-extrabold ml-1.5"
              />
            ) : (
              <span className="text-3xl sm:text-4xl font-black tracking-widest text-white/45">
                •••••••• TND
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. FOUR QUICK ACTION BUTTONS (Comptable / Admin only) */}
      {isAdmin && (
        <div className="grid grid-cols-4 gap-2 text-center pt-1">
          {/* Button 1: Add Money / Saisir */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => setShowTransactionModal(true)}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] shadow-xs hover:bg-[#EEF3EF] active:scale-95 transition-all"
            >
              <Plus className="w-5 h-5 stroke-[2.5px]" />
            </button>
            <span className="text-[11px] font-bold text-[#12231A] mt-1.5">Saisir</span>
          </div>

          {/* Button 2: Send / Virement */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => setShowTransferModal(true)}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] shadow-xs hover:bg-[#EEF3EF] active:scale-95 transition-all"
            >
              <Send className="w-5 h-5 stroke-[2.2px] -rotate-45" />
            </button>
            <span className="text-[11px] font-bold text-[#12231A] mt-1.5">Virement</span>
          </div>

          {/* Button 3: Convert / Rapprochement */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => router.push('/reconciliations')}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] shadow-xs hover:bg-[#EEF3EF] active:scale-95 transition-all"
            >
              <ArrowRightLeft className="w-5 h-5 stroke-[2.2px]" />
            </button>
            <span className="text-[11px] font-bold text-[#12231A] mt-1.5">Rapprochement</span>
          </div>

          {/* Button 4: More / Rapports */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => router.push('/reports')}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] shadow-xs hover:bg-[#EEF3EF] active:scale-95 transition-all"
            >
              <MoreHorizontal className="w-5 h-5 stroke-[2.5px]" />
            </button>
            <span className="text-[11px] font-bold text-[#12231A] mt-1.5">Rapports</span>
          </div>
        </div>
      )}

      {/* 4. CRÉDIT & DÉBIT HERO KPI CARDS (Harmonized Pine & Terracotta Palette) */}
      <div className="grid grid-cols-2 gap-3.5">
        {/* Crédit (Entrées / In) — Botanical Sage & Deep Pine */}
        <button
          type="button"
          onClick={() =>
            router.push(
              `/transactions?type=income${selectedAccountId ? `&accountId=${selectedAccountId}` : ''}`
            )
          }
          className="group relative overflow-hidden bg-gradient-to-br from-white via-[#F6FAF7] to-[#E9F2EC] border border-[#D4E4D9] hover:border-[#A7C8B3] rounded-[1.75rem] p-4 sm:p-5 shadow-[0_8px_24px_-8px_rgba(19,52,36,0.10)] active:scale-[0.98] transition-all text-left flex flex-col justify-between gap-4 cursor-pointer"
        >
          {/* Subtle decorative corner glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-[#2D6A4F]/10 blur-xl"
          />

          <div className="relative z-10 flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-2xl bg-[#173E2B] text-[#8CD4AE] flex items-center justify-center shadow-md shadow-[#173E2B]/20 shrink-0">
              <ArrowDownLeft className="w-5 h-5 stroke-[2.5px]" />
            </div>
            <ChevronRight className="w-4 h-4 text-[#7F9B8B] group-hover:text-[#173E2B] group-hover:translate-x-0.5 transition-all" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#1C4D35]">
                Crédit
              </span>
              <span className="text-[10px] font-semibold text-[#698575]">Entrées</span>
            </div>

            {showBalance ? (
              <MoneyDisplay
                millimes={periodCredit}
                size="md"
                showSign
                className="text-[#133424]"
                decimalClass="text-[11px] sm:text-xs font-bold opacity-55"
                currencyClass="text-[9px] sm:text-[10px] text-[#4C705C] font-extrabold ml-1"
              />
            ) : (
              <span className="text-base font-black text-[#8A9C91]">••••• TND</span>
            )}
          </div>
        </button>

        {/* Débit (Sorties / Out) — Warm Linen & Burnished Terracotta */}
        <button
          type="button"
          onClick={() =>
            router.push(
              `/transactions?type=expense${selectedAccountId ? `&accountId=${selectedAccountId}` : ''}`
            )
          }
          className="group relative overflow-hidden bg-gradient-to-br from-white via-[#FCF8F5] to-[#F5E9E2] border border-[#E8D5CA] hover:border-[#D3B19F] rounded-[1.75rem] p-4 sm:p-5 shadow-[0_8px_24px_-8px_rgba(143,63,43,0.10)] active:scale-[0.98] transition-all text-left flex flex-col justify-between gap-4 cursor-pointer"
        >
          {/* Subtle decorative corner glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-[#9A4632]/10 blur-xl"
          />

          <div className="relative z-10 flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-2xl bg-[#9A4632] text-[#FDEEE7] flex items-center justify-center shadow-md shadow-[#9A4632]/20 shrink-0">
              <ArrowUpRight className="w-5 h-5 stroke-[2.5px]" />
            </div>
            <ChevronRight className="w-4 h-4 text-[#B08C7E] group-hover:text-[#9A4632] group-hover:translate-x-0.5 transition-all" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#8C3E2B]">
                Débit
              </span>
              <span className="text-[10px] font-semibold text-[#9C786B]">Sorties</span>
            </div>

            {showBalance ? (
              <MoneyDisplay
                millimes={-periodDebit}
                size="md"
                className="text-[#6E2C1E]"
                decimalClass="text-[11px] sm:text-xs font-bold opacity-55"
                currencyClass="text-[9px] sm:text-[10px] text-[#915E50] font-extrabold ml-1"
              />
            ) : (
              <span className="text-base font-black text-[#8A9C91]">••••• TND</span>
            )}
          </div>
        </button>
      </div>

      {/* 5. ACCOUNTANT NOTES & REPORTS FOR BOSS */}
      <AccountantNotesSection accounts={accounts} />

      {/* Modals for Comptroller */}
      {isAdmin && (
        <>
          <NewTransactionModal
            isOpen={showTransactionModal}
            onClose={() => setShowTransactionModal(false)}
            onSuccess={() => {
              setShowTransactionModal(false);
              fetchDashboardData();
            }}
          />
          <NewTransferModal
            isOpen={showTransferModal}
            onClose={() => setShowTransferModal(false)}
            onSuccess={() => {
              setShowTransferModal(false);
              fetchDashboardData();
            }}
          />
        </>
      )}
    </div>
  );
}
