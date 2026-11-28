import type { ReactNode } from 'react';
import { statusBadge, type StatusBadgeVariant } from './StatusBadge.styles';

interface StatusBadgeProps {
  variant: StatusBadgeVariant;
  children: ReactNode;
}

export function StatusBadge({ variant, children }: StatusBadgeProps) {
  return <div style={statusBadge(variant)}>{children}</div>;
}
