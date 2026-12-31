'use client';

import React from 'react';

export function BrandMark({ size = 40, className = '' }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-[13px] bg-gradient-to-br from-[#21573B] via-[#143828] to-[#0A1F15] flex items-center justify-center shadow-md shadow-[#143828]/25 ring-1 ring-inset ring-white/15 shrink-0 ${className}`}
    >
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Top tucked mint cash bill / card peeking out of wallet */}
        <path
          d="M5.5 7.5C5.5 5.84315 6.84315 4.5 8.5 4.5H16.5C17.8807 4.5 19 5.61929 19 7V8H5.5V7.5Z"
          fill="#8CD4AE"
        />
        {/* Main sleek crisp white wallet body */}
        <rect x="3.5" y="7.5" width="17" height="12" rx="3.5" fill="#FFFFFF" />
        {/* Right emerald wallet clasp tab */}
        <path
          d="M14.5 11.25H20.5V15.75H14.5C13.2574 15.75 12.25 14.7426 12.25 13.5C12.25 12.2574 13.2574 11.25 14.5 11.25Z"
          fill="#143828"
        />
        {/* Mint clasp button */}
        <circle cx="15" cy="13.5" r="1.25" fill="#8CD4AE" />
      </svg>
    </div>
  );
}

export default function BrandLogo({ variant = 'light', subtitle = 'Gestion Bancaire Privée' }) {
  const isDark = variant === 'dark';

  return (
    <div className="flex items-center space-x-3 group min-w-0">
      <BrandMark
        size={40}
        className="group-hover:scale-105 transition-transform duration-200"
      />
      <div className="min-w-0">
        <div className="flex items-baseline gap-1">
          <span
            className={`text-base sm:text-[17px] font-black tracking-tight leading-tight ${
              isDark ? 'text-white' : 'text-[#12231A]'
            }`}
          >
            Sosab
          </span>
          <span
            className={`text-base sm:text-[17px] font-extrabold tracking-tight leading-tight ${
              isDark ? 'text-[#8CD4AE]' : 'text-[#1E563B]'
            }`}
          >
            Cash
          </span>
        </div>
        <p
          className={`text-[11px] font-medium truncate ${
            isDark ? 'text-[#8EB39D]' : 'text-[#6C7F74]'
          }`}
        >
          {subtitle}
        </p>
      </div>
    </div>
  );
}
