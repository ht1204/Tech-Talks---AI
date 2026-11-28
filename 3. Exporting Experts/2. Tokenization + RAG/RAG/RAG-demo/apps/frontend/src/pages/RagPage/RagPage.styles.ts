import type { CSSProperties } from 'react';
import { colors } from '@/shared/styles/tokens';

export const app: CSSProperties = {
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  maxWidth: 960,
  margin: '0 auto',
  padding: '24px 16px',
  color: colors.text,
  backgroundColor: colors.background,
  minHeight: '100vh',
};

export const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 24,
  marginBottom: 32,
};
