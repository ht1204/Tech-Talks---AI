import type { CSSProperties } from 'react';
import { colors } from '@/shared/styles/tokens';

export const spinner: CSSProperties = {
  display: 'inline-block',
  width: 16,
  height: 16,
  border: `2px solid ${colors.border}`,
  borderTopColor: colors.primary,
  borderRadius: '50%',
  animation: 'spin 0.8s linear infinite',
  marginRight: 8,
  verticalAlign: 'middle',
};
