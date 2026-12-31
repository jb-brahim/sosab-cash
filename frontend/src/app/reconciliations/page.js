'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { inputToMillimes } from '@/lib/formatters';
import MoneyDisplay from '@/components/MoneyDisplay';
import { GitCompare, CheckCircle2, AlertTriangle, Save, RefreshCw } from 'lucide-react';

export default function ReconciliationsPage() {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(1);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [statementClosingInput, setStatementClosingInput] = useState('');
  const [notes, setNotes] = useState('');

  const [checkResult, setCheckResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
    loadAccounts();
    loadHistory();
  }, []);

  async function loadAccounts() {
    try {
      const res = await api.getAccounts();
      if (res.success && res.data.length > 0) {
        setAccounts(res.data);
        setSelectedAccount(res.data[0]._id);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadHistory() {
    try {
      const res = await api.getReconciliations();
      if (res.success) setHistory(res.data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCheckDifference(e) {
    e.preventDefault();
    setMessage('');
    const millimes = inputToMillimes(statementClosingInput);

    setChecking(true);
    try {
      const res = await api.checkReconciliation({
        accountId: selectedAccount,
        month: selectedMonth,
        year: selectedYear,
        closingStatementBalance: millimes,
      });

      if (res.success) {
        setCheckResult(res.data);
      }
    } catch (err) {
      setMessage(err.message || 'Erreur lors de la vérification');
    } finally {
      setChecking(false);
    }
  }

  async function handleSaveReconciliation() {
    if (!checkResult) return;
    setSaving(true);
    try {
      const millimes = inputToMillimes(statementClosingInput);
      const res = await api.saveReconciliation({
        accountId: selectedAccount,
        month: selectedMonth,
        year: selectedYear,
        closingStatementBalance: millimes,
        notes,
      });

      if (res.success) {
        setMessage('Rapprochement bancaire enregistré avec succès !');
        loadHistory();
      }
    } catch (err) {
      setMessage(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  }

  const months = [
    { num: 1, name: 'Janvier' },
    { num: 2, name: 'Février' },
    { num: 3, name: 'Mars' },
    { num: 4, name: 'Avril' },
    { num: 5, name: 'Mai' },
    { num: 6, name: 'Juin' },
    { num: 7, name: 'Juillet' },
    { num: 8, name: 'Août' },
    { num: 9, name: 'Septembre' },
    { num: 10, name: 'Octobre' },
    { num: 11, name: 'Novembre' },
    { num: 12, name: 'Décembre' },
  ];

  return (
    <div className="max-w-md mx-auto sm:max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-5">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#6C7F74]">
          Contrôle & Conformité
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#12231A] tracking-tight flex items-center gap-2">
          <GitCompare className="w-6 h-6 text-[#163323]" /> Rapprochement Bancaire
        </h2>
        <p className="text-xs text-[#6C7F74] font-medium mt-0.5">
          Concordance entre l'extrait de compte officiel et le solde calculé
        </p>
      </div>

      {message && (
        <div className="p-3.5 rounded-2xl bg-[#E8F4EC] border border-[#D0E8D7] text-[#1D4330] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#163323]" /> {message}
        </div>
      )}

      {/* Reconciliation Form Card */}
      <div className="bg-white border border-[#E3ECE5] rounded-3xl p-6 shadow-2xs space-y-5">
        <form onSubmit={handleCheckDifference} className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 text-xs sm:text-sm">
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Compte Bancaire</label>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#163323] focus:bg-white transition"
            >
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Mois</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#163323] focus:bg-white transition"
            >
              {months.map((m) => (
                <option key={m.num} value={m.num}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Année</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#163323] focus:bg-white transition"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">
              Solde Extrait Fin de Mois (TND)
            </label>
            <input
              type="text"
              required
              value={statementClosingInput}
              onChange={(e) => setStatementClosingInput(e.target.value)}
              placeholder="ex: 15400.000"
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-mono font-bold focus:outline-none focus:border-[#163323] focus:bg-white transition"
            />
          </div>

          <div className="sm:col-span-4 flex justify-end pt-1">
            <button
              type="submit"
              disabled={checking}
              className="py-2.5 px-5 rounded-xl bg-[#163323] hover:bg-[#11271B] text-white font-bold text-xs sm:text-sm transition flex items-center gap-2 active:scale-98"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              Comparer avec le solde calculé
            </button>
          </div>
        </form>

        {/* Live Discrepancy Comparison Result */}
        {checkResult && (
          <div
            className={`p-5 rounded-2xl border transition ${checkResult.isExactMatch
              ? 'bg-[#E8F4EC] border-[#D0E8D7]'
              : 'bg-rose-50 border-rose-200'
              }`}
          >
            <div className="flex items-center space-x-2.5 mb-3">
              {checkResult.isExactMatch ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#163323] shrink-0" />
                  <span className="text-sm font-extrabold text-[#1D4330]">
                    Parfaite concordance ! Le solde de l'application correspond au centime près à votre extrait bancaire.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span className="text-sm font-extrabold text-rose-800">
                    Écart constaté ! Une différence existe entre le solde calculé et l'extrait.
                  </span>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-white rounded-xl border border-[#E3ECE5]">
                <span className="text-[#6C7F74] font-medium block">Solde Extrait Bancaire Officiel :</span>
                <MoneyDisplay millimes={checkResult.closingStatementBalance} size="sm" className="text-[#12231A]" />
              </div>
              <div className="p-3.5 bg-white rounded-xl border border-[#E3ECE5]">
                <span className="text-[#6C7F74] font-medium block">Solde Calculé par l'App :</span>
                <MoneyDisplay millimes={checkResult.calculatedClosingBalance} size="sm" className="text-[#12231A]" />
              </div>
              <div className="p-3.5 bg-white rounded-xl border border-[#E3ECE5]">
                <span className="text-[#6C7F74] font-medium block">Écart constaté :</span>
                <MoneyDisplay
                  millimes={checkResult.difference}
                  size="sm"
                  showSign
                  className={checkResult.isExactMatch ? 'text-[#1D4330]' : 'text-rose-700 font-extrabold'}
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#DEE8E1] flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ajouter une note de validation ou d'investigation..."
                className="w-full sm:w-2/3 py-2 px-3 bg-white border border-[#DEE8E1] rounded-xl text-xs text-[#12231A] focus:outline-none focus:border-[#163323] font-medium"
              />
              <button
                onClick={handleSaveReconciliation}
                disabled={saving}
                className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-[#163323] hover:bg-[#11271B] text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-sm active:scale-98"
              >
                <Save className="w-4 h-4 text-[#74C69D]" /> Enregistrer ce rapprochement
              </button>
            </div>
          </div>
        )}
      </div>

      {/* History */}
      <div className="bg-white border border-[#E3ECE5] rounded-3xl overflow-hidden shadow-2xs">
        <div className="p-5 border-b border-[#F0F4F1]">
          <h3 className="text-sm font-extrabold text-[#12231A]">
            Historique des Rapprochements Validés
          </h3>
          <p className="text-xs text-[#6C7F74] font-medium">Contrôles archivés avec horodatage</p>
        </div>

        <div className="divide-y divide-[#F0F4F1]">
          {history.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#8A9C91] font-medium">
              Aucun rapprochement enregistré
            </div>
          ) : (
            history.map((rec) => (
              <div key={rec._id} className="p-4 sm:p-5 flex items-center justify-between hover:bg-[#FBFBF9] transition">
                <div>
                  <h4 className="text-sm font-extrabold text-[#12231A]">{rec.accountId?.name}</h4>
                  <p className="text-xs text-[#6C7F74] font-medium">
                    Période: {months.find((m) => m.num === rec.month)?.name} {rec.year}
                  </p>
                  {rec.notes && <p className="text-[11px] text-[#8A9C91] mt-0.5">Note: {rec.notes}</p>}
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${rec.status === 'matched'
                      ? 'bg-[#E8F4EC] text-[#1D4330] border border-[#D0E8D7]'
                      : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}
                  >
                    {rec.status === 'matched' ? 'Concordant' : 'Écart'}
                  </span>
                  <div className="mt-1">
                    <MoneyDisplay millimes={rec.closingStatementBalance} size="sm" className="text-[#12231A]" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
