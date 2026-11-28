import type { CSSProperties } from 'react';
import { colors, fonts, radius } from '@/shared/styles/tokens';

export const diagram: CSSProperties = {
  backgroundColor: colors.background,
  border: `1px solid ${colors.border}`,
  borderRadius: radius.sm,
  padding: 16,
  fontFamily: fonts.monospace,
  fontSize: 12,
  lineHeight: 1.8,
  color: colors.heading,
  marginBottom: 16,
  overflowX: 'auto',
  whiteSpace: 'pre',
};
