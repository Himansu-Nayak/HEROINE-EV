import React from 'react';

interface IconProps {
  name: string;
  className?: string;
  filled?: boolean;
  ariaHidden?: boolean;
}

export function Icon({
  name,
  className = 'text-[20px]',
  filled = false,
  ariaHidden = true,
}: IconProps) {
  return (
    <span
      className={`material-symbols-outlined leading-none ${className}`}
      style={filled ? { fontVariationSettings: '"FILL" 1' } : undefined}
      aria-hidden={ariaHidden}
    >
      {name}
    </span>
  );
}
