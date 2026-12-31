'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { inputToMillimes } from '@/lib/formatters';
import { X, ArrowRightLeft, AlertCircle } from 'lucide-react';

export default function NewTransferModal({ isOpen, onClose, onSuccess }) {
  const [accounts, setAccounts] = useState([]);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [tndAmount, setTndAmount] = useState('');
  const [date, setDate] = useState('2026-01-01');
  const [description, setDescription] = useState('Alimentation de compte');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDate(new Date().toISOString().split('T')[0]);
      loadAccounts();
    }
  }, [isOpen]);

  async function loadAccounts() {
    try {
      const res = await api.getAccounts();
      if (res.success && res.data.length >= 2) {
        setAccounts(res.data);
        setFromAccountId(res.data[0]._id);
        setToAccountId(res.data[1]._id);
      }
    } catch (err) {
      setError('Impossible de charger les comptes');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (fromAccountId === toAccountId) {
      setError('Le compte source et le compte destination doivent être différents');
      return;
    }

    const millimes = inputToMillimes(tndAmount);
    if (millimes <= 0) {
      setError('Le montant doit être supérieur à zéro');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createTransfer({
        fromAccountId,
        toAccountId,
        amount: millimes,
        date: new Date(date).toISOString(),
        description,
        reference: reference || undefined,
      });

      if (res.success) {
        setTndAmount('');
        onSuccess();
      }
    } catch (err) {
      setError(err.message || 'Erreur lors du virement');
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#12231A]/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full sm:max-w-md bg-white border border-[#E3ECE5] rounded-t-[2.5rem] sm:rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#F0F4F1]">
          <h3 className="text-base font-extrabold text-[#12231A] flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-[#163323]" /> Virement Interne
          </h3>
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
          {/* Source Account */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Compte Source (Débit)</label>
            <select
              value={fromAccountId}
              onChange={(e) => setFromAccountId(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            >
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          {/* Destination Account */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Compte Destination (Crédit)</label>
            <select
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-semibold focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            >
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Montant du Virement (TND)</label>
            <div className="relative">
              <input
                type="text"
                required
                value={tndAmount}
                onChange={(e) => setTndAmount(e.target.value)}
                placeholder="ex: 2000.000"
                className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-mono text-base font-extrabold focus:outline-none focus:border-[#163323] focus:bg-white transition"
              />
              <span className="absolute right-3.5 top-3 text-xs text-[#8A9C91] font-bold">TND</span>
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[#12231A] font-bold mb-1.5">Motif du virement</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] font-medium focus:outline-none focus:border-[#163323] focus:bg-white text-xs sm:text-sm transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 py-3.5 px-4 rounded-full bg-[#143828] hover:bg-[#0E271C] text-white font-extrabold shadow-lg shadow-[#143828]/25 transition disabled:opacity-50 active:scale-98"
          >
            {loading ? 'Exécution...' : 'Confirmer le virement entre comptes'}
          </button>
        </form>
      </div>
    </div>
  );
}
