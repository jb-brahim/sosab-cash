'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import MoneyDisplay from '@/components/MoneyDisplay';
import {
  FileText,
  Plus,
  Send,
  X,
  CheckCheck,
  Clock,
  AlertCircle,
  Bell,
  Info,
  Trash2,
  ChevronRight,
  Building,
  ScrollText,
  CalendarClock,
} from 'lucide-react';

const TAG_STYLES = {
  rapport: {
    label: 'Rapport',
    badge: 'bg-[#E9F2EC] text-[#173E2B] border-[#D4E4D9]',
    iconBg: 'bg-[#173E2B] text-[#8CD4AE]',
    icon: FileText,
  },
  urgent: {
    label: 'Urgent',
    badge: 'bg-[#F5E9E2] text-[#9A4632] border-[#E8D5CA]',
    iconBg: 'bg-[#9A4632] text-[#FDEEE7]',
    icon: AlertCircle,
  },
  rappel: {
    label: 'Rappel',
    badge: 'bg-[#FBF3E4] text-[#8A5A12] border-[#EEDCB8]',
    iconBg: 'bg-[#8A5A12] text-[#FFF8E7]',
    icon: Bell,
  },
  info: {
    label: 'Info',
    badge: 'bg-[#EEF3EF] text-[#3E5748] border-[#DEE8E1]',
    iconBg: 'bg-[#EEF3EF] text-[#173E2B]',
    icon: Info,
  },
};

export default function AccountantNotesSection({ accounts = [] }) {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [notes, setNotes] = useState([]);
  const [traiteAlerts, setTraiteAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Reader modal
  const [activeNote, setActiveNote] = useState(null);

  // Compose modal (Comptable / Admin)
  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('rapport');
  const [accountId, setAccountId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadFeed();
  }, []);

  async function loadFeed() {
    setLoading(true);
    try {
      const [notesRes, traitesRes] = await Promise.all([
        api.getNotes({ limit: 15 }),
        api.getTraites({ status: 'pending' }),
      ]);

      if (notesRes.success) {
        setNotes(notesRes.data || []);
      }

      if (traitesRes.success) {
        const items = traitesRes.data?.items || [];
        const now = new Date();
        const curYear = now.getFullYear();
        const curMonth = now.getMonth(); // 0-indexed
        const nextMonth = (curMonth + 1) % 12;
        const nextMonthYear = curMonth === 11 ? curYear + 1 : curYear;

        const alerts = [];
        for (const t of items) {
          const d = new Date(t.dueDate);
          const dYear = d.getFullYear();
          const dMonth = d.getMonth();

          const isOverdueOrThisMonth =
            dYear < curYear || (dYear === curYear && dMonth <= curMonth);
          const isNextMonth = dYear === nextMonthYear && dMonth === nextMonth;

          if (isOverdueOrThisMonth) {
            const todayMidnight = new Date(curYear, curMonth, now.getDate());
            const dueMidnight = new Date(dYear, dMonth, d.getDate());
            alerts.push({
              ...t,
              alertLevel: 'red', // Current month or overdue
              isPastDue: dueMidnight < todayMidnight,
            });
          } else if (isNextMonth) {
            alerts.push({
              ...t,
              alertLevel: 'yellow', // Next month
              isPastDue: false,
            });
          }
        }

        // Sort: red (this month / overdue) first, then yellow (next month), earliest dueDate first
        alerts.sort((a, b) => {
          if (a.alertLevel !== b.alertLevel) {
            return a.alertLevel === 'red' ? -1 : 1;
          }
          return new Date(a.dueDate) - new Date(b.dueDate);
        });

        setTraiteAlerts(alerts);
      }
    } catch (err) {
      console.error('Error loading feed:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenNote(note) {
    setActiveNote(note);
    if (!isAdmin && !note.isReadByBoss) {
      try {
        const res = await api.markNoteRead(note._id);
        if (res.success) {
          setNotes((prev) =>
            prev.map((n) => (n._id === note._id ? res.data : n))
          );
          setActiveNote(res.data);
        }
      } catch (err) {
        console.error('Error marking note read:', err);
      }
    }
  }

  async function handleCreateNote(e) {
    e.preventDefault();
    setError('');
    if (!title.trim() || !content.trim()) {
      setError('Veuillez remplir le titre et le message');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createNote({
        title: title.trim(),
        content: content.trim(),
        tag,
        accountId: accountId || null,
      });

      if (res.success) {
        setNotes((prev) => [res.data, ...prev]);
        setTitle('');
        setContent('');
        setTag('rapport');
        setAccountId('');
        setShowCompose(false);
      }
    } catch (err) {
      setError(err.message || "Erreur lors de l'envoi");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteNote(id) {
    try {
      await api.deleteNote(id);
      setNotes((prev) => prev.filter((n) => n._id !== id));
      if (activeNote?._id === id) setActiveNote(null);
    } catch (err) {
      console.error('Error deleting note:', err);
    }
  }

  const unreadCount = notes.filter((n) => !n.isReadByBoss).length;
  const hasAnyItems = traiteAlerts.length > 0 || notes.length > 0;

  return (
    <div className="space-y-3">
      {/* Header Row */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-black text-[#12231A] tracking-tight">
            Alertes & Notes
          </h3>
          {!isAdmin && unreadCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-[#173E2B] text-[#8CD4AE] px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8CD4AE]" />
              {unreadCount} {unreadCount > 1 ? 'nouveaux' : 'nouveau'}
            </span>
          )}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setShowCompose(true);
            }}
            className="inline-flex items-center gap-1.5 bg-[#173E2B] hover:bg-[#112E20] active:scale-95 text-white text-xs font-extrabold px-3.5 py-2 rounded-full shadow-sm shadow-[#173E2B]/20 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.6px]" />
            <span>Envoyer au Boss</span>
          </button>
        )}
      </div>

      {/* Unified Alerts + Notes Feed Card */}
      <div className="bg-white border border-[#E3ECE5] rounded-[1.75rem] overflow-hidden shadow-[0_4px_20px_rgba(22,51,35,0.04)]">
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-[#173E2B] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !hasAnyItems ? (
          <div className="p-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF3EF] text-[#173E2B] flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-[#12231A]">
              {isAdmin ? 'Aucun message envoyé pour le moment' : 'Aucune alerte ou note en attente'}
            </p>
            <p className="text-xs text-[#6C7F74] max-w-xs mx-auto">
              {isAdmin
                ? 'Envoyez un résumé, un rapport ou un rappel qui apparaîtra directement sur l’accueil du Boss.'
                : 'Les alertes de traites et les rapports de votre comptable apparaîtront ici.'}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCompose(true)}
                className="mt-1 inline-flex items-center gap-1.5 bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#173E2B] text-xs font-extrabold px-4 py-2 rounded-full transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Envoyer la première note</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#F1F4F1]">
            {/* 1. AUTOMATIC TRAITE NOTIFICATIONS (Red = This Month / Overdue, Yellow = Next Month) */}
            {traiteAlerts.map((t) => {
              const isRed = t.alertLevel === 'red';
              return (
                <button
                  key={`traite-${t._id}`}
                  type="button"
                  onClick={() => router.push('/traites')}
                  className={`w-full text-left p-4 flex items-center justify-between gap-3 transition cursor-pointer ${
                    isRed
                      ? 'bg-[#FEF3F2] hover:bg-[#FEE4E2]/70 active:bg-[#FEE4E2]'
                      : 'bg-[#FFFBEB] hover:bg-[#FEF3C7]/70 active:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`relative w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 shadow-xs ${
                        isRed
                          ? 'bg-[#DC2626] text-white shadow-[#DC2626]/25'
                          : 'bg-[#D97706] text-white shadow-[#D97706]/25'
                      }`}
                    >
                      {isRed ? (
                        <ScrollText className="w-4 h-4 stroke-[2.4px]" />
                      ) : (
                        <CalendarClock className="w-4 h-4 stroke-[2.4px]" />
                      )}
                      {isRed && (
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-white animate-pulse" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                            isRed
                              ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
                              : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                          }`}
                        >
                          {t.isPastDue
                            ? 'Traite échue'
                            : isRed
                            ? 'Traite • Ce mois-ci'
                            : 'Traite • Mois prochain'}
                        </span>
                        {t.accountId?.name && (
                          <span className="text-[10px] font-bold text-[#12231A]/75 bg-white/80 border border-black/5 px-2 py-0.5 rounded-full">
                            {t.accountId.name}
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs sm:text-sm font-extrabold truncate ${
                          isRed ? 'text-[#7F1D1D]' : 'text-[#78350F]'
                        }`}
                      >
                        {t.partyName}
                      </p>

                      <div className="flex items-center flex-wrap gap-2 text-[11px]">
                        <MoneyDisplay
                          millimes={-t.amount}
                          size="xs"
                          className={isRed ? 'text-[#991B1B]' : 'text-[#92400E]'}
                          currencyClass="text-[9px] font-extrabold ml-0.5 opacity-80"
                        />
                        <span
                          className={`text-[10px] font-semibold ${
                            isRed ? 'text-[#B91C1C]/80' : 'text-[#B45309]/85'
                          }`}
                        >
                          • Éch.{' '}
                          {new Date(t.dueDate).toLocaleDateString('fr-TN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isRed ? 'text-[#DC2626]/70' : 'text-[#D97706]/70'
                    }`}
                  />
                </button>
              );
            })}

            {/* 2. ACCOUNTANT REPORTS & NOTES */}
            {notes.map((note) => {
              const style = TAG_STYLES[note.tag] || TAG_STYLES.info;
              const TagIcon = style.icon;
              const isUnreadForBoss = !isAdmin && !note.isReadByBoss;

              return (
                <button
                  key={note._id}
                  type="button"
                  onClick={() => handleOpenNote(note)}
                  className={`w-full text-left p-4 flex items-start justify-between gap-3 hover:bg-[#FAFBF9] active:bg-[#F3F6F3] transition cursor-pointer ${
                    isUnreadForBoss ? 'bg-[#F8FCF9]' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${style.iconBg}`}
                    >
                      <TagIcon className="w-4 h-4 stroke-[2.3px]" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${style.badge}`}
                        >
                          {style.label}
                        </span>
                        {note.accountId?.name && (
                          <span className="text-[10px] font-bold text-[#4C6556] bg-[#F3F6F3] px-2 py-0.5 rounded-full">
                            {note.accountId.name}
                          </span>
                        )}
                        {isUnreadForBoss && (
                          <span className="w-2 h-2 rounded-full bg-[#173E2B]" title="Nouveau" />
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-extrabold text-[#12231A] truncate">
                        {note.title}
                      </p>

                      <p className="text-xs text-[#6C7F74] line-clamp-2 leading-relaxed">
                        {note.content}
                      </p>

                      <div className="flex items-center gap-2 pt-0.5 text-[10px] text-[#8A9C91] font-medium">
                        <span>
                          {new Date(note.createdAt).toLocaleDateString('fr-TN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isAdmin && (
                          <span
                            className={`inline-flex items-center gap-0.5 font-bold ${
                              note.isReadByBoss ? 'text-[#1C4D35]' : 'text-[#8A9C91]'
                            }`}
                          >
                            {note.isReadByBoss ? (
                              <>
                                <CheckCheck className="w-3 h-3" /> Vu par Boss
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" /> Envoyé
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#9FB0A6] shrink-0 mt-3" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Centered Reader Modal */}
      {activeNote && (() => {
        const style = TAG_STYLES[activeNote.tag] || TAG_STYLES.info;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
            onClick={() => setActiveNote(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center flex-wrap gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${style.badge}`}
                  >
                    {style.label}
                  </span>
                  {activeNote.accountId?.name && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#173E2B] bg-[#EEF3EF] px-2.5 py-0.5 rounded-full">
                      <Building className="w-3 h-3" />
                      {activeNote.accountId.name}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveNote(null)}
                  className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-black text-[#12231A] leading-snug">
                  {activeNote.title}
                </h3>
                <p className="text-[11px] text-[#7C9084] font-medium mt-1">
                  De {activeNote.createdBy?.fullName || 'Comptable'} •{' '}
                  {new Date(activeNote.createdAt).toLocaleDateString('fr-TN', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7F8F5] border border-[#E8EEE9] p-4 text-xs sm:text-sm text-[#1E3126] leading-relaxed whitespace-pre-wrap font-medium">
                {activeNote.content}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(activeNote._id)}
                    className="py-2.5 px-4 rounded-full bg-[#F5E9E2] hover:bg-[#ECD7CB] text-[#9A4632] text-xs font-extrabold transition flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Supprimer
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1C4D35]">
                    <CheckCheck className="w-4 h-4" /> Marqué comme lu
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setActiveNote(null)}
                  className="py-2.5 px-5 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white text-xs font-extrabold transition"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Centered Compose Modal (Comptable / Admin Only) */}
      {isAdmin && showCompose && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setShowCompose(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E3ECE5] rounded-[2rem] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#12231A]">Envoyer au Boss</h3>
                <p className="text-[11px] text-[#6C7F74] font-medium">
                  S'affichera directement sur son tableau de bord
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompose(false)}
                className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateNote} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Type de message
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {Object.entries(TAG_STYLES).map(([key, cfg]) => {
                    const selected = tag === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTag(key)}
                        className={`py-2 px-2 rounded-xl text-[11px] font-extrabold transition ${
                          selected
                            ? 'bg-[#173E2B] text-white shadow-xs'
                            : 'bg-[#F7F8F5] text-[#6C7F74] border border-[#E8EEE9] hover:bg-[#EEF3EF]'
                        }`}
                      >
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {accounts.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                    Compte concerné
                  </label>
                  <div className="flex items-center bg-[#F7F8F5] border border-[#E8EEE9] p-1 rounded-full">
                    <button
                      type="button"
                      onClick={() => setAccountId('')}
                      className={`flex-1 py-1.5 px-2 rounded-full text-xs font-bold transition ${
                        accountId === ''
                          ? 'bg-[#173E2B] text-white shadow-xs'
                          : 'text-[#6C7F74]'
                      }`}
                    >
                      Général
                    </button>
                    {accounts.map((acc) => (
                      <button
                        key={acc._id}
                        type="button"
                        onClick={() => setAccountId(acc._id)}
                        className={`flex-1 py-1.5 px-2 rounded-full text-xs font-bold transition truncate ${
                          accountId === acc._id
                            ? 'bg-[#173E2B] text-white shadow-xs'
                            : 'text-[#6C7F74]'
                        }`}
                      >
                        {acc.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Objet / Titre
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ex: Rapport trésorerie fin de mois, Chèque à signer..."
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-xs sm:text-sm font-semibold text-[#12231A] placeholder-[#8A9C91] focus:outline-none focus:border-[#173E2B] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#12231A] mb-1.5">
                  Détails / Rapport
                </label>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Rédigez le résumé, les chiffres clés ou la demande pour le Boss..."
                  className="w-full py-2.5 px-3.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-xs sm:text-sm font-medium text-[#12231A] placeholder-[#8A9C91] focus:outline-none focus:border-[#173E2B] focus:bg-white transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-full bg-[#173E2B] hover:bg-[#112E20] text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-[#173E2B]/25 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Envoi en cours...' : 'Envoyer sur l’accueil du Boss'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
