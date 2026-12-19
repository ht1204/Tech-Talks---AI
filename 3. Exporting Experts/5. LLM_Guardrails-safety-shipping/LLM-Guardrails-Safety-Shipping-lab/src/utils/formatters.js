// XSS-safe string helpers and a tiny markdown renderer (mirrors the Agents demo).

export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

export const truncate = (value, max = 180) => {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max)}…` : text;
};

const renderInline = (raw) => {
  let text = escapeHtml(raw);
  text = text.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>');
  text = text.replace(/\*\*([^*]+)\*\*/g, '<span class="md-bold">$1</span>');
  return text;
};

// Supports fenced code blocks, "- " lists, and inline bold/code. Everything escaped first.
export const renderMarkdown = (raw) => {
  const lines = String(raw ?? '').split(/\r?\n/);
  const html = [];
  let inCode = false;
  let codeLang = '';
  let codeBuffer = [];

  for (const line of lines) {
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      if (inCode) {
        html.push(
          `<div class="md-code-block"><div class="md-code-lang">${escapeHtml(codeLang || 'text')}</div><pre>${escapeHtml(codeBuffer.join('\n'))}</pre></div>`
        );
        codeBuffer = [];
        inCode = false;
      } else {
        inCode = true;
        codeLang = fence[1] || '';
      }
      continue;
    }
    if (inCode) { codeBuffer.push(line); continue; }

    const listItem = line.match(/^\s*[-*]\s+(.*)$/);
    if (listItem) {
      html.push(`<div class="md-list-item"><span>${renderInline(listItem[1])}</span></div>`);
      continue;
    }
    if (line.trim() === '') { html.push('<div style="height:6px"></div>'); continue; }
    html.push(`<div>${renderInline(line)}</div>`);
  }

  if (inCode) {
    html.push(
      `<div class="md-code-block"><div class="md-code-lang">${escapeHtml(codeLang || 'text')}</div><pre>${escapeHtml(codeBuffer.join('\n'))}</pre></div>`
    );
  }
  return html.join('');
};

// Wraps every occurrence of `matches` in <mark> for the redaction diff view.
export const highlightMatches = (text, matches = []) => {
  let html = escapeHtml(text);
  for (const match of matches) {
    if (!match) continue;
    const needle = match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      html = html.replace(new RegExp(needle, 'g'), `<mark>${escapeHtml(match)}</mark>`);
    } catch { /* skip malformed match */ }
  }
  return html;
};

export const formatClock = (date = new Date()) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
