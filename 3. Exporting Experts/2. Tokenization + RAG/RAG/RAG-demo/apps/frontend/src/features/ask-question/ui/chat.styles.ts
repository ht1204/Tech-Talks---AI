import type { CSSProperties } from 'react';
import { colors, radius } from '@/shared/styles/tokens';

export const card: CSSProperties = {
  marginBottom: 24,
};

export const messages: CSSProperties = {
  minHeight: 200,
  maxHeight: 500,
  overflowY: 'auto',
  marginBottom: 16,
  padding: '8px 0',
};

export const inputRow: CSSProperties = {
  display: 'flex',
  gap: 8,
};

export const questionInput: CSSProperties = {
  flex: 1,
};

export const bubbleBase: CSSProperties = {
  padding: '12px 16px',
  marginBottom: 12,
  maxWidth: '80%',
  fontSize: 14,
  lineHeight: 1.5,
};

export const bubbleUser: CSSProperties = {
  ...bubbleBase,
  backgroundColor: colors.primary,
  color: colors.onPrimary,
  borderRadius: '12px 12px 4px 12px',
  marginLeft: 'auto',
};

export const bubbleBot: CSSProperties = {
  ...bubbleBase,
  backgroundColor: colors.bubbleBot,
  color: colors.text,
  borderRadius: '12px 12px 12px 4px',
  whiteSpace: 'pre-wrap',
};

export const sources: CSSProperties = {
  marginTop: 8,
  padding: 12,
  backgroundColor: colors.sourcesBackground,
  borderRadius: radius.sm,
  fontSize: 12,
  color: colors.sourcesText,
  border: `1px solid ${colors.sourcesBorder}`,
};

export const sourceItem: CSSProperties = {
  marginBottom: 8,
  paddingBottom: 8,
  borderBottom: `1px dashed ${colors.sourcesBorder}`,
};

export const sourceExcerpt: CSSProperties = {
  marginTop: 4,
  fontStyle: 'italic',
};

export const similarity: CSSProperties = {
  opacity: 0.7,
};
