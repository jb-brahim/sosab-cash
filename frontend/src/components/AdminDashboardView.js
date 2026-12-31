'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePeriod } from '@/context/PeriodContext';
import MoneyDisplay from '@/components/MoneyDisplay';
import MonthYearPicker, { MONTHS_FR } from '@/components/MonthYearPicker';
import CashFlowTrendChart from '@/components/CashFlowTrendChart';
import AccountantNotesSection from '@/components/AccountantNotesSection';
import NewTransactionModal from '@/components/NewTransactionModal';
import NewTransferModal from '@/components/NewTransferModal';
import {
  Plus,
  ArrowRightLeft,
  RefreshCw,
  Building,
  ScrollText,
  ArrowDownLeft,
  ArrowUpRight,
  GitCompare,
  BarChart2,
  ChevronRight,
  Wallet,
} from 'lucide-react';

export default function AdminDashboardView() {
  const router = useRouter();
  const { selectedMonth, selectedYear, setPeriod } = usePeriod();

  const [summary, setSummary] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [traiteSummary, setTraiteSummary] = useState({ totalPayable: 0, pendingCount: 0 });
  const [loading, setLoading] = useState(true);

  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, [selectedMonth, selectedYear]);

  async function fetchAllData() {
    setLoading(true);
    try {
      const [sumRes, chartRes, accRes, traitesRes] = await Promise.all([
        api.getDashboardSummary({ month: selectedMonth, year: selectedYear }),
        api.getMonthlyChart({ year: selectedYear }),
        api.getAccounts(),
        api.getTraites({ status: 'pending' }),
      ]);

      if (sumRes.success) setSummary(sumRes.data);
      if (chartRes.success) setChartData(chartRes.data?.months || []);
      if (accRes.success) setAccounts(accRes.data || []);
      if (traitesRes.success && traitesRes.data?.summary) {
        setTraiteSummary(traitesRes.data.summary);
      }
    } catch (err) {
      console.error('Error loading admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  const isFullYear = selectedMonth === 'all';
  const monthName = MONTHS_FR.find((m) => m.num === selectedMonth)?.name || '';
  const periodLabel = isFullYear ? `Année ${selectedYear}` : `${monthName} ${selectedYear}`;

  const summaryAccounts = summary?.balances?.accounts || [];
  const periodIncome = summary?.currentMonth?.income || 0;
  const periodExpenses = summary?.currentMonth?.expenses || 0;
  const periodNet = periodIncome - periodExpenses;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 space-y-6 animate-page-in">
      {/* 1. DESKTOP TOP WORKSPACE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6C7F74]">
            Poste de Gestion Comptable
          </span>
          <h2 className="text-2xl font-black text-[#12231A] tracking-tight">
            Tableau de bord • {periodLabel}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <MonthYearPicker
            month={selectedMonth}
            year={selectedYear}
            onChange={setPeriod}
          />

          <button
            type="button"
            onClick={() => setShowTransactionModal(true)}
            className="inline-flex items-center gap-1.5 bg-[#173E2B] hover:bg-[#112E20] active:scale-97 text-white text-xs font-extrabold px-4 py-2.5 rounded-full shadow-md shadow-[#173E2B]/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5px]" />
            <span>Nouvelle opération</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTransferModal(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#EEF3EF] border border-[#D4E4D9] text-[#173E2B] text-xs font-extrabold px-4 py-2.5 rounded-full shadow-2xs transition cursor-pointer"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 stroke-[2.3px]" />
            <span>Virement interne</span>
          </button>

          <button
            type="button"
            onClick={fetchAllData}
            title="Actualiser"
            className="w-9 h-9 rounded-full bg-white border border-[#E3ECE5] hover:bg-[#EEF3EF] text-[#173E2B] flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. TOP 4-COLUMN KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Consolidated Total Balance */}
        <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1C4932] via-[#133424] to-[#0A1E14] text-white p-5 shadow-lg shadow-[#133424]/25 border border-white/10 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#95D5B2]">
              Trésorerie Totale
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-[#8CD4AE]">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div>
            <MoneyDisplay
              millimes={summary?.balances?.totalBalance || 0}
              size="lg"
              className="text-white"
              currencyClass="text-xs text-[#74C69D] font-extrabold ml-1"
            />
            <p className="text-[11px] text-[#B7D3C3] font-medium mt-1">
              {summaryAccounts.map((a) => a.accountName).join(' + ') || 'Tous comptes'} ({periodLabel})
            </p>
          </div>
        </div>

        {/* KPI 2+: Individual Bank Accounts */}
        {summaryAccounts.map((acc, idx) => (
          <div
            key={acc.accountId}
            className="rounded-[1.5rem] bg-white border border-[#E3ECE5] p-5 shadow-2xs flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    idx === 0
                      ? 'bg-[#173E2B] text-[#8CD4AE]'
                      : 'bg-[#EEF3EF] text-[#173E2B]'
                  }`}
                >
                  <Building className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold text-[#12231A]">{acc.accountName}</span>
              </div>
              <span className="text-[10px] font-bold text-[#6C7F74] bg-[#F6F7F4] border border-[#E8EEE9] px-2 py-0.5 rounded-full">
                {acc.bankName || 'Banque'}
              </span>
            </div>

            <div>
              <MoneyDisplay
                millimes={acc.balance || 0}
                size="lg"
                className="text-[#12231A]"
                currencyClass="text-xs text-[#6C7F74] font-bold ml-1"
              />
              <p className="text-[11px] text-[#7C9084] font-medium mt-1">
                Solde au {periodLabel}
              </p>
            </div>
          </div>
        ))}

        {/* KPI 4: Pending Traites à Payer */}
        <button
          type="button"
          onClick={() => router.push('/traites')}
          className="group text-left rounded-[1.5rem] bg-gradient-to-br from-white via-[#FCF8F5] to-[#F5E9E2] border border-[#E8D5CA] hover:border-[#D3B19F] p-5 shadow-2xs transition flex flex-col justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#8C3E2B]">
              Traites à payer
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#9A4632] text-[#FDEEE7] flex items-center justify-center">
              <ScrollText className="w-4 h-4" />
            </div>
          </div>
          <div>
            <MoneyDisplay
              millimes={traiteSummary.totalPayable > 0 ? -traiteSummary.totalPayable : 0}
              size="lg"
              className="text-[#6E2C1E]"
              currencyClass="text-xs text-[#915E50] font-extrabold ml-1"
            />
            <p className="text-[11px] text-[#8C3E2B] font-semibold mt-1 flex items-center gap-1">
              <span>{traiteSummary.pendingCount} échéances en attente</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </p>
          </div>
        </button>
      </div>

      {/* 3. MAIN 2-COLUMN WORKSPACE (Left 2/3: Flow + Chart + Operations Table | Right 1/3: Boss Notes + Shortcuts) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* LEFT COLUMN (2/3) */}
        <div className="xl:col-span-2 space-y-6">
          {/* Period Cash Flow + Annual Chart */}
          <div className="bg-white border border-[#E3ECE5] rounded-[1.75rem] p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#12231A]">
                  Flux Financiers & Tendance {selectedYear}
                </h3>
                <p className="text-xs text-[#6C7F74] font-medium">
                  Hors virements internes • Période active : {periodLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push('/reports')}
                className="text-xs font-bold text-[#173E2B] hover:underline self-start sm:self-auto"
              >
                Voir rapports complets →
              </button>
            </div>

            {/* 3 Mini Period Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#F4FAF6] border border-[#D4E4D9] p-3.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1C4D35] block mb-1">
                  Entrées (Crédit)
                </span>
                <MoneyDisplay
                  millimes={periodIncome}
                  size="sm"
                  showSign
                  className="text-[#133424]"
                />
              </div>

              <div className="rounded-2xl bg-[#FCF6F2] border border-[#E8D5CA] p-3.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C3E2B] block mb-1">
                  Sorties (Débit)
                </span>
                <MoneyDisplay
                  millimes={-periodExpenses}
                  size="sm"
                  className="text-[#6E2C1E]"
                />
              </div>

              <div className="rounded-2xl bg-[#F6F7F4] border border-[#E3ECE5] p-3.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A6E62] block mb-1">
                  Flux Net
                </span>
                <MoneyDisplay
                  millimes={periodNet}
                  size="sm"
                  showSign
                  className={periodNet >= 0 ? 'text-[#133424]' : 'text-[#9A4632]'}
                />
              </div>
            </div>

            <CashFlowTrendChart data={chartData} />
          </div>

          {/* Desktop Accounting Table: Recent Operations */}
          <div className="bg-white border border-[#E3ECE5] rounded-[1.75rem] overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-[#F1F4F1] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-[#12231A]">
                  Dernières écritures ({periodLabel})
                </h3>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  Opérations enregistrées sur vos comptes bancaires
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push('/transactions')}
                className="text-xs font-bold text-[#173E2B] hover:underline"
              >
                Ouvrir le Journal →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F9FAF8] border-b border-[#F0F3EF] text-[10px] font-extrabold uppercase tracking-wider text-[#6C7F74]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Description / Réf.</th>
                    <th className="py-3 px-4">Compte</th>
                    <th className="py-3 px-4">Catégorie</th>
                    <th className="py-3 px-5 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F5F2] text-xs">
                  {!summary?.recentTransactions?.length ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#8A9C91] font-medium">
                        Aucune écriture pour {periodLabel}
                      </td>
                    </tr>
                  ) : (
                    summary.recentTransactions.map((tx) => {
                      const isIncome = tx.type === 'income';
                      const isTransfer = tx.type === 'transfer';
                      const isCredit =
                        isIncome || (isTransfer && tx.transferDirection === 'incoming');
                      const signedAmount = isCredit ? tx.amount : -tx.amount;

                      return (
                        <tr
                          key={tx._id}
                          className={`transition ${
                            isTransfer
                              ? 'hover:bg-[#FAFBF9]'
                              : isCredit
                              ? 'bg-[#F4FBF6] hover:bg-[#E7F7ED]'
                              : 'bg-[#FFF7F7] hover:bg-[#FDECEC]'
                          }`}
                        >
                          <td className="py-3.5 px-5 text-[#6C7F74] font-medium whitespace-nowrap">
                            {new Date(tx.date).toLocaleDateString('fr-TN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3.5 px-4 max-w-[260px]">
                            <p className="font-bold text-[#12231A] truncate">{tx.description}</p>
                            {tx.reference && (
                              <span className="text-[10px] text-[#8A9C91] font-mono">
                                Réf: {tx.reference}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="text-[11px] font-bold text-[#173E2B] bg-white/80 border border-[#DEE8E1] px-2.5 py-0.5 rounded-full">
                              {tx.accountId?.name}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#6C7F74] font-medium whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              {isTransfer ? (
                                <ArrowRightLeft className="w-3 h-3 text-[#173E2B]" />
                              ) : isIncome ? (
                                <ArrowDownLeft className="w-3 h-3 text-[#15803D]" />
                              ) : (
                                <ArrowUpRight className="w-3 h-3 text-[#B91C1C]" />
                              )}
                              {tx.category?.name || 'Virement Interne'}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <MoneyDisplay
                              millimes={signedAmount}
                              size="xs"
                              showSign
                              className={isCredit ? 'text-[#15803D]' : 'text-[#B91C1C]'}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (1/3) */}
        <div className="space-y-6">
          {/* Boss Briefs & Traite Alerts */}
          <AccountantNotesSection accounts={accounts} />

          {/* Quick Accounting Tools */}
          <div className="bg-white border border-[#E3ECE5] rounded-[1.75rem] p-5 shadow-2xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6C7F74]">
              Outils Comptables
            </h3>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => router.push('/reconciliations')}
                className="w-full p-3.5 rounded-2xl bg-[#F6F7F4] hover:bg-[#EEF3EF] border border-[#E8EEE9] flex items-center justify-between transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#173E2B] text-[#8CD4AE] flex items-center justify-center">
                    <GitCompare className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-extrabold text-[#12231A]">
                      Rapprochement bancaire
                    </p>
                    <p className="text-[10px] text-[#6C7F74]">
                      Comparer avec l'extrait officiel
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8A9C91]" />
              </button>

              <button
                type="button"
                onClick={() => router.push('/traites')}
                className="w-full p-3.5 rounded-2xl bg-[#F6F7F4] hover:bg-[#F5E9E2]/60 border border-[#E8EEE9] flex items-center justify-between transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#9A4632] text-[#FDEEE7] flex items-center justify-center">
                    <ScrollText className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-extrabold text-[#12231A]">
                      Échéancier des Traites
                    </p>
                    <p className="text-[10px] text-[#6C7F74]">
                      Ajouter ou valider les paiements
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8A9C91]" />
              </button>

              <button
                type="button"
                onClick={() => router.push('/reports')}
                className="w-full p-3.5 rounded-2xl bg-[#F6F7F4] hover:bg-[#EEF3EF] border border-[#E8EEE9] flex items-center justify-between transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF3EF] text-[#173E2B] flex items-center justify-center">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-extrabold text-[#12231A]">
                      Analytics & Synthèse
                    </p>
                    <p className="text-[10px] text-[#6C7F74]">
                      Répartition par catégorie
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8A9C91]" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <NewTransactionModal
        isOpen={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
        onSuccess={() => {
          setShowTransactionModal(false);
          fetchAllData();
        }}
      />
      <NewTransferModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onSuccess={() => {
          setShowTransferModal(false);
          fetchAllData();
        }}
      />
    </div>
  );
}
