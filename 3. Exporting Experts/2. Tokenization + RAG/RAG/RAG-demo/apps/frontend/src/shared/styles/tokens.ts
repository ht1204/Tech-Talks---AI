export const colors = {
  text: '#1a1a2e',
  textMuted: '#6c757d',
  textMeta: '#868e96',
  textEmpty: '#adb5bd',
  heading: '#495057',
  background: '#f8f9fa',
  surface: '#ffffff',
  border: '#e9ecef',
  divider: '#f1f3f5',
  inputBorder: '#ced4da',
  primary: '#4361ee',
  onPrimary: '#ffffff',
  danger: '#e63946',
  success: '#2d6a4f',
  bubbleBot: '#f1f3f5',
  sourcesBackground: '#fff8e1',
  sourcesText: '#6d4c00',
  sourcesBorder: '#ffe082',
  status: {
    ok: { background: '#d4edda', text: '#155724' },
    warning: { background: '#fff3cd', text: '#856404' },
    error: { background: '#f8d7da', text: '#721c24' },
  },
} as const;

export const fonts = {
  family: "'Segoe UI', system-ui, -apple-system, sans-serif",
  monospace: 'monospace',
} as const;

export const radius = {
  sm: 8,
  md: 12,
} as const;

export const shadows = {
  card: '0 1px 3px rgba(0,0,0,0.08)',
} as const;
