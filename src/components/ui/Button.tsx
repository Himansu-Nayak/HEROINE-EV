import React from 'react';
import Link from 'next/link';

type ButtonVariant = 'primary' | 'secondary' | 'secondary-outline' | 'ghost';

interface CommonProps {
  variant?: ButtonVariant;
  className?: string;
  children: React.ReactNode;
}

type ButtonAsButton = CommonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = CommonProps & {
  href: string;
  target?: string;
  rel?: string;
  'aria-label'?: string;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-deep-black hover:bg-primary-fixed hover:scale-[1.02] halo-green',
  secondary:
    'bg-secondary-container text-pure-white hover:bg-brand-pink hover:text-pure-white halo-pink',
  'secondary-outline':
    'border border-brand-pink bg-transparent text-pure-white hover:bg-brand-pink hover:text-pure-white',
  ghost:
    'border border-surface-border bg-surface-dark/70 backdrop-blur-md text-pure-white hover:border-primary hover:text-primary',
};

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...rest
}: ButtonAsButton | ButtonAsLink) {
  const base =
    'inline-flex items-center justify-center gap-space-sm rounded-full font-badge-pill text-badge-pill uppercase tracking-widest transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed px-space-lg py-3';

  const classes = `${base} ${variantClasses[variant]} ${className}`;

  if ('href' in rest && rest.href !== undefined) {
    const { href, ...linkProps } = rest;
    return (
      <Link href={href} className={classes} {...linkProps}>
        {children}
      </Link>
    );
  }

  const { type = 'button', ...buttonProps } =
    rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button type={type} {...buttonProps} className={classes}>
      {children}
    </button>
  );
}
