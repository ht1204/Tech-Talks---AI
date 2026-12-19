/**
 * Message Formatting Utilities
 * XSS-safe conversion of lightweight markdown (code blocks, inline code,
 * bold, bullet lists) into HTML for display.
 */

export const escapeHtml = (text) => {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const escapeAttr = (text) => escapeHtml(text).replace(/\n/g, ' ');

export const formatMessage = (content) => {
  const source = String(content ?? '');
  const segments = [];

  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(source)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: source.slice(lastIndex, match.index) });
    }
    segments.push({ type: 'code', lang: match[1] || 'code', value: match[2] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < source.length) {
    segments.push({ type: 'text', value: source.slice(lastIndex) });
  }

  return segments.map((segment) => {
    if (segment.type === 'code') {
      return `<div class="md-code-block"><div class="md-code-lang">${escapeAttr(segment.lang)}</div><pre><code>${escapeHtml(segment.value.trim())}</code></pre></div>`;
    }
    return formatText(segment.value);
  }).join('');
};

const formatText = (text) => {
  const lines = text.split('\n');
  const html = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed === '') return '';
    if (/^[-*]\s+/.test(trimmed)) {
      return `<div class="md-list-item"><span>${formatInline(trimmed.replace(/^[-*]\s+/, ''))}</span></div>`;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      return `<div class="md-list-item"><span><strong style="color:var(--accent-text)">${escapeHtml(trimmed.match(/^\d+/)[0])}.</strong> ${formatInline(trimmed.replace(/^\d+\.\s+/, ''))}</span></div>`;
    }
    if (/^#{1,4}\s+/.test(trimmed)) {
      return `<strong style="display:block;margin:4px 0;color:var(--accent-soft)">${formatInline(trimmed.replace(/^#{1,4}\s+/, ''))}</strong>`;
    }
    return `<div>${formatInline(line)}</div>`;
  }).join('');
  return html;
};

const formatInline = (text) => {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="md-bold">$1</strong>');
};

export const truncate = (text, max = 80) => {
  const str = String(text ?? '');
  return str.length > max ? `${str.slice(0, max)}…` : str;
};
