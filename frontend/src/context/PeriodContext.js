'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

const PeriodContext = createContext(null);

export function PeriodProvider({ children }) {
  const [selectedMonth, setSelectedMonth] = useState(1);
  const [selectedYear, setSelectedYear] = useState(2026);

  useEffect(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
  }, []);

  function setPeriod(month, year) {
    setSelectedMonth(month);
    setSelectedYear(year);
  }

  return (
    <PeriodContext.Provider
      value={{ selectedMonth, selectedYear, setSelectedMonth, setSelectedYear, setPeriod }}
    >
      {children}
    </PeriodContext.Provider>
  );
}

export function usePeriod() {
  const ctx = useContext(PeriodContext);
  if (!ctx) {
    throw new Error('usePeriod must be used within a PeriodProvider');
  }
  return ctx;
}
