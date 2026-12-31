'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { inputToMillimes } from '@/lib/formatters';
import { X, AlertCircle } from 'lucide-react';

export default function NewTransactionModal({ isOpen, onClose, onSuccess }) {
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accountId, setAccountId] = useState('');
  const [type, setType] = useState('income');
  const [tndAmount, setTndAmount] = useState('');
  const [date, setDate] = useState('2026-01-01');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDate(new Date().toISOString().split('T')[0]);
      loadFormData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (categories.length > 0) {
      const matching = categories.find((c) => c.type === type);
      setCategoryId(matching ? matching._id : '');
    }
  }, [type, categories]);

  async function loadFormData() {
    try {
      const [accRes, catRes] = await Promise.all([
        api.getAccounts(),
        api.getCategories({ isActive: 'true' }),
      ]);
      if (accRes.success && accRes.data.length > 0) {
        setAccounts(accRes.data);
        setAccountId(accRes.data[0]._id);
      }
      if (catRes.success) {
        setCategories(catRes.data);
      }
    } catch (err) {
      setError('Impossible de charger les comptes ou catégories');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const millimes = inputToMillimes(tndAmount);
    if (millimes <= 0) {
      setError('Le montant doit être supérieur à zéro');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createTransaction({
        accountId,
        type,
        amount: millimes,
        date: new Date(date).toISOString(),
        category: categoryId,
        description,
        reference: reference || undefined,
        notes: notes || undefined,
      });

      if (res.success) {
        setTndAmount('');
        setDescription('');
        setReference('');
        setNotes('');
        onSuccess();
      }
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  const filteredCategories = categories.filter((c) => c.type === type);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#12231A]/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full sm:max-w-md bg-white border border-[#E3ECE5] rounded-t-[2.5rem] sm:rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#F0F4F1]">
          <h3 className="text-base font-extrabold text-[#12231A]">Nouvelle Opération</h3>
          <button
            onClick={onClose}
            className="p-1.5 text-[#8A9C91] hover:text-[#12231A] rounded-xl hover:bg-[#EEF3EF] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3.5 p-3 rounded-2xl bg-rose-50 border border-rose-100 flex items-start space-x-2 text-rose-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs sm:text-sm">
          {/* Type Toggle: Income vs Expense */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#EEF3EF] rounded-2xl">
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2.5 rounded-xl font-bold transition text-xs ${type === 'income'
                ? 'bg-[#163323] text-white shadow-xs'
                : 'text-[#6C7F74] hover:text-[#12231A]'
                }`}
            >
              + Entrée (Revenu)
            </button>
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2.5 rounded-xl font-bold transition text-xs ${type === 'expense'
                ? 'bg-white text-[#12231A] shadow-xs'
                : 'text-[#6C7F74] hover:text-[#12231A]'
                }`}
            >
              - Sortie (Dépense)
            </button>
          </div>

          {/* Account Selection */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Compte Bancaire</label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            >
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.name} ({acc.bankName || 'Banque'})
                </option>
              ))}
            </select>
          </div>

          {/* Amount in TND with millimes preview */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">
              Montant en Dinars Tunisiens (TND)
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={tndAmount}
                onChange={(e) => setTndAmount(e.target.value)}
                placeholder="ex: 1250.500"
                className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-mono text-base font-extrabold focus:outline-none focus:border-[#163323] focus:bg-white transition"
              />
              <span className="absolute right-3.5 top-3 text-xs text-[#8A9C91] font-bold">TND</span>
            </div>
            {tndAmount && (
              <p className="text-[11px] text-[#1D4330] font-mono font-semibold mt-1">
                = {inputToMillimes(tndAmount).toLocaleString()} millimes enregistrés
              </p>
            )}
          </div>

          {/* Date */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Date de l'opération</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Catégorie</label>
            <select
              value={categoryId}
              required
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            >
              {filteredCategories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Description</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ex: Règlement client Société Alpha"
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            />
          </div>

          {/* Reference */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">
              Référence bancaire (optionnel)
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="ex: CHQ 849202 ou VIR 4930"
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 py-3.5 px-4 rounded-full bg-[#143828] hover:bg-[#0E271C] text-white font-extrabold shadow-lg shadow-[#143828]/25 transition disabled:opacity-50 active:scale-98"
          >
            {loading ? 'Enregistrement...' : 'Enregistrer cette opération'}
          </button>
        </form>
      </div>
    </div>
  );
}
