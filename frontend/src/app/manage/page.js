'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { inputToMillimes } from '@/lib/formatters';
import MoneyDisplay from '@/components/MoneyDisplay';
import {
  Building2,
  Users,
  Plus,
  Trash2,
  Pencil,
  X,
  ShieldCheck,
  User,
  AlertTriangle,
  CheckCircle2,
  Power,
} from 'lucide-react';

export default function ManagePage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('banks'); // 'banks' | 'users'
  const [accounts, setAccounts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Bank Account Modal (Create / Edit)
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [bankNameInput, setBankNameInput] = useState('');
  const [bankInstitution, setBankInstitution] = useState('');
  const [bankNumber, setBankNumber] = useState('');
  const [bankInitialTnd, setBankInitialTnd] = useState('0');
  const [bankInitialDate, setBankInitialDate] = useState('2026-01-01');
  const [bankError, setBankError] = useState('');
  const [bankSaving, setBankSaving] = useState(false);

  // User Modal (Create)
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [uFullName, setUFullName] = useState('');
  const [uUsername, setUUsername] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState('viewer');
  const [userError, setUserError] = useState('');
  const [userSaving, setUserSaving] = useState(false);

  // Delete Confirm Modal
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'bank'|'user', id, name }
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      router.replace('/dashboard');
    }
  }, [user, authLoading, isAdmin, router]);

  useEffect(() => {
    if (user && isAdmin) {
      loadData();
    }
  }, [user, isAdmin]);

  async function loadData() {
    setLoading(true);
    try {
      const [accRes, usersRes] = await Promise.all([api.getAccounts(), api.getUsers()]);
      if (accRes.success) setAccounts(accRes.data || []);
      if (usersRes.success) setUsers(usersRes.data || []);
    } catch (err) {
      console.error('Error loading management data:', err);
    } finally {
      setLoading(false);
    }
  }

  function showToast(msg) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  }

  function openCreateBank() {
    setEditingBank(null);
    setBankNameInput('');
    setBankInstitution('');
    setBankNumber('');
    setBankInitialTnd('0');
    setBankInitialDate('2026-01-01');
    setBankError('');
    setBankModalOpen(true);
  }

  function openEditBank(acc) {
    setEditingBank(acc);
    setBankNameInput(acc.name || '');
    setBankInstitution(acc.bankName || '');
    setBankNumber(acc.accountNumber || '');
    setBankInitialTnd(((acc.initialBalance || 0) / 1000).toFixed(3));
    setBankInitialDate(
      acc.initialBalanceDate
        ? new Date(acc.initialBalanceDate).toISOString().split('T')[0]
        : '2026-01-01'
    );
    setBankError('');
    setBankModalOpen(true);
  }

  async function handleSaveBank(e) {
    e.preventDefault();
    setBankError('');
    setBankSaving(true);

    try {
      const payload = {
        name: bankNameInput.trim(),
        bankName: bankInstitution.trim(),
        accountNumber: bankNumber.trim(),
        currency: 'TND',
        initialBalance: inputToMillimes(bankInitialTnd),
        initialBalanceDate: bankInitialDate,
      };

      if (editingBank) {
        const res = await api.updateAccount(editingBank._id, payload);
        if (res.success) {
          showToast(`Compte « ${payload.name} » mis à jour`);
          setBankModalOpen(false);
          loadData();
        }
      } else {
        const res = await api.createAccount(payload);
        if (res.success) {
          showToast(`Compte bancaire « ${payload.name} » ajouté`);
          setBankModalOpen(false);
          loadData();
        }
      }
    } catch (err) {
      setBankError(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setBankSaving(false);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setUserError('');
    setUserSaving(true);

    try {
      const res = await api.createUser({
        fullName: uFullName.trim(),
        username: uUsername.trim().toLowerCase(),
        password: uPassword,
        role: uRole,
      });

      if (res.success) {
        showToast(`Utilisateur « ${uUsername} » créé`);
        setUserModalOpen(false);
        setUFullName('');
        setUUsername('');
        setUPassword('');
        setURole('viewer');
        loadData();
      }
    } catch (err) {
      setUserError(err.message || 'Erreur lors de la création');
    } finally {
      setUserSaving(false);
    }
  }

  async function handleToggleUserActive(u) {
    try {
      await api.updateUser(u._id, { isActive: !u.isActive });
      showToast(
        u.isActive ? `Compte « ${u.username} » désactivé` : `Compte « ${u.username} » réactivé`
      );
      loadData();
    } catch (err) {
      showToast(err.message || 'Action impossible');
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      if (confirmDelete.type === 'bank') {
        await api.deleteAccount(confirmDelete.id);
        showToast(`Compte bancaire « ${confirmDelete.name} » supprimé`);
      } else {
        await api.deleteUser(confirmDelete.id);
        showToast(`Utilisateur « ${confirmDelete.name} » supprimé`);
      }
      setConfirmDelete(null);
      loadData();
    } catch (err) {
      showToast(err.message || 'Erreur lors de la suppression');
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  if (authLoading || !isAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#173E2B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 space-y-6 animate-page-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6C7F74]">
            Administration
          </span>
          <h2 className="text-2xl font-black text-[#12231A] tracking-tight">
            Comptes & Accès
          </h2>
          <p className="text-xs text-[#6C7F74] font-medium mt-0.5">
            Ajouter, modifier ou supprimer les comptes bancaires et les accès utilisateurs
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === 'banks' ? (
            <button
              type="button"
              onClick={openCreateBank}
              className="inline-flex items-center gap-1.5 bg-[#173E2B] hover:bg-[#112E20] active:scale-97 text-white text-xs font-extrabold px-4 py-2.5 rounded-full shadow-md shadow-[#173E2B]/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5px]" />
              <span>Ajouter un compte bancaire</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setUserError('');
                setUserModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#173E2B] hover:bg-[#112E20] active:scale-97 text-white text-xs font-extrabold px-4 py-2.5 rounded-full shadow-md shadow-[#173E2B]/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5px]" />
              <span>Ajouter un utilisateur</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-[#E9F2EC] border border-[#D4E4D9] text-[#173E2B] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Tabs Switcher */}
      <div className="inline-flex items-center bg-white border border-[#E3ECE5] p-1 rounded-full shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('banks')}
          className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
            activeTab === 'banks'
              ? 'bg-[#173E2B] text-white shadow-xs'
              : 'text-[#6C7F74] hover:text-[#12231A]'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Comptes Bancaires ({accounts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
            activeTab === 'users'
              ? 'bg-[#173E2B] text-white shadow-xs'
              : 'text-[#6C7F74] hover:text-[#12231A]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Utilisateurs ({users.length})</span>
        </button>
      </div>

      {/* TAB 1: BANK ACCOUNTS */}
      {activeTab === 'banks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {accounts.map((acc, idx) => (
            <div
              key={acc._id}
              className="bg-white border border-[#E3ECE5] rounded-[1.75rem] p-5 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-[#173E2B] text-[#8CD4AE]'
                        : 'bg-[#EEF3EF] text-[#173E2B]'
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black text-[#12231A] truncate">{acc.name}</h3>
                    <p className="text-xs text-[#6C7F74] font-medium truncate">
                      {acc.bankName || 'Banque'} {acc.accountNumber ? `• ${acc.accountNumber}` : ''}
                    </p>
                  </div>
                </div>

                <span className="text-[10px] font-extrabold bg-[#E9F2EC] text-[#173E2B] px-2.5 py-0.5 rounded-full shrink-0">
                  {acc.currency || 'TND'}
                </span>
              </div>

              <div className="rounded-2xl bg-[#F6F7F4] border border-[#E8EEE9] p-4 space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6C7F74] block">
                  Solde actuel calculé
                </span>
                <MoneyDisplay millimes={acc.calculatedBalance || 0} size="lg" className="text-[#12231A]" />
                <p className="text-[11px] text-[#7C9084] font-medium pt-1">
                  Solde initial : {((acc.initialBalance || 0) / 1000).toFixed(3)} TND (au{' '}
                  {new Date(acc.initialBalanceDate).toLocaleDateString('fr-TN')})
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openEditBank(acc)}
                  className="flex-1 py-2.5 px-3 rounded-full bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Modifier</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete({ type: 'bank', id: acc._id, name: acc.name })
                  }
                  className="py-2.5 px-3.5 rounded-full bg-[#F5E9E2] hover:bg-[#ECD7CB] text-[#9A4632] text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Supprimer</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: USER ACCOUNTS */}
      {activeTab === 'users' && (
        <div className="bg-white border border-[#E3ECE5] rounded-[1.75rem] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9FAF8] border-b border-[#F0F3EF] text-[10px] font-extrabold uppercase tracking-wider text-[#6C7F74]">
                  <th className="py-3.5 px-5">Utilisateur</th>
                  <th className="py-3.5 px-4">Identifiant</th>
                  <th className="py-3.5 px-4">Rôle</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F5F2] text-xs">
                {users.map((u) => {
                  const isSelf = String(u._id) === String(user._id);
                  return (
                    <tr key={u._id} className="hover:bg-[#FAFBF9] transition">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              u.role === 'admin'
                                ? 'bg-[#173E2B] text-[#8CD4AE]'
                                : 'bg-[#EEF3EF] text-[#173E2B]'
                            }`}
                          >
                            {u.role === 'admin' ? (
                              <ShieldCheck className="w-4 h-4" />
                            ) : (
                              <User className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-extrabold text-[#12231A]">
                              {u.fullName}
                              {isSelf && (
                                <span className="ml-1.5 text-[10px] text-[#6C7F74] font-semibold">
                                  (Vous)
                                </span>
                              )}
                            </p>
                            {u.lastLogin && (
                              <p className="text-[10px] text-[#8A9C91]">
                                Dernière connexion :{' '}
                                {new Date(u.lastLogin).toLocaleDateString('fr-TN')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#35483D]">
                        @{u.username}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            u.role === 'admin'
                              ? 'bg-[#173E2B] text-white'
                              : 'bg-[#EEF3EF] text-[#173E2B]'
                          }`}
                        >
                          {u.role === 'admin' ? 'Comptable (Admin)' : 'Direction (Boss)'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            u.isActive
                              ? 'bg-[#E9F2EC] text-[#173E2B]'
                              : 'bg-[#F5E9E2] text-[#9A4632]'
                          }`}
                        >
                          {u.isActive ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {!isSelf && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u)}
                              title={u.isActive ? 'Désactiver' : 'Réactiver'}
                              className="p-2 rounded-xl bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] transition cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({ type: 'user', id: u._id, name: u.username })
                              }
                              title="Supprimer l'utilisateur"
                              className="p-2 rounded-xl bg-[#F5E9E2] hover:bg-[#ECD7CB] text-[#9A4632] transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Bank Account Modal */}
      {bankModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setBankModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-[#12231A]">
                {editingBank ? 'Modifier le compte bancaire' : 'Nouveau compte bancaire'}
              </h3>
              <button
                type="button"
                onClick={() => setBankModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bankError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold">
                {bankError}
              </div>
            )}

            <form onSubmit={handleSaveBank} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#12231A] mb-1">Nom du compte</label>
                <input
                  type="text"
                  required
                  value={bankNameInput}
                  onChange={(e) => setBankNameInput(e.target.value)}
                  placeholder="ex: Sosab, Entreprise, Compte Épargne..."
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-semibold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#12231A] mb-1">Banque</label>
                  <input
                    type="text"
                    value={bankInstitution}
                    onChange={(e) => setBankInstitution(e.target.value)}
                    placeholder="ex: BIAT, Attijari, Amen..."
                    className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-semibold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12231A] mb-1">N° de compte</label>
                  <input
                    type="text"
                    value={bankNumber}
                    onChange={(e) => setBankNumber(e.target.value)}
                    placeholder="ex: **** 9012"
                    className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-medium text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#12231A] mb-1">Solde initial (TND)</label>
                  <input
                    type="text"
                    required
                    value={bankInitialTnd}
                    onChange={(e) => setBankInitialTnd(e.target.value)}
                    placeholder="ex: 10000.000"
                    className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-extrabold tabular-nums text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12231A] mb-1">Date initiale</label>
                  <input
                    type="date"
                    required
                    value={bankInitialDate}
                    onChange={(e) => setBankInitialDate(e.target.value)}
                    className="w-full py-2.5 px-3 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-semibold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={bankSaving}
                className="w-full mt-2 py-3 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white font-extrabold text-sm shadow-lg shadow-[#173E2B]/25 transition disabled:opacity-50"
              >
                {bankSaving
                  ? 'Enregistrement...'
                  : editingBank
                  ? 'Enregistrer les modifications'
                  : 'Créer le compte bancaire'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {userModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setUserModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-[#12231A]">Nouvel utilisateur</h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {userError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold">
                {userError}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#12231A] mb-1">Nom complet</label>
                <input
                  type="text"
                  required
                  value={uFullName}
                  onChange={(e) => setUFullName(e.target.value)}
                  placeholder="ex: Ahmed Ben Ali"
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-semibold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-[#12231A] mb-1">Nom d'utilisateur</label>
                <input
                  type="text"
                  required
                  value={uUsername}
                  onChange={(e) => setUUsername(e.target.value)}
                  placeholder="ex: direction2"
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-semibold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-[#12231A] mb-1">
                  Mot de passe (min. 8 caractères)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={uPassword}
                  onChange={(e) => setUPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl font-semibold text-[#12231A] focus:outline-none focus:border-[#173E2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-[#12231A] mb-1.5">Rôle</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setURole('viewer')}
                    className={`py-2.5 px-3 rounded-xl font-extrabold border transition ${
                      uRole === 'viewer'
                        ? 'bg-[#173E2B] text-white border-[#173E2B]'
                        : 'bg-[#F7F8F5] text-[#6C7F74] border-[#E8EEE9]'
                    }`}
                  >
                    Direction (Boss)
                  </button>
                  <button
                    type="button"
                    onClick={() => setURole('admin')}
                    className={`py-2.5 px-3 rounded-xl font-extrabold border transition ${
                      uRole === 'admin'
                        ? 'bg-[#173E2B] text-white border-[#173E2B]'
                        : 'bg-[#F7F8F5] text-[#6C7F74] border-[#E8EEE9]'
                    }`}
                  >
                    Comptable (Admin)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={userSaving}
                className="w-full mt-2 py-3 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white font-extrabold text-sm shadow-lg shadow-[#173E2B]/25 transition disabled:opacity-50"
              >
                {userSaving ? 'Création...' : "Créer l'utilisateur"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-2.5 text-[#9A4632]">
              <div className="w-10 h-10 rounded-2xl bg-[#F5E9E2] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black">Confirmer la suppression</h3>
            </div>

            <p className="text-xs text-[#6C7F74] leading-relaxed">
              {confirmDelete.type === 'bank' ? (
                <>
                  Voulez-vous vraiment supprimer le compte bancaire{' '}
                  <strong className="text-[#12231A]">« {confirmDelete.name} »</strong> ainsi que
                  ses opérations et traites liées ? Cette action est irréversible.
                </>
              ) : (
                <>
                  Voulez-vous vraiment supprimer l'accès utilisateur{' '}
                  <strong className="text-[#12231A]">@{confirmDelete.name}</strong> ?
                </>
              )}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="py-2.5 px-4 rounded-full bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] text-xs font-extrabold transition"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="py-2.5 px-4 rounded-full bg-[#9A4632] hover:bg-[#7F3625] text-white text-xs font-extrabold transition disabled:opacity-50"
              >
                {deleting ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
