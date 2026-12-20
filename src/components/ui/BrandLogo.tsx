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
      className="flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-brand-pink rounded-lg pr-1 shrink-0"
      aria-label="HEROINE-EV Home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/brand/heroine-ev-emblem.png"
        alt="HEROINE-EV Emblem"
        width={255}
        height={231}
        decoding="sync"
        className="h-8 w-auto object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
      />
      {!compact && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/assets/brand/heroine-ev-wordmark.png"
          alt="HEROINE-EV — Odisha. Powered by Electric."
          width={1093}
          height={305}
          decoding="sync"
          className="h-5 sm:h-7 w-auto object-contain shrink-0"
        />
      )}
    </Link>
  );
}
