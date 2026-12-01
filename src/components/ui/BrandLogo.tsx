import React from 'react';
import Link from 'next/link';

export function BrandLogo({
  href = '/',
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-space-sm group focus-visible:outline-2 focus-visible:outline-brand-pink rounded-full pr-1"
      aria-label="HEROINE-EV Home"
    >
      {/* Crisp vector emblem matching Stitch geometric mark */}
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-300 group-hover:scale-105"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="10"
          fill="#161616"
          stroke="#242424"
          strokeWidth="1.5"
        />
        <path
          d="M10 10V26M26 10V26M10 18H26"
          stroke="#FFFFFF"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <circle cx="18" cy="18" r="3" fill="#16A66A" />
        <path
          d="M23.5 11.5L26 9"
          stroke="#F04491"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="font-headline-sm text-headline-sm uppercase tracking-wider text-pure-white group-hover:text-primary transition-colors">
          HEROINE<span className="text-primary">·EV</span>
        </span>
      )}
    </Link>
  );
}
