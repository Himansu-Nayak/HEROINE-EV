import React from 'react';
import type { Metadata } from 'next';
import { DealerDetailClient } from '@/components/dealers/DealerDetailClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/[-_]+/g, ' ').trim();
  const display = label ? label.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Network Entry';

  return {
    title: `${display} — Network Registry Entry (Verification Pending)`,
    description:
      'Historic or requested HEROINE-EV network registry entry for Odisha. Physical locations and partner details are published only after documentary verification.',
    alternates: { canonical: `/dealers/${slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function DealerSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DealerDetailClient slug={slug} />;
}
