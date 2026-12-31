'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import MoneyDisplay from '@/components/MoneyDisplay';
import CashFlowTrendChart from '@/components/CashFlowTrendChart';
import MonthYearPicker, { MONTHS_FR } from '@/components/MonthYearPicker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

export default function ReportsPage() {
  const router = useRouter();
  const [report, setReport] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(2);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [activeTab, setActiveTab] = useState('spending'); // 'spending' | 'income' | 'savings' | 'goals'

  useEffect(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
  }, []);

  useEffect(() => {
    fetchReportData();
  }, [selectedMonth, selectedYear]);

  async function fetchReportData() {
    setLoading(true);
    try {
      const [repRes, chartRes] = await Promise.all([
        api.getMonthlyReport({ month: selectedMonth, year: selectedYear }),
        api.getMonthlyChart({ year: selectedYear }),
      ]);
      if (repRes.success) setReport(repRes.data);
      if (chartRes.success) setChartData(chartRes.data.months || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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

  // Colors matching Phone 3 in the reference image
  const PIE_COLORS = ['#143828', '#2D6A4F', '#52B788', '#74C69D', '#B7E4C7', '#D8F3DC'];

  // Categories list from API
  const expenseCategories =
    report?.categories
      ?.filter((c) => c.type === (activeTab === 'income' ? 'income' : 'expense'))
      ?.map((cat, idx) => ({
        name: cat.categoryName,
        value: cat.totalAmount / 1000,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      })) || [];

  const totalSpentTnd = (report?.combined?.expenses || 0) / 1000;
  const totalIncomeTnd = (report?.combined?.income || 0) / 1000;

  return (
    <div className="max-w-md mx-auto sm:max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-5">
      {/* 1. TOP HEADER (Back arrow, Analytics title, Calendar selector) */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push('/dashboard')}
          className="w-10 h-10 rounded-full bg-white border border-[#E8ECE6] flex items-center justify-center text-[#143828] hover:bg-[#EBF0EA] transition shadow-2xs"
          title="Retour au tableau de bord"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2px]" />
        </button>

        <h1 className="text-lg font-black text-[#132219]">Analytics</h1>

        <MonthYearPicker
          month={selectedMonth}
          year={selectedYear}
          allowFullYear={false}
          onChange={(m, y) => {
            setSelectedMonth(m);
            setSelectedYear(y);
          }}
        />
      </div>

      {/* 2. PILL TABS ROW (Spending, Income, Savings, Goals) */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveTab('spending')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
            activeTab === 'spending'
              ? 'bg-[#143828] text-white shadow-md shadow-[#143828]/20'
              : 'bg-transparent text-[#708376] hover:text-[#132219]'
          }`}
        >
          Spending
        </button>
        <button
          onClick={() => setActiveTab('income')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
            activeTab === 'income'
              ? 'bg-[#143828] text-white shadow-md shadow-[#143828]/20'
              : 'bg-transparent text-[#708376] hover:text-[#132219]'
          }`}
        >
          Income
        </button>
        <button
          onClick={() => setActiveTab('savings')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
            activeTab === 'savings'
              ? 'bg-[#143828] text-white shadow-md shadow-[#143828]/20'
              : 'bg-transparent text-[#708376] hover:text-[#132219]'
          }`}
        >
          Savings
        </button>
        <button
          onClick={() => setActiveTab('goals')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
            activeTab === 'goals'
              ? 'bg-[#143828] text-white shadow-md shadow-[#143828]/20'
              : 'bg-transparent text-[#708376] hover:text-[#132219]'
          }`}
        >
          Goals
        </button>
      </div>

      {/* 3. YOUR SPENDING DONUT SECTION (Phone 3 in image) */}
      <div className="bg-white border border-[#E8ECE6] rounded-[2rem] p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[#132219]">
            {activeTab === 'income' ? 'Your Income' : 'Your Spending'}
          </h2>
          <span className="text-xs font-bold text-[#708376]">
            {months.find((m) => m.num === selectedMonth)?.name} {selectedYear}
          </span>
        </div>

        {/* Center Donut Chart with Total Spent */}
        <div className="relative w-full h-56 flex items-center justify-center">
          {expenseCategories.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseCategories}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={3}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {expenseCategories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [`${val.toLocaleString('fr-TN')} TND`, 'Montant']}
                  contentStyle={{
                    backgroundColor: '#143828',
                    borderRadius: '16px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-40 h-40 rounded-full border-8 border-[#EBF0EA] flex items-center justify-center text-xs text-[#708376]">
              Aucune opération
            </div>
          )}

          {/* Donut Center Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl sm:text-2xl font-black text-[#132219]">
              {(activeTab === 'income' ? totalIncomeTnd : totalSpentTnd).toLocaleString('fr-TN', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </span>
            <span className="text-[11px] font-bold text-[#708376] mt-0.5">
              {activeTab === 'income' ? 'Total Entrées (TND)' : 'Total Dépensé (TND)'}
            </span>
          </div>
        </div>

        {/* Category Legend with Colored Dots (2 columns matching Phone 3) */}
        {expenseCategories.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#F0F3EF]">
            {expenseCategories.slice(0, 6).map((cat, idx) => (
              <div key={idx} className="flex items-center space-x-2 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="font-semibold text-[#132219] truncate">{cat.name}</span>
                <span className="text-[10px] text-[#708376] ml-auto">
                  {cat.value.toLocaleString('fr-TN')} TND
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. UNDER BUDGET CALLOUT BANNER (Exact Green Sprout Card from Phone 3) */}
      <div className="bg-[#EBF4EE] border border-[#DCEDE1] p-4.5 rounded-[1.75rem] flex items-center justify-between shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#D8EEDB] text-[#143828] flex items-center justify-center text-lg">
            🌱
          </div>
          <div>
            <h3 className="text-xs font-black text-[#143828]">Trésorerie sous contrôle !</h3>
            <p className="text-[11px] text-[#557560] font-medium mt-0.5">
              Excellente gestion : vos entrées couvrent 100% de vos engagements.
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#143828]" />
      </div>

      {/* 5. SPENDING TREND (Bar chart with rounded pill bars from Phone 3) */}
      <div className="bg-white border border-[#E8ECE6] rounded-[2rem] p-6 shadow-2xs space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[#132219]">Spending Trend</h2>
          <span className="text-xs font-bold text-[#143828] bg-[#EBF0EA] px-3 py-1 rounded-full">
            {selectedYear}
          </span>
        </div>
        <CashFlowTrendChart data={chartData} />
      </div>
    </div>
  );
}
