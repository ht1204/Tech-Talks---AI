import type { CSSProperties } from 'react';
import { colors } from '@/shared/styles/tokens';

export type StatusBadgeVariant = keyof typeof colors.status;

export const statusBadge = (variant: StatusBadgeVariant): CSSProperties => ({
  display: 'inline-block',
  padding: '4px 12px',
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  backgroundColor: colors.status[variant].background,
  color: colors.status[variant].text,
  marginTop: 8,
});
