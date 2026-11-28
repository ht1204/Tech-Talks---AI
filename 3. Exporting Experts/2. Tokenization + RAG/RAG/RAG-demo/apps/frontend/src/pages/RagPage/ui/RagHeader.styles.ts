import type { CSSProperties } from 'react';
import { colors } from '@/shared/styles/tokens';

export const header: CSSProperties = {
  textAlign: 'center',
  marginBottom: 32,
  padding: '24px 0',
  borderBottom: `2px solid ${colors.border}`,
};

export const title: CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  margin: '0 0 8px 0',
  color: colors.text,
};

export const subtitle: CSSProperties = {
  fontSize: 14,
  color: colors.textMuted,
  margin: 0,
};
