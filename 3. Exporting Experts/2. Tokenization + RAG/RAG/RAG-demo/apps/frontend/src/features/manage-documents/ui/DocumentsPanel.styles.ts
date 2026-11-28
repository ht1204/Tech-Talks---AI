import type { CSSProperties } from 'react';
import { colors } from '@/shared/styles/tokens';

export const item: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '10px 0',
  borderBottom: `1px solid ${colors.divider}`,
};

export const name: CSSProperties = {
  fontWeight: 500,
  fontSize: 14,
};

export const meta: CSSProperties = {
  fontSize: 12,
  color: colors.textMeta,
};
