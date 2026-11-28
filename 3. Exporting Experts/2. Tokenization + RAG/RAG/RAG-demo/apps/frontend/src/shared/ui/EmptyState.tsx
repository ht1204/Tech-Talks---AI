import type { ReactNode } from 'react';
import { emptyState } from './EmptyState.styles';

export function EmptyState({ children }: { children: ReactNode }) {
  return <div style={emptyState}>{children}</div>;
}
