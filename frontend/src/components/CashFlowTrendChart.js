'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';

export default function CashFlowTrendChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-[#708376] text-xs font-medium">
        Aucune donnée disponible pour cette année
      </div>
    );
  }

  // Format data for the Spending Trend bar chart matching Phone 3
  const currentMonthNum = new Date().getMonth() + 1;

  const formattedData = data.map((d) => ({
    name: d.monthName,
    num: d.month,
    expense: d.expenseTnd,
    income: d.incomeTnd,
    net: d.netTnd,
    isCurrent: d.month === currentMonthNum,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-[#143828] text-white p-3 rounded-2xl shadow-xl text-xs space-y-1">
          <p className="font-bold text-[#A7E8C2] border-b border-white/10 pb-1">{label}</p>
          <p className="text-white font-black flex justify-between gap-3">
            <span>Dépenses:</span>
            <span>{item.expense?.toLocaleString('fr-TN')} TND</span>
          </p>
          <p className="text-[#CBD9CE] font-medium flex justify-between gap-3">
            <span>Entrées:</span>
            <span>+{item.income?.toLocaleString('fr-TN')} TND</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-56 sm:h-64 pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formattedData} margin={{ top: 15, right: 5, left: -25, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F3EF" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#708376"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis stroke="#708376" fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
          {/* Rounded vertical pill bars: Inactive months are soft sage #BAC9BF, active month is deep forest pine #143828 */}
          <Bar dataKey="expense" radius={[8, 8, 0, 0]} maxBarSize={28}>
            {formattedData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.isCurrent ? '#143828' : '#BAC9BF'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
