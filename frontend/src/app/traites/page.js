'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { inputToMillimes } from '@/lib/formatters';
import MoneyDisplay from '@/components/MoneyDisplay';
import { MONTHS_FR } from '@/components/MonthYearPicker';
import {
  ScrollText,
  Search,
  Plus,
  X,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Building,
  Hash,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  FileText,
} from 'lucide-react';

export default function TraitesPage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();

  const [traites, setTraites] = useState([]);
  const [monthCounts, setMonthCounts] = useState({});
  const [summary, setSummary] = useState({
    totalPayable: 0,
    pendingCount: 0,
    paidCount: 0,
    overdueCount: 0,
    totalCount: 0,
  });
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters: 'all' (see all traites) OR a specific month + year
  const [search, setSearch] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [periodMonth, setPeriodMonth] = useState('all'); // 'all' | 1..12
  const [periodYear, setPeriodYear] = useState(2027);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerViewYear, setPickerViewYear] = useState(2027);

  // Modals
  const [selectedTraite, setSelectedTraite] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Traite Form (Comptable — payable only)
  const [formAccountId, setFormAccountId] = useState('');
  const [formPartyName, setFormPartyName] = useState('');
  const [formAmountTnd, setFormAmountTnd] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formTraiteNumber, setFormTraiteNumber] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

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
    if (user) {
      loadTraites();
    }
  }, [user, search, selectedAccount, periodMonth, periodYear]);

  async function loadAccounts() {
    try {
      const res = await api.getAccounts();
      if (res.success && res.data.length > 0) {
        setAccounts(res.data);
        setFormAccountId((prev) => prev || res.data[0]._id);
      }
    } catch (err) {
      console.error('Error loading accounts:', err);
    }
  }

  async function loadTraites() {
    setLoading(true);
    try {
      const params = {};
      if (selectedAccount) params.accountId = selectedAccount;
      if (search.trim()) params.search = search.trim();
      if (periodMonth !== 'all') {
        params.month = periodMonth;
        params.year = periodYear;
      }

      const res = await api.getTraites(params);
      if (res.success) {
        setTraites(res.data.items || []);
        setMonthCounts(res.data.monthCounts || {});
        if (res.data.summary) setSummary(res.data.summary);
      }
    } catch (err) {
      console.error('Error loading traites:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateTraite(e) {
    e.preventDefault();
    setFormError('');

    const millimes = inputToMillimes(formAmountTnd);
    if (millimes <= 0) {
      setFormError('Le montant doit être supérieur à zéro');
      return;
    }
    if (!formDueDate) {
      setFormError("La date d'échéance est obligatoire");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createTraite({
        accountId: formAccountId,
        direction: 'payable',
        partyName: formPartyName.trim(),
        amount: millimes,
        dueDate: new Date(formDueDate).toISOString(),
        traiteNumber: formTraiteNumber.trim(),
        notes: formNotes.trim(),
      });

      if (res.success) {
        setShowAddModal(false);
        setFormPartyName('');
        setFormAmountTnd('');
        setFormDueDate('');
        setFormTraiteNumber('');
        setFormNotes('');
        loadTraites();
      }
    } catch (err) {
      setFormError(err.message || "Erreur lors de l'ajout de la traite");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStatus(id, status) {
    try {
      const res = await api.updateTraiteStatus(id, status);
      if (res.success) {
        setSelectedTraite(res.data);
        loadTraites();
      }
    } catch (err) {
      console.error('Error updating traite status:', err);
    }
  }

  async function handleDeleteTraite(id) {
    try {
      await api.deleteTraite(id);
      setSelectedTraite(null);
      loadTraites();
    } catch (err) {
      console.error('Error deleting traite:', err);
    }
  }

  function getDueBadge(traite) {
    if (traite.status === 'paid') {
      return {
        text: 'Payée',
        cls: 'bg-[#E9F2EC] text-[#173E2B] border-[#D4E4D9]',
      };
    }
    if (traite.status === 'cancelled') {
      return {
        text: 'Annulée',
        cls: 'bg-[#F3F4F3] text-[#7C9084] border-[#E3ECE5]',
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(traite.dueDate);
    due.setHours(0, 0, 0, 0);
    const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        text: `Échue (${Math.abs(diffDays)}j)`,
        cls: 'bg-[#F5E9E2] text-[#9A4632] border-[#E8D5CA]',
      };
    }
    if (diffDays === 0) {
      return {
        text: "Échéance aujourd'hui",
        cls: 'bg-[#F5E9E2] text-[#9A4632] border-[#E8D5CA]',
      };
    }
    if (diffDays <= 7) {
      return {
        text: `Dans ${diffDays} jour${diffDays > 1 ? 's' : ''}`,
        cls: 'bg-[#FBF3E4] text-[#8A5A12] border-[#EEDCB8]',
      };
    }
    return {
      text: `Dans ${diffDays} jours`,
      cls: 'bg-[#EEF3EF] text-[#3E5748] border-[#DEE8E1]',
    };
  }

  const selectedMonthObj = MONTHS_FR.find((m) => m.num === periodMonth);
  const periodLabel =
    periodMonth === 'all'
      ? 'Toutes les traites'
      : `${selectedMonthObj?.name || ''} ${periodYear}`;
  const periodShortLabel =
    periodMonth === 'all'
      ? 'Toutes'
      : `${selectedMonthObj?.short || ''}. ${periodYear}`;

  // Group traites by Due Month & Year
  const groupedTraites = traites.reduce((groups, t) => {
    const d = new Date(t.dueDate);
    const label = d.toLocaleDateString('fr-TN', { month: 'long', year: 'numeric' });
    const formatted = label.charAt(0).toUpperCase() + label.slice(1);
    if (!groups[formatted]) groups[formatted] = [];
    groups[formatted].push(t);
    return groups;
  }, {});

  return (
    <div
      className={`${
        isAdmin ? 'max-w-7xl' : 'max-w-md sm:max-w-4xl'
      } mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 animate-page-in`}
    >
      {/* Header Row with Period Picker + Admin Add Button */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#12231A] tracking-tight">
            Traites à payer
          </h2>
          <p className="text-xs text-[#6C7F74] font-medium">{periodLabel}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Month / All Picker Trigger */}
          <button
            type="button"
            onClick={() => {
              setPickerViewYear(periodYear);
              setPickerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 bg-white border border-[#E3ECE5] hover:bg-[#EEF3EF] active:scale-97 px-3 py-2 rounded-full shadow-2xs transition cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-[#173E2B]" />
            <span className="text-xs font-bold text-[#173E2B] whitespace-nowrap">
              {periodShortLabel}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#6C7F74]" />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1 bg-[#173E2B] hover:bg-[#112E20] active:scale-95 text-white text-xs font-extrabold px-3.5 py-2 rounded-full shadow-md shadow-[#173E2B]/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5px]" />
              <span>Ajouter</span>
            </button>
          )}
        </div>
      </div>

      {/* Single Full-Width Hero Summary Card (À Payer — Harmonized Burnished Terracotta) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-[#FCF8F5] to-[#F5E9E2] border border-[#E8D5CA] rounded-[1.75rem] p-5 shadow-[0_8px_24px_-8px_rgba(143,63,43,0.12)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#9A4632]/10 blur-2xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C3E2B]">
              Total à payer • {periodLabel}
            </span>
            <div>
              <MoneyDisplay
                millimes={summary.totalPayable > 0 ? -summary.totalPayable : 0}
                size="lg"
                className="text-[#6E2C1E]"
                decimalClass="text-sm font-bold opacity-55"
                currencyClass="text-xs text-[#915E50] font-extrabold ml-1.5"
              />
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-[#9A4632] text-[#FDEEE7] flex items-center justify-center shadow-md shadow-[#9A4632]/20">
              <ArrowUpRight className="w-5 h-5 stroke-[2.5px]" />
            </div>
            <span className="text-[10px] font-extrabold text-[#8C3E2B] bg-[#EEDBD1] px-2.5 py-0.5 rounded-full">
              {summary.pendingCount} en attente
            </span>
          </div>
        </div>
      </div>

      {/* Search + Account Switcher */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7C9084] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un fournisseur ou n° traite..."
            className="w-full pl-11 pr-10 py-3 bg-white border border-[#E3ECE5] rounded-2xl text-xs sm:text-sm font-medium text-[#12231A] placeholder-[#8A9C91] shadow-2xs focus:outline-none focus:border-[#173E2B] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#EEF3EF] text-[#6C7F74] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Account Switcher */}
        {accounts.length > 0 && (
          <div className="flex items-center bg-white border border-[#E3ECE5] p-1 rounded-full shadow-2xs">
            <button
              type="button"
              onClick={() => setSelectedAccount('')}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition-all ${
                selectedAccount === ''
                  ? 'bg-[#173E2B] text-white shadow-xs'
                  : 'text-[#6C7F74] hover:text-[#12231A]'
              }`}
            >
              Tous
            </button>
            {accounts.map((acc) => (
              <button
                key={acc._id}
                type="button"
                onClick={() => setSelectedAccount(acc._id)}
                className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition-all truncate ${
                  selectedAccount === acc._id
                    ? 'bg-[#173E2B] text-white shadow-xs'
                    : 'text-[#6C7F74] hover:text-[#12231A]'
                }`}
              >
                {acc.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Traites List Grouped by Month */}
      {loading ? (
        <div className="bg-white border border-[#E3ECE5] rounded-3xl p-10 flex flex-col items-center justify-center space-y-2">
          <div className="w-7 h-7 border-3 border-[#173E2B] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-[#6C7F74] font-medium">Chargement des traites...</span>
        </div>
      ) : traites.length === 0 ? (
        <div className="bg-white border border-[#E3ECE5] rounded-3xl p-10 text-center space-y-2.5 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-[#E9F2EC] text-[#173E2B] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-sm font-extrabold text-[#12231A]">
            {periodMonth === 'all'
              ? 'Aucune traite enregistrée'
              : `Aucune traite en ${periodLabel}`}
          </p>
          <p className="text-xs text-[#6C7F74]">
            {periodMonth === 'all'
              ? isAdmin
                ? 'Ajoutez une traite à payer pour la partager avec la Direction.'
                : 'Aucune échéance à payer pour le moment.'
              : 'Vous n’avez aucune échéance prévue sur ce mois.'}
          </p>
          {periodMonth !== 'all' && (
            <button
              type="button"
              onClick={() => setPeriodMonth('all')}
              className="mt-1 inline-flex items-center gap-1.5 bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] text-xs font-extrabold px-4 py-2 rounded-full transition"
            >
              Voir toutes les traites
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedTraites).map(([monthLabel, items]) => (
            <div key={monthLabel} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6C7F74]">
                  {monthLabel}
                </h3>
                <span className="text-[10px] font-bold text-[#8A9C91]">
                  {items.length} {items.length > 1 ? 'traites' : 'traite'}
                </span>
              </div>

              <div className="bg-white border border-[#E3ECE5] rounded-[1.75rem] overflow-hidden shadow-[0_4px_20px_rgba(22,51,35,0.04)] divide-y divide-[#F2F5F2]">
                {items.map((t) => {
                  const isPaid = t.status === 'paid';
                  const isCancelled = t.status === 'cancelled';
                  const badge = getDueBadge(t);

                  return (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => setSelectedTraite(t)}
                      className={`w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-[#FAFBF9] active:bg-[#F3F6F3] transition cursor-pointer ${
                        isCancelled ? 'opacity-45 line-through' : isPaid ? 'opacity-70' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            isPaid
                              ? 'bg-[#E9F2EC] text-[#173E2B]'
                              : 'bg-[#F5E9E2] text-[#9A4632]'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-4 h-4 stroke-[2.4px]" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 stroke-[2.5px]" />
                          )}
                        </div>

                        <div className="min-w-0 space-y-1">
                          <p className="text-xs sm:text-sm font-extrabold text-[#12231A] truncate">
                            {t.partyName}
                          </p>
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span className="text-[10px] font-bold text-[#173E2B] bg-[#EEF3EF] px-2 py-0.5 rounded-md">
                              {t.accountId?.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}
                            >
                              {badge.text}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <MoneyDisplay
                          millimes={-t.amount}
                          size="sm"
                          className={isPaid ? 'text-[#6C7F74]' : 'text-[#6E2C1E]'}
                        />
                        <p className="text-[10px] text-[#7C9084] font-semibold mt-0.5">
                          Éch.{' '}
                          {new Date(t.dueDate).toLocaleDateString('fr-TN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Centered Period Picker Modal (All Traites OR Choose a Month with live dots!) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-[2rem] border border-[#E3ECE5] shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#12231A]">Échéances des traites</h3>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  Voir toutes ou choisir un mois précis
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* See All Button */}
            <button
              type="button"
              onClick={() => {
                setPeriodMonth('all');
                setPickerOpen(false);
              }}
              className={`w-full py-3 px-4 rounded-2xl text-xs font-extrabold transition-all active:scale-98 flex items-center justify-center gap-2 ${
                periodMonth === 'all'
                  ? 'bg-[#173E2B] text-white shadow-md shadow-[#173E2B]/25'
                  : 'bg-[#EEF3EF] text-[#173E2B] hover:bg-[#DEE8E1] border border-[#DEE8E1]'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Voir toutes les traites</span>
            </button>

            {/* Year Switcher */}
            <div className="flex items-center justify-between bg-[#F7F8F5] border border-[#E8EEE9] rounded-2xl p-1.5">
              <button
                type="button"
                onClick={() => setPickerViewYear((y) => y - 1)}
                className="w-10 h-10 rounded-xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#173E2B] hover:bg-[#EEF3EF] active:scale-95 transition"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.5px]" />
              </button>
              <span className="text-base font-black text-[#12231A]">{pickerViewYear}</span>
              <button
                type="button"
                onClick={() => setPickerViewYear((y) => y + 1)}
                className="w-10 h-10 rounded-xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#173E2B] hover:bg-[#EEF3EF] active:scale-95 transition"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.5px]" />
              </button>
            </div>

            {/* 3x4 Month Grid with live dot/count for months that have traites! */}
            <div className="grid grid-cols-3 gap-2">
              {MONTHS_FR.map((m) => {
                const isSelected = periodMonth === m.num && periodYear === pickerViewYear;
                const countInMonth = monthCounts[`${pickerViewYear}-${m.num}`] || 0;

                return (
                  <button
                    key={m.num}
                    type="button"
                    onClick={() => {
                      setPeriodMonth(m.num);
                      setPeriodYear(pickerViewYear);
                      setPickerOpen(false);
                    }}
                    className={`relative py-2.5 px-2 rounded-2xl text-xs font-bold transition-all active:scale-95 ${
                      isSelected
                        ? 'bg-[#173E2B] text-white shadow-md shadow-[#173E2B]/25'
                        : countInMonth > 0
                        ? 'bg-[#FCF6F2] text-[#6E2C1E] border border-[#E8D5CA] hover:bg-[#F5E9E2]'
                        : 'bg-[#F7F8F5] text-[#12231A] hover:bg-[#EEF3EF] border border-[#E8EEE9]'
                    }`}
                  >
                    <span>{m.name}</span>
                    {countInMonth > 0 && (
                      <span
                        className={`block text-[9px] font-extrabold mt-0.5 ${
                          isSelected ? 'text-[#8CD4AE]' : 'text-[#9A4632]'
                        }`}
                      >
                        • {countInMonth} traite{countInMonth > 1 ? 's' : ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Centered Traite Detail Modal */}
      {selectedTraite && (() => {
        const badge = getDueBadge(selectedTraite);

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
            onClick={() => setSelectedTraite(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${badge.cls}`}
                >
                  {badge.text}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTraite(null)}
                  className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl p-4 text-center space-y-1 border bg-[#FCF6F2] border-[#E8D5CA]">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C3E2B]">
                  Traite à payer
                </span>
                <div>
                  <MoneyDisplay
                    millimes={-selectedTraite.amount}
                    size="lg"
                    className="text-[#6E2C1E]"
                  />
                </div>
                <p className="text-xs font-extrabold text-[#12231A] pt-1">
                  {selectedTraite.partyName}
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                  <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                    <Building className="w-3.5 h-3.5" /> Compte
                  </span>
                  <span className="font-bold text-[#12231A]">
                    {selectedTraite.accountId?.name}
                    {selectedTraite.accountId?.bankName
                      ? ` (${selectedTraite.accountId.bankName})`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                  <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5" /> Date d'échéance
                  </span>
                  <span className="font-bold text-[#12231A]">
                    {new Date(selectedTraite.dueDate).toLocaleDateString('fr-TN', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                {selectedTraite.traiteNumber && (
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F2F5F2]">
                    <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium">
                      <Hash className="w-3.5 h-3.5" /> N° Traite
                    </span>
                    <span className="font-mono font-bold text-[#12231A]">
                      {selectedTraite.traiteNumber}
                    </span>
                  </div>
                )}
                {selectedTraite.notes && (
                  <div className="pt-1">
                    <span className="text-[#6C7F74] flex items-center gap-1.5 font-medium mb-1">
                      <FileText className="w-3.5 h-3.5" /> Notes
                    </span>
                    <p className="p-3 rounded-xl bg-[#F7F8F5] text-[#1E3126] font-medium leading-relaxed">
                      {selectedTraite.notes}
                    </p>
                  </div>
                )}
              </div>

              {isAdmin ? (
                <div className="space-y-2 pt-1">
                  {selectedTraite.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(selectedTraite._id, 'paid')}
                      className="w-full py-2.5 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Marquer comme payée</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(selectedTraite._id, 'pending')}
                      className="w-full py-2.5 px-4 rounded-full bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] text-xs font-extrabold transition flex items-center justify-center gap-1.5"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Remettre en attente</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteTraite(selectedTraite._id)}
                      className="py-2.5 px-4 rounded-full bg-[#F5E9E2] hover:bg-[#ECD7CB] text-[#9A4632] text-xs font-extrabold transition flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTraite(null)}
                      className="py-2.5 px-4 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] text-[#12231A] text-xs font-bold transition"
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedTraite(null)}
                  className="w-full py-2.5 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white text-xs font-extrabold transition"
                >
                  Fermer
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Add Traite Modal (Comptable / Admin Only — Payable only) */}
      {isAdmin && showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setShowAddModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#12231A]">Nouvelle Traite à payer</h3>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  Apparaîtra immédiatement chez la Direction
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateTraite} className="space-y-3.5 text-xs">
              {/* Account Switcher */}
              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Compte domicilié
                </label>
                <div className="flex items-center bg-[#F7F8F5] border border-[#E8EEE9] p-1 rounded-full">
                  {accounts.map((acc) => (
                    <button
                      key={acc._id}
                      type="button"
                      onClick={() => setFormAccountId(acc._id)}
                      className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition ${
                        formAccountId === acc._id
                          ? 'bg-[#173E2B] text-white shadow-xs'
                          : 'text-[#6C7F74]'
                      }`}
                    >
                      {acc.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Supplier / Beneficiary */}
              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Fournisseur / Bénéficiaire
                </label>
                <input
                  type="text"
                  required
                  value={formPartyName}
                  onChange={(e) => setFormPartyName(e.target.value)}
                  placeholder="ex: STE Plastique Tunis, Quincaillerie..."
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                />
              </div>

              {/* Amount & Due Date */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                    Montant (TND)
                  </label>
                  <input
                    type="text"
                    required
                    value={formAmountTnd}
                    onChange={(e) => setFormAmountTnd(e.target.value)}
                    placeholder="ex: 4500.000"
                    className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-extrabold tabular-nums focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                    Date d'échéance
                  </label>
                  <input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Traite Number */}
              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Numéro de traite (optionnel)
                </label>
                <input
                  type="text"
                  value={formTraiteNumber}
                  onChange={(e) => setFormTraiteNumber(e.target.value)}
                  placeholder="ex: TR-2027-0145"
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Notes (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="ex: Domiciliée BIAT, Facture F2026-140..."
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#173E2B] focus:bg-white transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white font-extrabold text-sm shadow-lg shadow-[#173E2B]/25 transition disabled:opacity-50"
              >
                {submitting ? 'Enregistrement...' : 'Enregistrer la traite'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
