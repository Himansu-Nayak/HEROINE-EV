import React from 'react';

export function Container({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`w-full px-margin-mobile lg:px-margin mx-auto max-w-[1440px] ${className}`}>
      {children}
    </div>
  );
}
