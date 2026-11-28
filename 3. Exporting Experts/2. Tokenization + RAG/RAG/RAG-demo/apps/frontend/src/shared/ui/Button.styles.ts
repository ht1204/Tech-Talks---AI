import type { CSSProperties } from 'react';
import { colors, radius } from '@/shared/styles/tokens';

export type ButtonVariant = 'primary' | 'danger' | 'ghost';

export const buttonBase: CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: radius.sm,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'opacity 0.2s',
};

export const buttonVariants: Record<ButtonVariant, CSSProperties> = {
  primary: { backgroundColor: colors.primary, color: colors.onPrimary },
  danger: { backgroundColor: colors.danger, color: colors.onPrimary, padding: '6px 12px', fontSize: 12 },
  ghost: { backgroundColor: 'transparent', color: colors.primary, padding: '6px 12px' },
};
