'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { usePeriod } from '@/context/PeriodContext';
import MoneyDisplay from '@/components/MoneyDisplay';
import MonthYearPicker, { MONTHS_FR } from '@/components/MonthYearPicker';
import NewTransactionModal from '@/components/NewTransactionModal';
import NewTransferModal from '@/components/NewTransferModal';
import {
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Ban,
  X,
  Plus,
  FileText,
  Building,
  Calendar,
  Tag,
  Hash,
  ArrowUpDown,
  ChevronDown,
} from 'lucide-react';

function TransactionsPageContent() {
  const { isAdmin } = useAuth();
  const { selectedMonth, selectedYear, setPeriod } = usePeriod();
  const searchParams = useSearchParams();
  const urlType = searchParams.get('type') || '';
  const urlAccount = searchParams.get('accountId') || '';

  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState(urlType);
  const [selectedAccount, setSelectedAccount] = useState(urlAccount);
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' (récent -> ancien) | 'asc' (ancien -> récent)
  const [dateMode, setDateMode] = useState('all'); // 'all' | 'single' | 'range'
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Date Picker Modal Draft State
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [draftMode, setDraftMode] = useState('single'); // 'single' | 'range'
  const [draftSingleDate, setDraftSingleDate] = useState('');
  const [draftRangeStart, setDraftRangeStart] = useState('');
  const [draftRangeEnd, setDraftRangeEnd] = useState('');

  // Detail, Add & Voiding Modals
  const [selectedTx, setSelectedTx] = useState(null);
  const [showAddTxModal, setShowAddTxModal] = useState(false);
  const [showAddTransferModal, setShowAddTransferModal] = useState(false);
  const [voidingTx, setVoidingTx] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState('');

  const isTransfersTab = urlType === 'transfer';

  useEffect(() => {
    setSelectedType(urlType);
    setSelectedAccount(urlAccount);
    setPage(1);
  }, [urlType, urlAccount]);

  // When top period picker changes, reset custom day/range override & page
  useEffect(() => {
    setDateMode('all');
    setAppliedStartDate('');
    setAppliedEndDate('');
    setPage(1);
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [
    search,
    selectedType,
    selectedAccount,
    sortOrder,
    dateMode,
    appliedStartDate,
    appliedEndDate,
    selectedMonth,
    selectedYear,
    page,
  ]);

  async function loadLookups() {
    try {
      const accRes = await api.getAccounts();
      if (accRes.success) setAccounts(accRes.data);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadTransactions() {
    setLoading(true);
    try {
      const params = { page, limit: 25, sortBy: 'date', sortOrder };
      if (search) params.search = search;
      if (selectedType) params.type = selectedType;
      if (selectedAccount) params.accountId = selectedAccount;

      if (dateMode !== 'all' && (appliedStartDate || appliedEndDate)) {
        if (appliedStartDate) params.startDate = appliedStartDate;
        if (appliedEndDate) params.endDate = appliedEndDate;
      } else if (selectedMonth === 'all') {
        params.startDate = `${selectedYear}-01-01`;
        params.endDate = `${selectedYear}-12-31`;
      } else {
        params.month = selectedMonth;
        params.year = selectedYear;
      }

      const res = await api.getTransactions(params);
      if (res.success) {
        setTransactions(res.data);
        if (res.meta) {
          setTotalPages(res.meta.totalPages || 1);
          setTotalRecords(res.meta.totalRecords ?? res.data.length);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openDateModal() {
    if (dateMode === 'single') {
      setDraftMode('single');
      setDraftSingleDate(appliedStartDate);
    } else if (dateMode === 'range') {
      setDraftMode('range');
      setDraftRangeStart(appliedStartDate);
      setDraftRangeEnd(appliedEndDate);
    } else {
      setDraftMode('single');
    }
    setDateModalOpen(true);
  }

  function handleApplyDateFilter(e) {
    e.preventDefault();
    if (draftMode === 'single') {
      if (!draftSingleDate) return;
      setDateMode('single');
      setAppliedStartDate(draftSingleDate);
      setAppliedEndDate(draftSingleDate);
    } else {
      if (!draftRangeStart && !draftRangeEnd) return;
      const start = draftRangeStart || draftRangeEnd;
      const end = draftRangeEnd || draftRangeStart;
      // Ensure start <= end
      const orderedStart = start <= end ? start : end;
      const orderedEnd = start <= end ? end : start;
      setDateMode('range');
      setAppliedStartDate(orderedStart);
      setAppliedEndDate(orderedEnd);
    }
    setPage(1);
    setDateModalOpen(false);
  }

  function handleClearDateFilter(e) {
    if (e) e.stopPropagation();
    setDateMode('all');
    setAppliedStartDate('');
    setAppliedEndDate('');
    setDraftSingleDate('');
    setDraftRangeStart('');
    setDraftRangeEnd('');
    setPage(1);
    setDateModalOpen(false);
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('fr-TN', {
      day: '2-digit',
      month: 'short',
    });
  }

  const activePeriodLabel =
    selectedMonth === 'all'
      ? `Année ${selectedYear}`
      : `${MONTHS_FR.find((m) => m.num === selectedMonth)?.name || ''} ${selectedYear}`;

  const dateFilterLabel =
    dateMode === 'single' && appliedStartDate
      ? formatShortDate(appliedStartDate)
      : dateMode === 'range' && appliedStartDate
      ? `${formatShortDate(appliedStartDate)} → ${formatShortDate(appliedEndDate)}`
      : 'Jour / Plage';

  async function handleConfirmVoid(e) {
    e.preventDefault();
    if (!voidReason.trim()) return;

    try {
      if (voidingTx.type === 'transfer' && voidingTx.transferId) {
        await api.voidTransfer(voidingTx.transferId, voidReason);
      } else {
        await api.voidTransaction(voidingTx._id, voidReason);
      }
      setVoidingTx(null);
      setSelectedTx(null);
      setVoidReason('');
      loadTransactions();
    } catch (err) {
      setVoidError(err.message || "Erreur lors de l'annulation");
    }
  }

  // Group transactions by Month & Year (e.g. "Décembre 2026")
  const groupedTransactions = transactions.reduce((groups, tx) => {
    const d = new Date(tx.date);
    const label = d.toLocaleDateString('fr-TN', { month: 'long', year: 'numeric' });
    const formattedLabel = label.charAt(0).toUpperCase() + label.slice(1);
    if (!groups[formattedLabel]) groups[formattedLabel] = [];
    groups[formattedLabel].push(tx);
    return groups;
  }, {});

  const typeChips = [
    { value: '', label: 'Tout' },
    { value: 'income', label: 'Crédit' },
    { value: 'expense', label: 'Débit' },
  ];

  function getSignedAmount(tx) {
    const isCredit =
      tx.type === 'income' || (tx.type === 'transfer' && tx.transferDirection === 'incoming');
    return { isCredit, signedAmount: isCredit ? tx.amount : -tx.amount };
  }

  return (
    <div
      className={`${
        isAdmin ? 'max-w-7xl' : 'max-w-md sm:max-w-4xl'
      } mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 animate-page-in`}
    >
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#12231A] tracking-tight">
            {isTransfersTab ? 'Virements' : 'Journal des Opérations'}
          </h2>
          <p className="text-xs text-[#6C7F74] font-medium">
            {dateMode !== 'all'
              ? `Filtre personnalisé : ${dateFilterLabel}`
              : `Extrait • ${activePeriodLabel}`}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Desktop Period Picker for Accountant PC workspace (Boss has it in top Navbar) */}
          {isAdmin && (
            <div className="hidden lg:block">
              <MonthYearPicker
                month={selectedMonth}
                year={selectedYear}
                onChange={setPeriod}
              />
            </div>
          )}

          <span className="text-[11px] font-extrabold text-[#163323] bg-[#EEF3EF] border border-[#DEE8E1] px-3 py-1.5 rounded-full">
            {totalRecords.toLocaleString('fr-TN')} op.
          </span>

          {/* Sort Order Switch (Recent <-> Oldest) */}
          <button
            type="button"
            onClick={() => {
              setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
              setPage(1);
            }}
            title="Changer l'ordre chronologique"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#EEF3EF] border border-[#E3ECE5] text-[#173E2B] text-xs font-bold px-3 py-1.5 rounded-full shadow-2xs active:scale-97 transition cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#173E2B]" />
            <span>{sortOrder === 'desc' ? 'Récent → Ancien' : 'Ancien → Récent'}</span>
          </button>

          {/* Date Filter Trigger (1 Day or Date Range) */}
          <button
            type="button"
            onClick={openDateModal}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full shadow-2xs active:scale-97 transition cursor-pointer ${
              dateMode !== 'all'
                ? 'bg-[#173E2B] text-white border border-[#173E2B]'
                : 'bg-white hover:bg-[#EEF3EF] border border-[#E3ECE5] text-[#173E2B]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{dateFilterLabel}</span>
            {dateMode !== 'all' ? (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClearDateFilter}
                title="Réinitialiser les dates"
                className="ml-0.5 w-4 h-4 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
              >
                <X className="w-2.5 h-2.5" />
              </span>
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            )}
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setShowAddTxModal(true)}
                className="inline-flex items-center gap-1.5 bg-[#173E2B] hover:bg-[#112E20] text-white text-xs font-extrabold px-4 py-2 rounded-full shadow-md shadow-[#173E2B]/20 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5px]" />
                <span>Nouvelle opération</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddTransferModal(true)}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-[#EEF3EF] border border-[#D4E4D9] text-[#173E2B] text-xs font-extrabold px-4 py-2 rounded-full shadow-2xs transition cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Virement</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Modern Mobile Filter Bar (No ugly native selects) */}
      <div className="space-y-2.5">
        {/* Search Pill */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#7C9084] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher un libellé ou une référence..."
            className="w-full pl-11 pr-10 py-3 bg-white border border-[#E3ECE5] rounded-2xl text-xs sm:text-sm font-medium text-[#12231A] placeholder-[#8A9C91] shadow-2xs focus:outline-none focus:border-[#163323] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#EEF3EF] text-[#6C7F74] hover:text-[#12231A] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Account Segmented Switcher */}
        {accounts.length > 0 && (
          <div className="flex items-center bg-white border border-[#E3ECE5] p-1 rounded-full shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setSelectedAccount('');
                setPage(1);
              }}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition-all ${
                selectedAccount === ''
                  ? 'bg-[#163323] text-white shadow-xs'
                  : 'text-[#6C7F74] hover:text-[#12231A]'
              }`}
            >
              Tous
            </button>
            {accounts.map((acc) => {
              const active = selectedAccount === acc._id;
              return (
                <button
                  key={acc._id}
                  type="button"
                  onClick={() => {
                    setSelectedAccount(acc._id);
                    setPage(1);
                  }}
                  className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition-all truncate ${
                    active
                      ? 'bg-[#163323] text-white shadow-xs'
                      : 'text-[#6C7F74] hover:text-[#12231A]'
                  }`}
                >
                  {acc.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Type Filter Chips (shown in Journal mode) */}
        {!isTransfersTab && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {typeChips.map((chip) => {
              const active = selectedType === chip.value;
              return (
                <button
                  key={chip.value || 'all'}
                  type="button"
                  onClick={() => {
                    setSelectedType(chip.value);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#163323] text-white shadow-xs'
                      : 'bg-white text-[#6C7F74] border border-[#E3ECE5] hover:bg-[#EEF3EF]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Transactions Grouped by Month */}
      {loading ? (
        <div className="bg-white border border-[#E3ECE5] rounded-3xl p-10 flex flex-col items-center justify-center space-y-2.5">
          <div className="w-7 h-7 border-3 border-[#163323] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-[#6C7F74] font-medium">Chargement...</span>
        </div>
      ) : transactions.length === 0 ? (
        <div className="bg-white border border-[#E3ECE5] rounded-3xl p-12 text-center space-y-2 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF3EF] text-[#163323] flex items-center justify-center mx-auto">
            <FileText className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#12231A]">Aucune opération trouvée</p>
          <p className="text-xs text-[#6C7F74]">
            Essayez de modifier vos filtres ou votre recherche.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedTransactions).map(([monthLabel, items]) => (
            <div key={monthLabel} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6C7F74]">
                  {monthLabel}
                </h3>
                <span className="text-[10px] font-bold text-[#8A9C91]">
                  {items.length} {items.length > 1 ? 'opérations' : 'opération'}
                </span>
              </div>

              <div className="bg-white border border-[#E3ECE5] rounded-3xl overflow-hidden shadow-2xs divide-y divide-[#F2F5F2]">
                {items.map((tx) => {
                  const isIncome = tx.type === 'income';
                  const isTransfer = tx.type === 'transfer';
                  const isVoided = tx.status === 'voided';
                  const { isCredit, signedAmount } = getSignedAmount(tx);

                  return (
                    <div
                      key={tx._id}
                      onClick={() => setSelectedTx(tx)}
                      className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition ${
                        isVoided
                          ? 'opacity-45 line-through bg-[#F7F8F5]/60'
                          : isTransfer
                          ? 'bg-white hover:bg-[#F7F9F7]'
                          : isCredit
                          ? 'bg-[#F3FBF6] hover:bg-[#E7F7ED] active:bg-[#DCF3E5]'
                          : 'bg-[#FFF6F6] hover:bg-[#FDECEC] active:bg-[#FCE0E0]'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            isVoided
                              ? 'bg-[#EEF3EF] text-[#8A9C91]'
                              : isTransfer
                              ? 'bg-[#EEF3EF] text-[#163323]'
                              : isCredit
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {isVoided ? (
                            <Ban className="w-4 h-4 stroke-[2.3px]" />
                          ) : isTransfer ? (
                            <ArrowRightLeft className="w-4 h-4 stroke-[2.3px]" />
                          ) : isIncome ? (
                            <ArrowDownLeft className="w-4 h-4 stroke-[2.5px]" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 stroke-[2.5px]" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#12231A] truncate">
                            {tx.description}
                          </p>
                          <div className="flex items-center flex-wrap gap-1.5 mt-1">
                            <span className="text-[10px] font-bold text-[#163323] bg-[#EEF3EF] px-2 py-0.5 rounded-md">
                              {tx.accountId?.name}
                            </span>
                            <span className="text-[10px] text-[#6C7F74] font-medium truncate">
                              {tx.category?.name ||
                                (tx.transferDirection === 'incoming'
                                  ? 'Virement reçu'
                                  : 'Virement envoyé')}
                            </span>
                            {isVoided && (
                              <span className="text-[9px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded">
                                ANNULÉE
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <MoneyDisplay
                          millimes={signedAmount}
                          size="sm"
                          showSign
                          className={
                            isVoided
                              ? 'text-[#8A9C91]'
                              : isCredit
                              ? 'text-[#15803D] font-extrabold'
                              : 'text-[#B91C1C] font-extrabold'
                          }
                          currencyClass={
                            isVoided
                              ? 'text-[10px] text-[#8A9C91] font-bold ml-1'
                              : isCredit
                              ? 'text-[10px] text-[#15803D]/70 font-bold ml-1'
                              : 'text-[10px] text-[#B91C1C]/70 font-bold ml-1'
                          }
                        />
                        <p className="text-[10px] text-[#8A9C91] font-medium mt-0.5">
                          {new Date(tx.date).toLocaleDateString('fr-TN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                          {tx.reference ? ` • ${tx.reference}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center pt-1 text-xs">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-full bg-white border border-[#E3ECE5] text-[#163323] font-bold hover:bg-[#EEF3EF] disabled:opacity-40 transition shadow-2xs"
              >
                ← Précédent
              </button>
              <span className="text-[#6C7F74] font-bold">
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-full bg-white border border-[#E3ECE5] text-[#163323] font-bold hover:bg-[#EEF3EF] disabled:opacity-40 transition shadow-2xs"
              >
                Suivant →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Centered Transaction Detail Modal */}
      {selectedTx && !voidingTx && (() => {
        const { isCredit, signedAmount } = getSignedAmount(selectedTx);
        const isVoided = selectedTx.status === 'voided';
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
            onClick={() => setSelectedTx(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6C7F74]">
                  Détails de l'opération
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Amount Banner */}
              <div
                className={`rounded-2xl border p-4 text-center space-y-1 ${
                  isCredit
                    ? 'bg-[#F3FBF6] border-[#CBEFD8]'
                    : 'bg-[#FFF6F6] border-[#FAD4D4]'
                }`}
              >
                <MoneyDisplay
                  millimes={signedAmount}
                  size="lg"
                  showSign
                  className={isCredit ? 'text-[#15803D]' : 'text-[#B91C1C]'}
                />
                <p className="text-xs font-bold text-[#12231A] pt-1">{selectedTx.description}</p>
              </div>

              {/* Metadata rows */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                  <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                    <Building className="w-3.5 h-3.5" /> Compte
                  </span>
                  <span className="font-bold text-[#12231A]">{selectedTx.accountId?.name}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                  <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                    <Tag className="w-3.5 h-3.5" /> Catégorie
                  </span>
                  <span className="font-bold text-[#12231A]">
                    {selectedTx.category?.name || 'Virement Interne'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                  <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5" /> Date
                  </span>
                  <span className="font-bold text-[#12231A]">
                    {new Date(selectedTx.date).toLocaleDateString('fr-TN', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                {selectedTx.reference && (
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                    <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                      <Hash className="w-3.5 h-3.5" /> Référence
                    </span>
                    <span className="font-mono font-bold text-[#12231A]">
                      {selectedTx.reference}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {isAdmin && !isVoided && (
                  <button
                    type="button"
                    onClick={() => {
                      setVoidingTx(selectedTx);
                      setVoidReason('');
                      setVoidError('');
                    }}
                    className="flex-1 py-2.5 px-4 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold transition flex items-center justify-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" /> Annuler
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="flex-1 py-2.5 px-4 rounded-full bg-[#163323] hover:bg-[#11271B] text-white text-xs font-extrabold transition"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Void Modal (Comptable) */}
      {voidingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F1]">
              <h3 className="text-sm font-extrabold text-rose-600 flex items-center gap-1.5">
                <Ban className="w-4 h-4" /> Annuler l'opération
              </h3>
              <button
                onClick={() => setVoidingTx(null)}
                className="p-1 text-[#8A9C91] hover:text-[#12231A] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {voidError && (
              <p className="mt-2 text-xs text-rose-600 font-medium">{voidError}</p>
            )}

            <p className="text-xs text-[#6C7F74] mt-3 font-medium">
              Êtes-vous sûr de vouloir annuler «{' '}
              <span className="font-bold text-[#12231A]">{voidingTx.description}</span> » ?
              L'historique sera préservé avec votre motif d'annulation.
            </p>

            <form onSubmit={handleConfirmVoid} className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1">
                  Motif d'annulation :
                </label>
                <input
                  type="text"
                  required
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="ex: Erreur de saisie / doublon extrait"
                  className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-xs text-[#12231A] focus:outline-none focus:border-[#163323] focus:bg-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVoidingTx(null)}
                  className="py-2.5 px-3 rounded-full bg-[#EEF3EF] text-[#163323] text-xs font-bold hover:bg-[#DEE8E1] transition"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-md shadow-rose-600/20"
                >
                  Confirmer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Centered Date Filter Modal (Single Day or Date Range) */}
      {dateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setDateModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#12231A]">Filtrer par date</h3>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  Un seul jour ou une plage de dates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher: Un jour vs Période */}
            <div className="grid grid-cols-2 bg-[#F7F8F5] border border-[#E8EEE9] p-1 rounded-full">
              <button
                type="button"
                onClick={() => setDraftMode('single')}
                className={`py-2 px-3 rounded-full text-xs font-extrabold transition ${
                  draftMode === 'single'
                    ? 'bg-[#173E2B] text-white shadow-xs'
                    : 'text-[#6C7F74]'
                }`}
              >
                Un seul jour
              </button>
              <button
                type="button"
                onClick={() => setDraftMode('range')}
                className={`py-2 px-3 rounded-full text-xs font-extrabold transition ${
                  draftMode === 'range'
                    ? 'bg-[#173E2B] text-white shadow-xs'
                    : 'text-[#6C7F74]'
                }`}
              >
                Plage de jours
              </button>
            </div>

            <form onSubmit={handleApplyDateFilter} className="space-y-3.5 text-xs">
              {draftMode === 'single' ? (
                <div>
                  <label className="block font-bold text-[#12231A] mb-1.5">
                    Choisir le jour
                  </label>
                  <input
                    type="date"
                    required
                    value={draftSingleDate}
                    onChange={(e) => setDraftSingleDate(e.target.value)}
                    className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-bold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-[#12231A] mb-1.5">Du</label>
                    <input
                      type="date"
                      required
                      value={draftRangeStart}
                      onChange={(e) => setDraftRangeStart(e.target.value)}
                      className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-bold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#12231A] mb-1.5">Au</label>
                    <input
                      type="date"
                      required
                      value={draftRangeEnd}
                      onChange={(e) => setDraftRangeEnd(e.target.value)}
                      className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-bold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-[#173E2B]/20 transition"
              >
                Appliquer le filtre
              </button>

              {dateMode !== 'all' && (
                <button
                  type="button"
                  onClick={handleClearDateFilter}
                  className="w-full py-2.5 px-4 rounded-full bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] font-extrabold text-xs transition"
                >
                  Afficher toutes les dates
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Admin Quick-Entry Modals */}
      {isAdmin && (
        <>
          <NewTransactionModal
            isOpen={showAddTxModal}
            onClose={() => setShowAddTxModal(false)}
            onSuccess={() => {
              setShowAddTxModal(false);
              loadTransactions();
            }}
          />
          <NewTransferModal
            isOpen={showAddTransferModal}
            onClose={() => setShowAddTransferModal(false)}
            onSuccess={() => {
              setShowAddTransferModal(false);
              loadTransactions();
            }}
          />
        </>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-[#163323] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <TransactionsPageContent />
    </Suspense>
  );
}
