import React from 'react';
import { DealerDetailClient } from '@/components/dealers/DealerDetailClient';

export default async function DealerSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DealerDetailClient slug={slug} />;
}
