import type { CSSProperties } from 'react';
import { colors, radius, shadows } from '@/shared/styles/tokens';

export const card: CSSProperties = {
  backgroundColor: colors.surface,
  borderRadius: radius.md,
  padding: 24,
  boxShadow: shadows.card,
  border: `1px solid ${colors.border}`,
};

export const cardTitle: CSSProperties = {
  fontSize: 16,
  fontWeight: 600,
  margin: '0 0 16px 0',
  color: colors.heading,
};
