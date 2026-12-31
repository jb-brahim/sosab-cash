'use client';

import React from 'react';
import { parseTndParts } from '@/lib/formatters';

export default function MoneyDisplay({
  millimes = 0,
  size = 'md', // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  showSign = false,
  className = '',
  currencyClass = 'text-[11px] text-[#7C9084] font-bold ml-1',
}) {
  const { isNegative, dinars, millimes: mils } = parseTndParts(millimes);

  const sizeClasses = {
    xs: 'text-sm font-extrabold tracking-tight',
    sm: 'text-[15px] sm:text-base font-extrabold tracking-tight',
    md: 'text-base sm:text-lg font-black tracking-tight',
    lg: 'text-2xl sm:text-3xl font-black tracking-tight',
    xl: 'text-[2rem] sm:text-[2.6rem] font-black tracking-tight leading-none',
  };

  const sign = isNegative ? '−' : showSign && millimes > 0 ? '+' : '';

  return (
    <span className={`inline-flex items-baseline tabular-nums whitespace-nowrap ${className}`}>
      <span className={sizeClasses[size] || sizeClasses.md}>
        {sign}
        {dinars}.{mils}
      </span>
      <span className={currencyClass}>TND</span>
    </span>
  );
}
