'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';

export const MONTHS_FR = [
  { num: 1, name: 'Janvier', short: 'Jan' },
  { num: 2, name: 'Février', short: 'Fév' },
  { num: 3, name: 'Mars', short: 'Mar' },
  { num: 4, name: 'Avril', short: 'Avr' },
  { num: 5, name: 'Mai', short: 'Mai' },
  { num: 6, name: 'Juin', short: 'Juin' },
  { num: 7, name: 'Juillet', short: 'Juil' },
  { num: 8, name: 'Août', short: 'Août' },
  { num: 9, name: 'Septembre', short: 'Sep' },
  { num: 10, name: 'Octobre', short: 'Oct' },
  { num: 11, name: 'Novembre', short: 'Nov' },
  { num: 12, name: 'Décembre', short: 'Déc' },
];

export default function MonthYearPicker({ month, year, onChange, allowFullYear = true }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [viewYear, setViewYear] = useState(year);
  const [today, setToday] = useState({ month: 1, year: 2026 });

  useEffect(() => {
    setMounted(true);
    const now = new Date();
    setToday({ month: now.getMonth() + 1, year: now.getFullYear() });
  }, []);

  useEffect(() => {
    setViewYear(year);
  }, [year, open]);

  const isFullYear = month === 'all';
  const currentMonthObj = MONTHS_FR.find((m) => m.num === month) || MONTHS_FR[0];

  function handleSelectMonth(mNum) {
    onChange(mNum, viewYear);
    setOpen(false);
  }

  function handleSelectFullYear() {
    onChange('all', viewYear);
    setOpen(false);
  }

  function handleThisMonth() {
    onChange(today.month, today.year);
    setOpen(false);
  }

  return (
    <>
      {/* Trigger Pill Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center space-x-1.5 bg-white border border-[#E3ECE5] hover:bg-[#EEF3EF] active:scale-97 px-3 py-2 rounded-full shadow-2xs transition-all cursor-pointer"
        aria-label="Choisir le mois ou l'année"
      >
        <Calendar className="w-3.5 h-3.5 text-[#163323] shrink-0" />
        <span className="text-xs font-bold text-[#163323] whitespace-nowrap">
          {isFullYear ? `Année ${year}` : `${currentMonthObj.short}. ${year}`}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#6C7F74] shrink-0" />
      </button>

      {/* Centered Modal portaled to document.body so sticky/blur headers never clip it */}
      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
            onClick={() => setOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-[2rem] border border-[#E3ECE5] shadow-2xl p-5 sm:p-6 space-y-4"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#12231A]">Choisir la période</h3>
                  <p className="text-[11px] text-[#6C7F74] font-medium">
                    Par mois ou sur toute l'année
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#F7F8F5] hover:bg-[#EEF3EF] flex items-center justify-center text-[#6C7F74] hover:text-[#12231A] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Year Switcher */}
              <div className="flex items-center justify-between bg-[#F7F8F5] border border-[#E8EEE9] rounded-2xl p-1.5">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 1)}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] hover:bg-[#EEF3EF] active:scale-95 transition"
                  aria-label="Année précédente"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5px]" />
                </button>

                <span className="text-base font-black text-[#12231A] tracking-tight">
                  {viewYear}
                </span>

                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 1)}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E3ECE5] flex items-center justify-center text-[#163323] hover:bg-[#EEF3EF] active:scale-95 transition"
                  aria-label="Année suivante"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5px]" />
                </button>
              </div>

              {/* Full Year Option */}
              {allowFullYear && (
                <button
                  type="button"
                  onClick={handleSelectFullYear}
                  className={`w-full py-3 px-4 rounded-2xl text-xs font-extrabold transition-all active:scale-98 flex items-center justify-center space-x-2 ${
                    isFullYear && viewYear === year
                      ? 'bg-[#163323] text-white shadow-md shadow-[#163323]/25'
                      : 'bg-[#EEF3EF] text-[#163323] hover:bg-[#DEE8E1] border border-[#DEE8E1]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Toute l'année {viewYear}</span>
                </button>
              )}

              {/* 3x4 Month Grid */}
              <div className="grid grid-cols-3 gap-2">
                {MONTHS_FR.map((m) => {
                  const isSelected = !isFullYear && m.num === month && viewYear === year;
                  const isToday = m.num === today.month && viewYear === today.year;

                  return (
                    <button
                      key={m.num}
                      type="button"
                      onClick={() => handleSelectMonth(m.num)}
                      className={`relative py-2.5 px-2 rounded-2xl text-xs font-bold transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-[#163323] text-white shadow-md shadow-[#163323]/25'
                          : 'bg-[#F7F8F5] text-[#12231A] hover:bg-[#EEF3EF] border border-[#E8EEE9]'
                      }`}
                    >
                      <span>{m.name}</span>
                      {isToday && (
                        <span
                          className={`block w-1.5 h-1.5 rounded-full mx-auto mt-1 ${
                            isSelected ? 'bg-[#74C69D]' : 'bg-[#163323]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Jump to Current Month */}
              <button
                type="button"
                onClick={handleThisMonth}
                className="w-full py-2.5 px-4 rounded-full bg-white hover:bg-[#F7F8F5] text-[#6C7F74] hover:text-[#163323] border border-[#E3ECE5] text-xs font-bold transition active:scale-98"
              >
                Ce mois-ci ({MONTHS_FR[today.month - 1]?.name} {today.year})
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
