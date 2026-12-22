import React from 'react';
import { RouteTransition } from '@/components/motion/RouteTransition';

export default function ConsumerTemplate({ children }: { children: React.ReactNode }) {
  return <RouteTransition>{children}</RouteTransition>;
}
