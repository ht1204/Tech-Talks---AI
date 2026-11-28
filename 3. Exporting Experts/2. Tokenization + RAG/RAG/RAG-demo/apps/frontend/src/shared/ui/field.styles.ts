import type { CSSProperties } from 'react';
import { colors, radius } from '@/shared/styles/tokens';

export const fieldBase: CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: `1px solid ${colors.inputBorder}`,
  borderRadius: radius.sm,
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s',
};
